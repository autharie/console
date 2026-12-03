# Identity wiring (`/o/<org>/deployments/<dep>/realms/<realm>/...`)

Scope: `src/api/identity.api.ts`, `src/api/mock/identity.db.ts`, `src/domain/identity/**`, `src/routes/identity.tsx`. Branding is out of scope. Contract: `/Users/baptiste.parmantier/Development/ferrislabs/autharie/api/openapi.json`, handlers in `libs/autharie-api/src/handlers/**`.

Legend. Status: API (1:1, only adapter work), PARTIAL (an endpoint covers part of the data or the behaviour), MOCK (no endpoint, mock db untouched). `B` = `/organisations/{organisation_id}/deployments/{deployment_id}`. Org id and deployment id come from the URL (`useRealmIds()`).

## 0. Key findings (read first)

1. **The IAM channel only supports 3 operations**: `applications.list`, `applications.get`, `admin_access.issue`. Nothing for users, roles, realm organisations, sessions, realm creation. So of the realm administration, only the applications read side can be wired. Users, realm organisations, realm roles, default roles stay MOCK.
2. **Tag `roles` / `members` are NOT realm roles / realm users.** `/organisations/{id}/roles` (`list_roles_handler`...) are the Autharie organisation RBAC roles (`permissions` is a u64 bitmask: VIEW_INSTANCES, MANAGE_MEMBERS...). `/organisations/{id}/members` are Autharie organisation members. The identity "Roles", "Users" and "Organisations" screens are FerrisKey realm objects, a different concept. Do not map them (they belong to the organisation workstream, see its Roles/Members screens).
3. **Realms are names, not UUIDs.** The API only knows a realm by its string name (`^[A-Za-z0-9_-]{1,100}$`): `GET B/webhook-realms` and `GET B/branding/realms` both return `string[]` ("the realms the data plane last reported, or `master` alone"). No id, no MAU, no application count, no creation endpoint. The console route `$realmId` is a UUID (mockup SPEC), and IAM, webhooks and agents all take the realm NAME in the request body.
4. **Webhooks, agents (MCP) and IAM requests are per deployment**, the realm is only a field (webhooks: `realm` in the body, default `master`; IAM: `realm` in the body; agents: a single realm in `PUT B/agents`). The realm-scoped screens must filter client-side (`webhook.realm === realm.name`).
5. **Everything the data plane does is asynchronous**: webhook create/update/delete/rotate/retry and agent policy writes answer immediately with a `Pending` state (webhooks: `state.phase`, policies: `phase`) and the console must poll (old console: refetch every 3 s while a webhook is `Pending`). IAM requests are asynchronous and sealed (section 1).
6. `identity.api.ts` uses `commit()` + module-level `bound` QueryClient + `useBindIdentityClient()`. This violates frozen decision 3 (inline `useQueryClient` + `useMutation` per hook, exported keys, no builder). It is rewritten, not wrapped (section 5).
7. `register.tsx` reads the mock db synchronously through `peek.*` to build confirm dialogs. With API data there is no sync store: confirms must read the query cache (`queryClient.getQueryData`) or take the entity they need.

## 1. The IAM channel (realm administration through the operator)

Endpoints (tag `iam`):
- `POST B/iam/requests` (`create_iam_request_handler`), 202, body `{ "realm": string, "operation": {...}, "sealing_key": SealingJwk }`, `deny_unknown_fields`. Answer `{ "data": { "request_id": uuid } }`.
- `GET B/iam/requests/{request_id}` (`get_iam_request_handler`): 202 `{data:{status:"pending"}}` while pending; 200 `{data:{envelope:{v,alg,ek,iv,ct}}}` the first time it is ready; then 410 (already collected); 404 unknown, asked by somebody else, or expired (5 min); 422 `message` = data plane failure message.

Operations (`operation.type`):

| type | extra fields | notes |
|---|---|---|
| `applications.list` | `page?` (>=1, default 1), `limit?` (1..50, default 25), `search?` (trimmed, <=100 chars, no control chars) | answer `{ items: ApplicationSummary[], next_page?: number }` ordered by `created_at` |
| `applications.get` | `id` (uuid, the FerrisKey client UUID, not the `client_id`) | answer `ApplicationDetail` |
| `admin_access.issue` | none, realm must be `master` | issues a new `{client_id, client_secret}` for the deployment's FerrisKey, replaces the previous one. Needs MANAGE_INSTANCES. Not reachable from any identity screen. |

`ApplicationSummary`: `id, client_id, name, enabled, client_type (e.g. "confidential"), public_client, service_account_enabled, protocol, registration_source, created_at` (all strings/bools). `ApplicationDetail` = summary + `direct_access_grants_enabled, require_pkce, token_exchange_enabled, consent_required, redirect_uris: string[]`, optional `access_token_lifetime, refresh_token_lifetime, id_token_lifetime` (seconds), `updated_at`. Shapes verified in `libs/autharie-operator-core/src/domain/iam/result.rs`; the OpenAPI does not type the decrypted payload (the old console parsed it by hand in `applications/services/application-result.ts`).

Envelope: the browser generates an RSA-OAEP-256 key pair (>= 2048 bits, public JWK `{kty:"RSA", alg:"RSA-OAEP-256", n, e}`, no private part, else 400), sends only the public key, then decrypts: `ct` is AES-256-GCM with AAD = request id, whose key `ek` is sealed with RSA-OAEP-256, all base64url without padding. The result is audited (who, operation type, realm, request id), never parameters or result. Limits: 10 requests in flight per deployment (429), 5 min lifetime, a result is delivered once (410 after), so a refetch means a new request. Permissions: VIEW_INSTANCES for reads, MANAGE_INSTANCES for `admin_access.issue`. 409 when the deployment is not a FerrisKey one.

Old console flow to port (architecture only): `identity/iam/{iam-flow,sealing,hooks/use-iam-request,services/iam.service}.ts`: generate key, request, poll every 2 s, "slow" after 20 s, give up after 90 s, error messages for 410/404/422/429. In the new console it must be an inline `useQuery` per hook (`queryFn` runs the whole generate, request, poll, open sequence and returns the parsed page), `staleTime` > 0 because each fetch consumes a request slot. The crypto helper belongs in `src/lib` (not touched by workstreams), see open question 5.

Webhook, agents and deployment features outside the channel use plain REST (no sealing) except agent autonomous credentials, which use the same sealing idea (`POST B/agents/autonomous` + `GET B/agents/credentials/{request_id}`, 15 min, delivered once).

## 2. Hooks and mutations of `src/api/identity.api.ts`

Each hook appears once. "UI triggers" lists the containers and sheets that use it.

| ID | UI action or query | file (hook/container) | endpoint (METHOD path, operationId) | request mapping | response mapping | status | notes |
|---|---|---|---|---|---|---|---|
| Q1 | Realm users list, search, filter, sessions table | `useIdentityUsers` (= shared `useUsers`), `users-feature.tsx`, `UserSheet`, `NewUserSheet`/`DeliverySheet` lookups | none (IAM has no `users.list`; `GET /organisations/{id}/members` is Autharie org members) | - | - | MOCK | Total ("12,210 users in realm") and filters (No MFA, Locked, Unverified) also have no source. `useUsers` is in `shared.api.ts`, keep it mock, stop sharing it with other domains if they move to the API. |
| Q2 | Applications list (table, search none, pagination) | `useIdentityApplications` (= shared `useApplications`), `applications-feature.tsx` | `POST B/iam/requests` `applications.list` + `GET B/iam/requests/{request_id}` (`create_iam_request_handler`, `get_iam_request_handler`) | `{realm: realm.name, operation:{type:"applications.list", page: search.page ?? 1, limit: pageSize}, sealing_key}` | `items[]` through `adapters/application.ts` | PARTIAL | See field gaps G-APP. Realm name needed (finding 3). `limit` max 50, UI sizes 10/25/50 fit. Needs the deployment to be FerrisKey (409 otherwise). Page = request + poll + decrypt (seconds): skeleton plus slow-state copy. |
| Q3 | Realm organisations list | `useIdentityOrgs`, `organisations-feature.tsx` | none | - | - | MOCK | No IAM operation. Not the Autharie `organisation` tag (that is the customer tenant). |
| Q4 | Roles list, role "Includes", "Users" and "Used by" counts | `useIdentityRoles`, `roles-feature.tsx`, `RoleSheet`, `NewRoleSheet`, `NewUserSheet` role chips | none for realm roles. `GET /organisations/{id}/roles` (`list_roles_handler`) exists but is org RBAC | - | - | MOCK | Do not map (finding 2). Composite roles (`includes`) have no org-RBAC equivalent either. |
| Q5 | Default roles list | `useDefaultRoles`, `roles-feature.tsx` | none | - | - | MOCK | Realm default roles, no IAM op. |
| Q6 | Agent policies list ("Policies" box on Agents page, simulator input) | `useIdentityPolicies` (= shared `usePolicies`), `agents-feature.tsx`, `CedarSheet`, `NewPolicySheet` | `GET B/agents/policies` (`list_agent_policies_handler`) | - | `AgentPolicy[]` through `adapters/policy.ts`: `id`, effect from `rule.effect` (fallback: first token of `cedar`), `match` from `rule.match`, segments rebuilt with `policySegments`, `note` from `phase`/`message` | PARTIAL | Field gaps G-POL. Deployment level, not realm. Requires feature `agents` (org feature flag) and VIEW_INSTANCES. Poll while any `phase` is `Pending`. |
| Q7 | Webhook endpoints list, Endpoints tab counts, overview badge, endpoint menus | `useEndpoints` (= shared `useWebhooks`), `webhooks-feature.tsx`, `webhook-sheets.tsx`, `endpoint-form.tsx` | `GET B/webhooks` (`list_webhooks_handler`) | - | `WebhookView[]` filtered by `realm == realm.name`, through `adapters/webhook.ts` | PARTIAL | Field gaps G-HOOK. Poll every 3 s while any `state.phase == "Pending"` (old `useGetWebhooks`). VIEW_INSTANCES. |
| Q8 | Deliveries (list, counts, recent deliveries in endpoint sheet, last-delivery and health of endpoints, 24 h success rate) | `useDeliveries`, `webhooks-feature.tsx` (`DeliveriesFeature`), `EndpointSheet`, `DeliverySheet` | `GET B/webhooks/{webhook_id}/deliveries?status&from&until` (`list_webhook_deliveries_handler`), one call per webhook | `status` mapped (ok to `succeeded`, er to `failed`, wa to `pending` and `delivering`, two calls or no server filter for wa), `from`/`until` from the range window | `WebhookDelivery[]` merged over webhooks, sorted by `created_at` desc, through `adapters/delivery.ts` | PARTIAL | Field gaps G-DEL. Max 100 per webhook, newest first, no cursor, read from the log index (empty when quickwit is not configured). Refetch interval like old console (`DELIVERIES_REFRESH_MS`). |
| Q9 | Current realm (name, MAU, applications count, realm switch label, "Loading realm…") | `useRealm` (reads shared `useRealms`), overview, users title | `GET B/webhook-realms` (`list_webhook_realms_handler`) (same list as `GET B/branding/realms`, `list_branding_realms_handler`) | - | `string[]` to `Realm {id, deploymentId, name, mau, applications}` | PARTIAL | Foundation/infrastructure owns `useRealms`. Only `name` has a source; `id` (finding 3), `mau` (see U2), `applications` have none (neutral default 0 or from Q2 count). Needs a decision on id (open question 1). |
| Q10 | Issuer URL (overview "Endpoints" box, application quickstart code, new realm hint) | `useIssuer` (shared), `overview-feature.tsx`, `ApplicationSheet` | `GET /organisations/{organisation_id}/deployments/{deployment_id}` (`get_deployment_handler`), field `hostname` | - | `https://${hostname}/realms/${realm.name}` | PARTIAL | `hostname` is null without DNS zone. Discovery and JWKS paths in the UI are derived strings. Foundation owns `useIssuer`; identity must pass the realm name. `ISSUER_HOST` constant in `data/constants.ts` stays only for the new-realm hint until the realm name is known. |
| M1 | New application sheet, "Create application" | `createApplication`, `NewApplicationSheet` | none (IAM has no create/update/delete client op) | - | - | MOCK | The created mock app is not in the API list, so after creating it, Q2 will not show it: the sheet must say so or the create button is hidden/disabled while Q2 is on the API (open question 2). Mock list for apps is no longer consulted (frozen decision 6), so the created app would vanish: needs an explicit product decision. |
| M2 | "Create user" (Create user sheet, overview "Create user") | `createUser`, `NewUserSheet` | none | - | - | MOCK | Same as M1: list is MOCK so mock create stays coherent. |
| M3 | Import CSV sheet, "Import users" | `importUsers`, `ImportCsvSheet` | none | - | - | MOCK | |
| M4 | Disable user (confirm `disable`), Enable user (sheet button, action `enable`) | `setUserStatus`, `register.tsx`, `UserSheet` | none | - | - | MOCK | |
| M5 | New organisation sheet | `createOrg`, `NewOrgSheet` | none | - | - | MOCK | |
| M6 | Organisation sheet, "Save" | `saveOrg`, `OrganisationSheet` | none | - | - | MOCK | |
| M7 | SSO "Set up" (action `ssosetup`, sheet button) | `requestSso`, `register.tsx`, `OrganisationSheet` | none | - | - | MOCK | |
| M8 | Delete organisation (confirm `deliorg`) | `deleteOrg`, `register.tsx` | none | - | - | MOCK | |
| M9 | New role sheet | `createRole`, `NewRoleSheet` | none (`POST /organisations/{id}/roles`, `create_role_handler` is org RBAC) | - | - | MOCK | Do not map. |
| M10 | Role sheet, "Save" | `saveRole`, `RoleSheet` | none (`PATCH /organisations/{id}/roles/{role_id}` is org RBAC) | - | - | MOCK | |
| M11 | Delete role (confirm `delrole`) | `deleteRole`, `register.tsx` | none (`DELETE /organisations/{id}/roles/{role_id}` is org RBAC) | - | - | MOCK | |
| M12 | Roles page, "Add" default role menu (action `adddef`) | `addDefaultRole`, `roles-feature.tsx`, `register.tsx` | none | - | - | MOCK | |
| M13 | Default role chip remove (action `rmdef`) | `removeDefaultRole`, `roles-feature.tsx`, `register.tsx` | none | - | - | MOCK | |
| M14 | New policy sheet, "Add policy" | `createPolicy`, `NewPolicySheet` | `POST B/agents/policies` (`create_agent_policy_handler`) | `AgentPolicyRequest {name, enabled: true, cedar: cedarOf(effect, match), description: null, rule: {effect, match}}`, `name` generated (e.g. `${effect}-${agent}-${tools[0]}`), `additionalProperties:false` | `AgentPolicyResponse.data` to `Policy` (as Q6); toast `Policy #n added` keeps working | PARTIAL | MANAGE_INSTANCES + feature `agents`. 422 with the Cedar parser message if Cedar does not parse (show inline). `cedarOf` today emits `Agent::"x"`, `Action::"t"`, `Realm::"customers"` (hard-coded realm), not the FerrisKey Cedar schema (`namespace FerrisKey`, `Agent`, `Client`...): the API only checks it parses (see open question 4). `rule` is opaque and round-trips the builder model. |
| M15 | Delete policy (confirm `delpol`, `CedarSheet` button) | `deletePolicy`, `register.tsx` | `DELETE B/agents/policies/{policy_id}` (`delete_agent_policy_handler`) | path `policy_id` = policy id | 204, invalidate Q6 | API | MANAGE_INSTANCES. Confirm body "Policy #n" index comes from the cached list. |
| M16 | New endpoint sheet, "Add endpoint" | `createEndpoint`, `NewEndpointSheet`, `endpoint-draft.ts` | `POST B/webhooks` (`create_webhook_handler`) | `WebhookRequestBody {realm: realm.name, name, description: desc, endpoint: url, events, headers:[{name, value}]}` (`deny_unknown_fields`) | 201 `WebhookResponse.data` (state `Pending`), invalidate Q7 | PARTIAL | G-HOOK: `enabled` and `retry` have no field (dropped from the request). `name` is required (1..100) while the UI treats it as optional: fall back to the host. 409 when plan limit reached (Free 5, paid 25) or not a FerrisKey deployment. MANAGE_INSTANCES. |
| M17 | Endpoint sheet, "Save" | `saveEndpoint`, `EndpointSheet` | `PUT B/webhooks/{webhook_id}` (`update_webhook_handler`) | same body as M16; header with `value` omitted keeps the stored value (matches the UI "Unchanged" header), header left out is removed | 200 `WebhookResponse.data`, back to `Pending`, invalidate Q7 and the webhook | PARTIAL | Same gaps as M16. `url === previous url` check for `broken` disappears (state comes from the API). Duplicate-URL validation is local only. |
| M18 | Enable / Disable endpoint (menu action `togglehook`) | `toggleEndpoint`, `webhooks-feature.tsx`, `register.tsx` | none (no enabled flag, no enable/disable endpoint; only delete) | - | - | MOCK | The mock `enabled` flag cannot be persisted next to API data. Options in open question 3. |
| M19 | Delete endpoint (menu `Delete…`, confirm `delhook`, sheet button) | `deleteEndpoint`, `register.tsx`, `EndpointSheet` | `DELETE B/webhooks/{webhook_id}` (`delete_webhook_handler`) | path `webhook_id` | 204, invalidate Q7 and Q8 | API | MANAGE_INSTANCES. Confirm body "its N deliveries are removed" is wrong with the API (deliveries live in the log index and are not deleted): reword to the API behaviour. |
| M20 | Send test event (menu action `testhook`, sheet button) | `sendTestEvent`, `register.tsx`, `EndpointSheet` | none | - | - | MOCK | No test-event endpoint. `retry` only replays an existing delivery. Mock delivery would not appear in Q8: needs product decision (open question 3). |
| M21 | Replay or Retry one delivery (confirm `replay`, `DeliverySheet` button) | `replayDelivery`, `register.tsx`, `DeliverySheet` | `POST B/webhooks/{webhook_id}/deliveries/{delivery_id}/retry` (`retry_webhook_delivery_handler`) | path `webhook_id` = delivery's endpoint id, `delivery_id` = delivery string id (<= 200 chars, not a UUID) | 202 `WebhookRequest {id, kind: retry_delivery, phase: pending/done/failed, message}`: poll `GET B/webhooks/{id}` (`requests[]`) until `phase != pending`, then refetch Q8 | PARTIAL | The answer is a request, not the new delivery: toast cannot say "Replayed · 200 OK" immediately (use "Retry requested", then the outcome when the request is done). No `replayOf`/`replays`/`replayResult` link. "Endpoint disabled" branch (`'disabled'`) disappears. 409 not FerrisKey. MANAGE_INSTANCES. |
| M22 | Replay all failed, Replay selected, Replay N failed deliveries of an endpoint (confirm `replayhook`) | `replayDeliveries`, `DeliveriesFeature`, `register.tsx` | same endpoint as M21, called in a loop (no bulk) | one POST per delivery, oldest first, concurrency <= 5 | counts `ok/er/skip` computed from the settled results (`skip` always 0, no disabled state) | PARTIAL | Summary toast `N replayed · ok, failed again` is only knowable after polling each request; use `N retries requested`. Partial failures (403/404/409) counted as `er`. |
| M23 | New realm sheet, "Create realm" | `createRealm`, `NewRealmSheet`, overview "New realm" | none (no create realm op; `admin_access.issue` is only a credentials op) | - | - | MOCK | New mock realm will not appear in Q9 once Q9 is API (frozen decision 6). Needs a decision (open question 1). |

## 3. UI actions and queries without a hook of their own

| ID | UI action or query | file (hook/container) | endpoint (METHOD path, operationId) | request mapping | response mapping | status | notes |
|---|---|---|---|---|---|---|---|
| U1 | Overview "Activity" chart and the 6 metric cards (Sign-ins, Active users, New registrations, Failed sign-ins, MFA challenges, Tokens issued), range 24h/7d/30d/90d/custom | `overview-feature.tsx` (`activitySeries`, `metricValue`, `metricDelta` in `lib/series.ts`, seeded) | `GET B/usage-metrics/{metric}?from&until` (`get_deployment_usage_handler`), metrics `logins`, `active_users`, `token_events`, `requests` | `from/until` = window from `overviewWindow`; metric key mapping: `sig` to `logins`, `usr` to `active_users`, `tok` to `token_events` | `UsageBucketResponse[] {bucket, value}` (per-minute buckets, only reported minutes) aggregated client-side to the chart points (sum per day/hour, `active_users` is a gauge, take max per bucket) | PARTIAL | `reg`, `fail`, `mfa` have no metric: stay seeded (MOCK). Metrics are per DEPLOYMENT, not per realm: the realm label is wrong when a deployment has several realms. A missing minute is not zero (spec says to render it differently). Delta needs a second call for the previous window. 4 metric kinds exist only: `requests, token_events, logins, active_users`. VIEW_INSTANCES. |
| U2 | "Monthly active users" tile and the empty-realm state (`realm.mau`) | `overview-feature.tsx`, `OverviewTiles` | `GET B/active-users?window_minutes=43200` (`get_active_users_handler`) | `window_minutes` = 30 days in minutes | `data.active_users: number or null` (null = not reported, distinct from 0); sparkline from `usage-metrics/active_users` | PARTIAL | Deployment level, not realm. `null` must render as "no data", not as an empty realm. The `+8.2%` delta is a second call. |
| U3 | "Sign-ins (24 h)" tile (hourly bars, peak) | `OverviewTiles` | `GET B/usage-metrics/logins?from&until` (same operation as U1) | last 24 h | sum minute buckets into 24 hourly bars | PARTIAL | Row counted once here because it is a distinct tile; same gaps as U1. Headline `4,804` is hard-coded today. |
| U4 | "MFA adoption" ring and legend | `OverviewTiles` | none | - | - | MOCK | No MFA data. |
| U5 | "Locked accounts" tile (14-day bars) | `OverviewTiles`, `LOCKED_SERIES` | none | - | - | MOCK | |
| U6 | "Recent failed sign-ins" table | `overview-page.tsx`, `FAILED_SIGNINS` | none dedicated. `GET /organisations/{organisation_id}/logs/search` (`search_logs_handler`) could carry FerrisKey events if the logs workstream defines the query | - | - | MOCK | Static rows. Not wired until the infrastructure/logs workstream exposes a log query. |
| U7 | "Sign-in methods" bars | `overview-page.tsx`, `SIGN_IN_METHODS` | none | - | - | MOCK | |
| U8 | Open an application (row click to `ApplicationSheet`, `sheet=app:<id>`) | `applications-feature.tsx`, `ApplicationSheet` | `POST B/iam/requests` `applications.get` + poll (`create_iam_request_handler`, `get_iam_request_handler`) | `operation {type:"applications.get", id}` (`id` = the list item's `id`, the FerrisKey client UUID) | `ApplicationDetail`: `redirect_uris`, `client_id` | PARTIAL | Only fetch detail when the sheet opens (one request slot each, max 10 in flight). `Quickstart` code needs `issuer` (Q10) and `client_id`. Row `type` tag, lifetimes, PKCE, consent flags have no UI. |
| U9 | Application sheet "Save" | `ApplicationSheet` | none (no update client op) | - | - | MOCK | Today it only toasts `Saved`, no field is editable: keep as no-op or hide. |
| U10 | Rotate client secret (sheet "Rotate secret…", confirm `rotate`) | `register.tsx`, `ApplicationSheet` | none (`admin_access.issue` rotates the deployment admin credentials in realm `master`, not an application secret) | - | - | MOCK | Do not map to `admin_access.issue`: it would replace the platform admin credential. |
| U11 | Revoke all sessions (confirm `revokeall`) | `register.tsx`, `UserSheet` | none | - | - | MOCK | |
| U12 | Send password reset / Unlock account (sheet primary button) | `UserSheet` | none | - | - | MOCK | |
| U13 | Revoke one session (sessions table "Revoke") | `UserSheet` | none | - | - | MOCK | Sessions table rows are literals. |
| U14 | Organisation sheet members table and "Copy setup link", SSO block | `OrganisationSheet` (`SAMPLE_MEMBERS`) | none | - | - | MOCK | |
| U15 | Agents "Decisions" table | `agents-page.tsx` (`DECISIONS`) | `GET B/agents/decisions?from&to&decision&tool&subject&agent&limit` (`list_agent_decisions_handler`) | `limit` 10 to 20, newest first, no filter by default | `AgentDecision {time, agent, tool, decision allow/deny, policies[], reason, request_id}` to `{agent, tool, tone, label, time}`; label `Allowed by #n` from `policies[]` ids mapped to list index, `Denied: reason` | PARTIAL | New hook `useAgentDecisions` (read side, not in `identity.api.ts` today). Read from the log index: empty when quickwit is off. Policies are matched by id string. VIEW_INSTANCES. |
| U16 | Agents "Test a call" simulator | `agents-feature.tsx` (`evaluateCall` in `lib/policy.ts`) | none (no simulate or dry-run endpoint) | - | - | MOCK | Pure client logic over the policy list (works with API-read policies as long as `rule.match` is present). Agent and tool selects use constants (`SIM_AGENTS`, `SIM_TOOLS`, `POLICY_AGENTS`, `AGENT_TOOLS`): possible sources are `GET B/agents/clients` (client ids) and `GET B/agents/servers` (`discovery.tools`) but not wired in the UI today. |
| U17 | Connect an agent sheet, "Create key" (shows MCP endpoint, key, client config) | `ConnectAgentSheet` | `POST B/agents/autonomous` (`create_autonomous_agent_handler`) + `GET B/agents/credentials/{request_id}` (`get_agent_credential_handler`); MCP URL from `GET B/agents` (`get_agents_handler`, `mcp_url`) | `CreateAutonomousRequest {name, description?, sealing_key}` | 202 `{request_id}`, then poll: `DeliveredCredential {client_id, sealed, token_url, audience}` once, decrypt to the secret | PARTIAL | A new "Agent key" is really an OAuth client id + secret (client-credentials), not a bearer `mcp_...` key, so the client-config JSON and the `Bearer` header in the sheet are wrong. UI field `Calls allowed from` (`origin` any/office) has no API source. `MCP_ENDPOINT` constant replaced by `AgentsView.mcp_url` (null until enabled). Agents must be enabled (`PUT B/agents`, not in the UI) and the org AI switch on. Secret is delivered once, kept 15 min. Sealing key logic as in section 1. MANAGE_INSTANCES + feature `agents`. |
| U18 | Rotate the signing secret (confirm `rotatehook`, sheet button) | `register.tsx`, `EndpointSheet` | `POST B/webhooks/{webhook_id}/secret/rotate` (`rotate_webhook_secret_handler`) then `GET B/webhooks/{webhook_id}/secret` (`reveal_webhook_secret_handler`) | path `webhook_id` | 202 `WebhookRequest {kind: rotate_secret}`; poll `GET B/webhooks/{id}` until the request is `done` and `secret_version` increased; reveal returns `{secret, version}` shown once in `SecretNotice` | API | Reveal is audited (`deployment.webhook.secret_revealed`) and needs MANAGE_INSTANCES. The confirm copy "old secret keeps working for 24 hours" has no API basis (FerrisKey generates a new one): reword. `SecretNotice` shows a fake expiry `Dec 3, 09:56`: drop. |
| U19 | Signing secret field and Copy in endpoint sheet (masked `whsec_...`) | `EndpointSheet` | `GET B/webhooks/{webhook_id}/secret` (`reveal_webhook_secret_handler`) | on an explicit "Reveal" click only (each call is audited) | `{secret, version}`; `secret_received_at`/`secret_version` on `WebhookView` tell whether one exists (404 "no secret received yet") | API | Today the field is a masked constant. Do not fetch on open. |
| U20 | Event catalogue in the endpoint form (chip picker from `WEBHOOK_EVENTS`) | `endpoint-form.tsx`, `data/constants.ts` | `GET /webhook-events` (`list_webhook_events_handler`) | - | `WebhookEventInfo[] {name, group}` (38 FerrisKey events, 1 to 50 per webhook) | PARTIAL | New hook `useWebhookEvents`. The UI events `login.succeeded`, `login.failed`, `password.reset`, `user.created`... mostly do not exist in the API (it knows `user.created`, `user.updated`, `user.deleted`, `auth.reset_password`, `client.*`, `role.*`, `realm.*`...). Chips must group by `group`. Unknown event is a 400. Default `['user.created']` is valid. Cacheable (static). |
| U21 | Delivery sheet "Request" / "Response" blocks, payload, duration, signature header | `DeliverySheet` (`deliveryPayload`, `deliveryResponse`) | none (the API returns no payload, headers, body or timing) | - | - | MOCK | Simulated from the delivery. Show only what the API has (event, status code, attempts, `last_error`, dates) and mark the rest as unavailable. |
| U22 | Delivery sheet and rows "user" (`userIndex` to user) | `DeliverySheet` | none | - | - | MOCK | No subject on a delivery. |

Navigation-only actions (tab switch Endpoints/Deliveries, "View deliveries" `hookdel`, "Preview login page", "Configure", "Logs", copy buttons, sheet/URL state, pagination, code tabs, metric/range segments, replay row selection) call no endpoint and are not rows.

## 4. API operations in scope with no UI today (not wired, listed so nobody forgets them)

`GET B/webhooks/{webhook_id}` (`get_webhook_handler`, needed as the polling read for U18/M21), `GET B/agents` and `PUT B/agents` (enable agents, realm, approval), `PUT B/agents/access`, `GET B/agents/clients` plus `approve`, `block`, `unblock`, `DELETE` a client, `POST B/agents/autonomous/{client_id}/rotate`, `GET/POST/PUT/DELETE B/agents/servers` and `.../discover`, `PUT B/agents/policies/{policy_id}` (edit policy), `GET B/iam-settings`, `POST B/iam/requests` `admin_access.issue`, `GET B/features`. The mockup has no screen for MCP servers, agent registry/approval or policy edit; the old console did (`domain/agents/**`). Out of scope for this stack unless the user asks.

## 5. Adapters and structure (decision 5)

New under `src/domain/identity/adapters/`: `application.ts` (summary and detail to `Application`), `policy.ts` (`AgentPolicy` to `PolicyEntry` and back, uses `policySegments`/`cedarOf`), `webhook.ts` (`WebhookView` to `Endpoint`, state mapping), `delivery.ts` (`WebhookDelivery` to `Delivery`), `realm.ts`, `iam-result.ts` (typed parse of the decrypted JSON, no `any`). Pure, with vitest where there is logic (status mapping, issuer, event grouping, metric aggregation).

Mappings fixed here:
- Application `type`: `service_account_enabled` to "Machine to machine"; `public_client` to "Single-page app" (cannot tell from native); else "Web server"; `mcp` kind has no source (`registration_source` is the closest hint). `usageUnit` from the same flag.
- Webhook health/status: `state.phase` `Pending` to a transient "Applying" badge, `Active` to enabled/healthy by deliveries, `Failed` (`reason`) to `broken: true`.
- Delivery `status`: `succeeded` to `ok`, `failed` to `er`, `pending` and `delivering` to `wa`.
- Delivery id: API gives a string (`delivery_id`); `sheet=del:<id>` currently must match `/^[a-z]+(:[0-9a-f-]{36})?$/` in `pages/feature/search.ts`, which rejects it: relax the regex for `del`.
- Display refs derived from the UUID by a pure helper (decision 6): `deliveryRef` (`evt_...`) and `userDisplayId` already derive from ids; keep.

Refactor of `identity.api.ts` (frozen decision 3): remove `commit`, `bound`, `useBindIdentityClient` (called in every feature and `SheetShell`), and the plain-function mutations; export hooks written inline (each with its own `useQueryClient` + `useMutation`, no wrapper), named per action (e.g. `useCreateEndpoint`, `useSaveEndpoint`, `useDeleteEndpoint`, `useReplayDelivery`, `useRotateEndpointSecret`, `useCreatePolicy`, `useDeletePolicy`). `register.tsx` calls non-hook functions inside `registerConfirm`/`registerAction`: those callbacks run outside React, so each confirm needs a small component or `confirmDialog` call made from a component that owns the mutation hook (or a ref to the QueryClient obtained once), decision to settle at implementation time with the foundation.

## 6. Field-level gaps for PARTIAL rows

### G-APP (Q2, U8, application sheet)
- Table columns `Last used` and `Usage` (`usage`, `usageUnit`): no API source (not in summary nor detail). Neutral default `—`.
- `type` label: derivable only roughly (above). The 5 UI kinds spa/web/native/m2m/mcp cannot all be told apart.
- `redirectUris`: only in `applications.get`, not in the list. The list adapter fills `[]`; the sheet issues the get.
- `created_at`, `enabled`, `protocol`, `registration_source` are available but not shown (`enabled=false` has no badge in the UI).
- Pagination: server pagination only through `page` + `limit` (1..50) and answers `next_page` without a total or previous. The UI `Pagination` needs `total`: show "page N, next/previous" only, or track `seen` pages like the old console `list-state.ts`. `pageSize` 10/25/50 maps to `limit`. The UI has no `q` on applications but the API has `search` (<= 100 chars): optional to add. No `sort` (API orders by `created_at`; the UI has no sort param either). `page` in the URL works directly (`page` is an absolute number).
- Dates: `created_at` is an ISO string; the UI uses relative or `Mar 30` style display.
- Each page is one IAM request slot (max 10 in flight, 5 min TTL, delivered once): do not auto-refetch on focus.

### G-POL (Q6, M14, M15, `CedarSheet`)
- UI `effect`, `segments`, `match {agent, tools, weekdayHours}`: no first-class API fields; carried in the opaque `rule` object. A policy created elsewhere (`rule` null) has no `match`: simulator ignores it and the row shows the raw Cedar sentence.
- UI `note` ("No calls yet", per-policy call counts): no source. Use `phase` (`Pending`, `Applied`, `Invalid`, `Failed`) and `message`.
- API `name` (required), `description`, `enabled` have no UI. `enabled` false would change the simulator semantics.
- Cedar dialect: see M14. `Realm::"customers"` hard-coded realm in `cedarOf` and `policySegments`.
- Order: the UI numbers policies `#1..n` by list index; the API list order is not documented (use `created_at`).
- No pagination: the API returns the full list; keep client `page/pageSize`. No `q`, no `sort`.
- Whole feature gated by org feature `agents` and agents enabled on the deployment (`GET B/agents`).

### G-HOOK (Q7, M16, M17)
- `enabled` (toggle, "Disabled" health): no API field.
- `retry {att, base, max, tot}` and the "Effective: up to N attempts" callout: no API field; retry policy is FerrisKey's. Remove or show read-only defaults.
- `name`: API requires 1..100 chars; UI optional and capped at 80. `desc` maps to `description` (<= 500).
- `url` to `endpoint`: must be absolute `https://`, <= 2048, no whitespace (the UI `isHttpsUrl` is close; align).
- `events`: names differ (U20); 1 to 50.
- `headers`: names only returned, values write-only: same as the UI "kept" behaviour. Max 10, value <= 1024, name <= 100.
- `broken`: derive from `state.phase == Failed` (`state.reason`) or from recent deliveries.
- `successRate`/`rate`, `health`, `last`: computed client-side from Q8 as today.
- `realm`: API field with no UI control (realm = current realm name).
- `state.phase` `Pending`: add a transient "Applying" status (no equivalent today); poll every 3 s.
- Plan limit (5 Free, 25 paid) surfaces as 409: toast the API message.
- Server pagination/search: none, the list is complete (<= 25): keep client `page/pageSize`; no `q`/`sort` exist in the URL for this screen.

### G-DEL (Q8, M21, M22, U21)
- `ms` (duration), `userIndex`, request/response payload, signature: no source.
- `code`: `last_status_code` (nullable): null renders as the existing `Timeout`/`Retrying` labels. `deliveryLabel` code table is frontend-only.
- `attempts`: `attempt_count`; the "of N" denominator (`policy.att`) has no source.
- `status` mapping above; the UI has 3 states (ok/er/wa) vs 4 API states; `wa` counts pending and delivering.
- `at`: `created_at` ISO to epoch ms; `updated_at` available.
- `replayOf`, `replays`, `replayResult`, `replayTargets` (excludes already-replayed): only the latest retry request is returned inside `WebhookView.requests`, so replay history is not reconstructable. `replayTargets` falls back to `status == er|wa`.
- Range: UI ranges 24h/7d/14d/custom map to `from`/`until` (ISO date-time, `until > from`, else 400). UI retention window 14 days is client-side; the API retention is whatever the log index keeps.
- Server pagination: none. At most 100 deliveries per webhook, newest first. The UI `page/pageSize` stay client-side over the merged list, but "total" is capped at `100 x webhooks`. Endpoint filter = choose which webhook ids to query (all = N calls, N <= 25). `status` can be server-side (`status` query, one value) but `wa` = two values: filter client-side or call twice. No `q`, no `sort` (fixed newest first).
- Delivery lookup by id for the sheet (`sheet=del:<id>`): no `GET delivery`; it resolves from the cached list, so an old id shows nothing. Needs fallback copy.
- Ids are strings, not UUIDs (route sheet regex, above).
- Index may be empty when quickwit is not configured (`NoDeliveries`).

### G-OVERVIEW (Q9, Q10, U1, U2, U3)
- Per-deployment metrics shown as per-realm numbers.
- Metric kinds limited to 4; sign-ins = `logins`, `usr` = `active_users` (gauge), `tok` = `token_events`, `requests` unused; `reg`, `fail`, `mfa` none.
- Buckets are per minute, sparse (missing minute is not zero): needs aggregation and a "no data" rendering, plus a 90-day range = up to 129,600 buckets: check the API response size, aggregate server-side is not available.
- `active_users` is null when nothing reported.
- Realm `mau`/`applications` counters have no API source (realm list is names only).

## 7. Open questions for the user (max 5)

1. **Realm identity.** The API only knows realms by name (no id, MAU, creation). Do we use the realm NAME as `$realmId` in the URL (breaks the "UUID in URL" rule for this one segment), or derive a stable UUID from `(deployment_id, name)` in the realm adapter? And does "New realm" stay MOCK (a mock realm cannot be reached by any API call, so it would disappear once the list is API-backed)?
2. **Users, realm organisations, realm roles, default roles, application create/rotate/save have no endpoint** (IAM channel = list/get applications only). Confirm they stay MOCK next to API-backed applications. In particular, "Create application" would create a mock row that never shows in the API list: hide/disable the button, keep it mock-only, or request new IAM operations from the API team?
3. **Webhook UI features with no API**: enable/disable, retry policy fields, "Send test event". Remove them from the UI, keep them as MOCK (non-persisted, inconsistent with API data), or ask the API for them? Also the webhook event names in the form change to the 38 FerrisKey events: OK to replace the mockup's `login.succeeded` etc.?
4. **Agents policies and "Connect an agent".** Policies are Cedar stored with an opaque `rule`; `cedarOf` must emit the FerrisKey Cedar dialect (namespace `FerrisKey`, `Agent`/`Client` entities, real realm instead of `customers`) for the policy to enforce anything, and the API only checks it parses. OK to rewrite `cedarOf` accordingly? And "Connect an agent" becomes the autonomous agent flow (client id + sealed secret, not a bearer key): accept the changed sheet copy and the missing "Calls allowed from" field?
5. **IAM sealing code location.** `src/lib/**` is frozen for workstreams, yet the RSA-OAEP key generation and AES-GCM open helper (port of the old `identity/iam/sealing.ts`) is shared with the agents credential flow. Can the foundation workstream add `src/lib/sealing.ts` (generate key pair, open envelope), or do we place it under `src/domain/identity/lib/`?

## 8. Suggested implementation order

1. Foundation prerequisites: `api.client.ts`, `http.ts`, realm name resolution (question 1), `useIssuer`/`useRealms` from the API, `src/lib` sealing helper (question 5).
2. Refactor `identity.api.ts` to inline hooks and exported keys; drop `commit`/`bound`/`useBindIdentityClient`; adapt `register.tsx` and `SheetShell`.
3. Webhooks read side: Q7, Q8, U20, adapters `webhook.ts`/`delivery.ts`, Pending polling, relax `sheetOf` regex.
4. Webhook writes: M16, M17, M19, U19, U18, M21, M22 (request polling), keep M18/M20 per question 3.
5. IAM channel: sealing + `useIamRequest`-style `queryFn`, Q2 then U8 (applications list and detail), skeleton and slow/failed states.
6. Agents: Q6, M14, M15, `cedarOf` update, U15 decisions, U17 connect agent.
7. Overview: Q9/Q10, U1, U2, U3 (usage metrics aggregation), leave U4-U7 MOCK.
8. Remaining MOCK rows unchanged (Q1, Q3, Q4, Q5, M1-M13, M18, M20, M23, U4-U7, U9-U14, U16, U21, U22); tests for adapters; `tsc -b`, `lint`, `build`.

## 9. Files this workstream will touch

- `src/api/identity.api.ts` (rewrite), `src/api/mock/identity.db.ts` (keep only MOCK parts: users, orgs, roles, default roles, test events, realms), `src/routes/identity.tsx` (only if search validators change).
- `src/domain/identity/register.tsx` (no more sync `peek` for API entities, confirm bodies reworded), `src/domain/identity/types.ts`, `src/domain/identity/adapters/*.ts` (new) with tests.
- `src/domain/identity/pages/feature/{applications,agents,overview,users,webhooks}-feature.tsx`, `search.ts` (sheet regex, application `page`), `hooks.ts`, `sheet-kit.tsx`, `sheets/{application,agent,webhook,endpoint-form,endpoint-draft,realm}-sheet(s).tsx`, `sheets/secret-notice.tsx`.
- `src/domain/identity/lib/{policy,webhooks,series}.ts` (`cedarOf` dialect, delivery labels, metric aggregation), `data/constants.ts` (events, agents, tools sources).
- Shared files owned elsewhere that this workstream consumes: `src/api/shared.api.ts` (`useUsers`, `useApplications`, `usePolicies`, `useWebhooks`, `useRealms`, `useIssuer`, `useAddRealm`, `useAddApplication`, `useAddUser`, `useUpdateUser`, `useAddPolicy`, `useRemovePolicy`, `useAddWebhook`, `useUpdateWebhook`, `useRemoveWebhook`), `src/api/mock/shared.db.ts`, `src/lib/**` (sealing helper). Report, do not edit.
