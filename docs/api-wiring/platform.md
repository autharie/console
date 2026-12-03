# API wiring: platform, support, profile, notes and spotlight

Scope: `src/api/{platform,support}.api.ts`, `src/api/mock/{platform,support}.db.ts`, `src/domain/{platform,support,profile}/**`, `src/routes/{platform,support}.tsx`.
Contract checked against `api/openapi.json` and the handlers/services in `api/libs/{autharie-api,autharie-domain,autharie-core}`; old console patterns read in `autharie_old/apps/console/src/{api,domain}`.

## 0. Facts that drive every decision

Permissions (platform rights, held by an operator subject = the OIDC `sub`; `AUTHARIE_BOOTSTRAP_OPERATOR` grants all four rights to one subject at API start, see `libs/autharie-api/src/operators.rs`). Without a right the API answers 403 and every platform screen refuses.

| Right | Needed for |
|---|---|
| `view_estate` | every GET under `/platform/*`, `GET /dataplanes`, `GET /dataplanes/{id}`, `GET /dataplanes/{id}/deployments` |
| `operate_fleet` | `POST /dataplanes`, `PUT /dataplanes/{id}/service`, `DELETE /dataplanes/{id}`, `POST /dataplanes/{id}/credential`, `POST /platform/dataplanes/upgrade`, `PUT /platform/features/{key}`, releases catalogue writes (`/releases/operator/**`) |
| `act_on_tenant` | `PUT /platform/organisations/{id}/{plan,offers/*,features/*,quotas/*,organisation-quotas/*}` |
| `manage_operators` | `/platform/operators*` (no UI) |

Other facts:
- No endpoint exists for support tickets, user profile, sessions, passkeys, exit surveys, organisation suspend/reactivate, act-on-behalf, storage-class retry, flag create/delete. Confirmed: `grep -ri "ticket|support"` over handlers and openapi paths returns nothing; `PATCH /organisations/{id}` only accepts `mcp_enabled`; `Suspended` exists as an `OrganisationStatus` but no handler writes it.
- Feature flags are a closed enum in code: `Feature = customer_cloud | agents`. The API can only list them, set the default, and set a per-organisation override.
- Platform lists are keyset-paginated (`limit` default 50, max 200 for tenants and estate; audit log default 10, max 1000; signals max 100) and return `next_cursor` only: no `total`, no page number, no `q`, no `sort`. The UI uses `page`, `pageSize`, `q`, `sort`/filter params with a total. Decision for all of them: fetch every page by following `next_cursor` (limit 200) into one cached array and keep `q`/`page`/`pageSize`/sort/filter client-side, exactly as the containers do today. Exception: the audit log (trail), which can be large, uses cursor paging (see row T-trail).
- Enum differences used by several rows:
  - Deployment status (API) `pending | scheduling | in_progress | successful | failed | maintenance | upgrade_required | upgrading | stopped | deleting | deleted` to UI `StatusCode` `ok | in | er | wa` plus a label: `successful`->ok; `pending|scheduling|in_progress|upgrading|deleting`->in; `failed`->er; `maintenance|upgrade_required`->wa; `stopped`->wa labelled "Stopped"; `deleted` filtered out.
  - Plan (organisation) `Free | Starter | Business | Enterprise`; Offer (deployment/offer overrides) `free | sandbox | standard | scale | private`. The UI "offers" are Sandbox/Starter/Business/Enterprise (plan-like names). They are NOT the same enum. See open question 2.
  - DataPlaneStatus `provisioning | active | draining | disabled | failed` to StatusCode/label: provisioning->in "Waiting for first report", active->ok "Ready" (or wa "Degraded" when `last_seen_at` is stale), draining->wa "Draining", disabled->wa "Disabled", failed->er "Failed". The stale-heartbeat window is a server arg not exposed by the API; the adapter uses a constant (3 min suggested, to be confirmed).
- Ids: all route ids become API UUIDs (tenant `organisation.id`, data plane `id`, deployment `id`). Release id is `kind + version` (kind = `ferriskey`, UI title already says "FerrisKey x.y.z"). Fleet audit entries and upgrade actions have UUIDs.
- Client side adapters go in `src/domain/platform/adapters/{tenant,dataplane,release,deployment,upgrade,trail,signal,feature,offer}.ts` and `src/domain/shared/adapters` for the shared types already owned by foundation.

## 1. Platform: hooks in `src/api/platform.api.ts`

Legend: status API = direct, no UI field lost; PARTIAL = endpoint exists but UI needs an adapter default or loses/gains fields (gaps in section 4); MOCK = stays on `respond()` over the mock db.

| # | UI action or query | file (hook/container) | endpoint (METHOD path, operationId) | request mapping | response mapping | status | notes |
|---|---|---|---|---|---|---|---|
| P1 | List organisations (staff) | `platform.api.ts` `usePlatformTenants` (alias of shared `useTenants`); `organisations-container`, `overview-container`, `features-container`, `tenant-container` | `GET /platform/organisations`, `list_tenants_handler` | follow `next_cursor` with `limit=200` until absent; no `status` filter sent (UI filters `pilot`/`sus` locally) | `data[]` -> `Tenant`: `id=organisation.id`, `name=organisation.name`, `slug=organisation.slug`, `plan=organisation.plan`, `status=ok|er` (Active|Suspended; Deleted dropped), `statusLabel='Active'|'Suspended'`, `deployments`, `members` | PARTIAL | owned by Foundation (shared `tenants` key); consumed here. Needs `view_estate`. `Pilot` label has no source, see G-tenant |
| P2 | One organisation (tenant page header/tabs) | `tenant-container` (today `tenants.find`) | `GET /platform/organisations/{organisation_id}`, `get_tenant_handler` | path id from route | same `Tenant` mapping as P1 | PARTIAL | the listing is paginated, so the detail must be asked, not found in the list (API description says so). New query `useTenant(id)`, key `platformKeys.tenant(id)`; 404 -> existing empty state |
| P3 | Estate deployments list (platform > deployments, tenant > deployments tab) | `usePlatformDeployments`; `deployments-container`, `tenant-container` | `GET /platform/deployments`, `list_estate_deployments_handler` | all pages `limit=200`; tenant tab sends `organisation_id`; UI `dp`/`status` filter stay client-side (name->id mapping, see G-deploy) | `data[]` `{deployment, organisation:{id,name}, region}` -> `PlatformDeployment`: `id=deployment.id`, `name=deployment.name`, `organisationId/organisation=organisation.id/name`, `dataPlane=name of dataplane_id` (join with P4), `offer`, `status/label` via enum table, `lastArchive` | PARTIAL | replaces the join of shared `useDeployments` + `useTenants`; the hard-coded `LISTED` name whitelist in `deployments-container` must go. Needs `view_estate` |
| P4 | List data planes | `usePlatformDataPlanes` (alias of shared `useDataPlanes`); dataplanes/overview/upgrades/deployments containers, ticket detail | `GET /dataplanes`, `list_dataplanes_handler` | none | `data[]` -> shared `DataPlane`: `id`, `region`, `status/label`, `cpu/memory/storage=[used,total]` (total from `capacity`, used = sum of `resources` over P3 rows with this `dataplane_id`), `deployments` count from P3, `owner` from `allocation`, `lastSeen` from `last_seen_at`, `version=operator_version`, `name`/`provider` synthesised | PARTIAL | owned by Foundation (shared `dataPlanes` key). Large gaps: `name`, `provider`, `owner` name, per-resource usage, see G-dataplane |
| P5 | Data plane detail: placed deployments | `usePlacedDeployments`; `DataPlaneContainer` | `GET /platform/deployments?dataplane_id=` (`list_estate_deployments_handler`) | `dataplane_id` query | `PlacedDeployment`: `cpu=resources.cpu_millis/1000`, `memory=resources.memory_mib/1024 GiB`, `status/label`, `organisation=organisation.name`; status failed -> `cpu/memory='—'` (as today) | PARTIAL | alternative `GET /dataplanes/{id}/deployments` is a Herald-sharded endpoint (`shard_index/shard_count`, no org name): not used. Also removes the hard-coded SIZING table |
| P6 | Exit reasons (billing page) | `useExitReasons` (via shared `useExitSurveys`); `billing-container` | none | n/a | n/a | MOCK | no exit-survey endpoint, no churn data. Stays on `sharedDb.exitSurveys` |
| P7 | Upgrade requests list | `useUpgradeRequests`; `upgrades-container` | `GET /platform/dataplanes/upgrades`, `list_dataplane_upgrades_handler` | none | `data[]` `{dataplane_id, actions[]}` flattened one row per action (oldest first -> reverse for newest first): `id=action.id`, `dataPlane=name(dataplane_id)`, `version=payload.data.target_version`, `status/label` from `ActionStatus` (Pending/Leased/Pulled -> in "Queued"/"Handed to Herald", Published -> ok "Done", Failed -> er), `requested=created at` | PARTIAL | cluster progress ("step 2 of 4", "Done (by customer)") is not in the API (doc: "only the hand-off is visible"). Needs `view_estate` |
| P8 | Feature flags list (features page, tenant flags tab, counts) | `useFlags`; `features-container`, `tenant-container` | `GET /platform/features`, `list_platform_features_handler` + per tenant `GET /platform/organisations/{id}/features`, `list_tenant_features_handler` | none; for the per-flag override table: one `GET .../features` per tenant (N calls, in parallel, from P1) | `FeatureView {key, description, enabled_by_default, overrides_on, overrides_off}` -> `Flag {key, description, defaultOn}`; `overrides` built from every tenant's `TenantFeatureView.override` (non-null) | PARTIAL | `by`/`at` (who/when set an override) have no source: adapter fills `by='—'`, `at='—'`. No endpoint lists the overrides of one flag, hence N+1. Only 2 flags exist (`customer_cloud`, `agents`) vs the 6-ish mock flags |
| P9 | Trail (fleet audit) | `useTrail`; `trail-container` | `GET /platform/audit-log`, `list_fleet_audit_log_handler` | `limit` (page size), `cursor` | `data[]` -> `TrailEntry`: `id`, `time=recorded_at`, `icon` from action (`dataplane.*`->server, `dataplane.credential_reissued`->key, `operator.*`->user, `feature.default_changed`->flag), `title=<actor> <verb> <target>`, `detail` from `change.before/after` | PARTIAL | only 9 action kinds exist; tenant suspend, limits, on-behalf, release publish, upgrade request are NOT audited by the fleet log. Cursor pagination only: Trail page must switch to "Load more"/next-prev on `next_cursor` or fetch up to 1000 and paginate client-side (suggest: fetch limit 200 first page + load more) |
| P10 | Tenant offers (switches on tenant > offers) | `useTenantOffers`; `tenant-container` | `GET /platform/organisations/{id}/offers`, `list_tenant_offers_handler` | path id | `data[]` `{offer, effective, override, plan_default}` -> `boolean[]` indexed by UI rows | PARTIAL | enum mismatch (5 API offers vs 4 UI rows, different names); prices hard-coded in `tenant-container` `OFFER_ROWS`. See open question 2 |
| P11 | Helper `useBindPlatformClient`, `readCached`, `platformKeys`, `refresh` | `platform.api.ts`, `PlatformScope`, `register.tsx` | none | n/a | n/a | MOCK (local) | pure client plumbing, no network. Keep. `platformKeys` gains `tenant(id)`, `deployments`, `dataPlanes`, `signals`, `rights` |

## 2. Platform: mutations (`platformActions.*`) and the confirms/sheets that call them

| # | UI action or query | file (hook/container) | endpoint (METHOD path, operationId) | request mapping | response mapping | status | notes |
|---|---|---|---|---|---|---|---|
| A1 | Suspend organisation (confirm `suspend:<id>`) | `platformActions.suspendTenant`; `register.tsx`, `tenant-container` | none | n/a | n/a | MOCK | no handler writes `OrganisationStatus::Suspended`. Toast "logged in Trail" is then false: reword or keep mock. API change needed (see open question 3) |
| A2 | Reactivate organisation | `platformActions.reactivateTenant`; `register.tsx` (`unsuspend`), `tenant-container` | none | n/a | n/a | MOCK | same as A1 |
| A3 | Act on behalf (confirm `behalf:<id>`, reason input) | `platformActions.actOnBehalf`; `register.tsx` | none | n/a | n/a | MOCK | no impersonation endpoint; the platform operator has no org role. The org-space calls (`/organisations/{id}/...`) will 403 for an operator who is not a member, so after wiring the org space, "act on behalf" will not show real data. See open question 3. Reason is dropped (not recorded anywhere) |
| A4 | Open/close an offer for an organisation (switch) | `platformActions.setOffer`; `tenant-container` | `PUT /platform/organisations/{id}/offers/{offer}`, `set_tenant_offer_handler` | `{ open: true|false }`; "back to default" = `null` (UI has no tri-state, so only true/false) | `TenantOfferResponse`; invalidate `platformKeys.offers(id)` | PARTIAL | `act_on_tenant`. `{offer}` path needs the API enum; mapping per open question 2 |
| A5 | Drain data plane (confirm `drain:<id>`, typeToConfirm = name) | `platformActions.drain`; `register.tsx` | `PUT /dataplanes/{dataplane_id}/service`, `set_service_handler` | `{ service: 'draining' }` | `DataPlaneResponse` -> replace data plane in `dataPlanes` cache; invalidate dataplanes + estate deployments | API | `operate_fleet`; 409 if the plane is failed (toast API message). Typed-confirm text uses the synthesised name (see G-dataplane) |
| A6 | Accept deployments again (undrain) | `platformActions.undrain`; `register.tsx` (`undrain`), `DataPlaneContainer` | `PUT /dataplanes/{dataplane_id}/service`, `set_service_handler` | `{ service: 'in_service' }` | as A5 | API | same endpoint as A5; two distinct UI actions, listed once each |
| A7 | Retry with storage class "standard" (`mapstd`, data plane page) | `platformActions.mapStandardStorage`; `register.tsx`, `DataPlaneContainer` | none | n/a | n/a | MOCK | no endpoint to change a failed deployment's storage class (nearest: `PUT .../cluster-profile` resize, wrong semantics). Mock mutates shared db (`mapStandardStorage`); that mock must keep working on top of API-sourced data or be hidden when no failed deployment exists |
| A8 | Register data plane (sheet `register`) | `platformActions.registerDataPlane`; `register-sheet.tsx` | `POST /dataplanes`, `create_dataplane_handler` | `{mode:'shared'|'dedicated', organisation_id?, region, capacity:{cpu_millis, memory_mib, storage_gib, max_deployments?}}`. UI fields: `region`->region; `provider`, `name` -> dropped; `owner` -> if set, `mode='dedicated'` + `organisation_id` (needs an org picker instead of free text); `Deployment limit` -> `capacity.max_deployments`; cpu/memory/storage -> NEW required fields | `RegisteredDataPlaneResponse` = DataPlane + `herald_client_id` + `herald_secret` (readable once). Show them in the install command instead of the fake `TOKEN=dp_7Hq2…`; invalidate dataplanes | PARTIAL | `operate_fleet`. UI must add 3 required capacity fields and a one-time secret display. Secret must not be written to the query cache (old console held it in the caller) |
| A9 | Re-issue data plane credential (confirm `reissue:<id>`) | `reissueConfirm` in `register.tsx` (currently local `randomToken`, not in `platformActions`) | `POST /dataplanes/{dataplane_id}/credential`, `reissue_herald_credential_handler` | none | `RegisteredDataPlaneResponse`: show `herald_secret` once in the existing info dialog; previous secret stops working IMMEDIATELY | PARTIAL | `operate_fleet`. UI copy says "the old one stays valid for 1 hour": false per API ("stops working at once"). Fix the copy. The "stops working at 10:56" line goes. Note this action is not routed through `platformActions` today: add it (no builder helper, inline) |
| A10 | Start upgrade (confirm `startup:<dataPlane\|version>`) | `platformActions.requestUpgrade`; `register.tsx`, `upgrades-container` | `POST /platform/dataplanes/upgrade`, `upgrade_dataplanes_handler` | `{target_version:version, dataplane_ids: 'all' | [ids by name], components:'all', strategy:'rolling', max_unavailable:1}` | 202 `data[]` `{dataplane_id, action_id, already_requested}`; invalidate upgrades; toast "Upgrade requested" (and "Already requested" when every item is `already_requested`) | PARTIAL | `operate_fleet`. All-or-none: any invalid target, below `DATAPLANE_UPGRADE_MIN_VERSION`, or already upgrading to another version -> 400/409, nothing created. UI picker offers hard-coded `UPGRADE_VERSIONS` (1.4.3, 1.4.2): no API lists operator versions, see G-upgrade |
| A11 | Publish release (sheet `release`) | `platformActions.publishRelease`; `release-sheets.tsx` `PublishReleaseSheet` | `POST /releases/operator/ferriskey`, `publish_release_handler` then `PUT /releases/operator/ferriskey/{version}/status`, `move_release_handler` | 1) `{version, risk:'none'|'breaking', notes, steps_through: split(upgradesFrom, ','), minimum_operator_version: minOperator || null}`; 2) `{status:'available'}` | `ReleaseResponse`; invalidate releases | PARTIAL | `operate_fleet`. POST alone leaves the release `upcoming` (not offered to anyone): the UI says "published", so chain the second call (if call 2 fails, release stays `upcoming`: toast the API message and keep it listed). Rollout defaults to `Rollout::full`. Risk `config` missing in UI. Version must be semver (409 if exists). Prefilled "1.4.0" min operator is a UI default: send it only when typed |
| A12 | Withdraw release (confirm `withdraw:<version>`, release sheet) | `platformActions.withdrawRelease`; `register.tsx` | `PUT /releases/operator/ferriskey/{version}/status`, `move_release_handler` | `{status:'withdrawn'}` | `ReleaseResponse`; invalidate releases, `closeLayer()` | API | `operate_fleet`. 409 "never moves backwards" (already withdrawn, button already hidden). Deployments already on it keep running (matches copy) |
| A13 | Set a tenant's flag value (tri-state buttons on tenant > features, flag detail table) | `platformActions.setFlagValue`; `tenant-container`, `features-container` `FlagDetail.setValue` | `PUT /platform/organisations/{id}/features/{key}`, `set_tenant_feature_handler` | `{ enabled: true | false | null }` (`def` -> `null`) | `TenantFeatureResponse`; invalidate `platformKeys.flags` and tenant features | API | `act_on_tenant`. `by`/`at` are not returned, so the "set by X · date" column is blank (G-feature) |
| A14 | Remove an override (flag detail "follows the default") | `FlagDetail.onRemove` calls `platformActions.setFlagValue(key, id, 'def')` | same as A13 | `{ enabled: null }` | as A13 | API | distinct UI action, same call as `def` |
| A15 | Assign a flag to several organisations (dialog `AssignDialog`) | `platformActions.assignFlag`; `flag-dialogs.tsx` | `PUT /platform/organisations/{id}/features/{key}` x N, `set_tenant_feature_handler` | one call per picked tenant `{enabled: value==='on'}`; `Promise.allSettled`, report how many failed | invalidate flags | PARTIAL | no bulk endpoint; not atomic. Toast must name partial failures |
| A16 | Toggle a flag's default (flag detail) | `platformActions.toggleFlagDefault`; `FlagDetail.onToggleDefault` | `PUT /platform/features/{key}`, `set_feature_default_handler` | `{ enabled_by_default: !flag.defaultOn }` | `FeatureResponse`; invalidate flags | API | `operate_fleet`; recorded in the fleet audit log as `feature.default_changed` |
| A17 | Create a flag (dialog `NewFlagDialog`) | `platformActions.createFlag`; `flag-dialogs.tsx` | none | n/a | n/a | MOCK | flags are a closed enum compiled into the API. A mock-created flag would not exist server side and cannot be overridden through the API. See open question 4 |
| A18 | Delete a flag (confirm `delflag:<key>`) | `platformActions.deleteFlag`; `register.tsx` | none | n/a | n/a | MOCK | same as A17 |
| A19 | Record exit survey on deployment delete (`delsurvey`) | `platformActions.recordExitSurvey`; `delete-survey-dialog.tsx` | none | n/a | n/a | MOCK | dialog opened from the infrastructure delete flow; the delete itself is the infrastructure workstream (`DELETE /organisations/{o}/deployments/{d}`). Survey answers stay mock and feed the billing "exit reasons" |
| A20 | Save organisation limits (tenant > limits, "Save limits") | `TenantPage.Quotas` `onSaveLimits` (toast only today) in `tenant-container` | `PUT /platform/organisations/{id}/organisation-quotas/{kind}`, `set_tenant_organisation_quota_handler` (kind `deployments` \| `members`) and `PUT /platform/organisations/{id}/quotas/{kind}`, `set_tenant_quota_handler` (kind `users \| mcp_servers \| policies \| webhooks`) | per changed field `{quota: {type:'limited', max:n} | {type:'unlimited'} | null}`; empty input -> `null` (back to default) | `TenantOrganisationQuotaResponse` / `TenantQuotaResponse` | PARTIAL | `act_on_tenant`. Matching read (new queries): `GET .../organisation-quotas` gives `effective`, `override`, `plan_default`, `held` = exactly the "Plan default 4 · in use 4" sub-line; `GET .../quotas` gives per-offer defaults. "Agents per deployment" has no clean kind (nearest `mcp_servers`, per deployment and per offer): see open question 5. Toast "logged in Trail" is false (not audited) |

## 3. Platform: screen-level queries without a hook of their own

These are computed inside containers/pages today from hard-coded data. They must appear because they are reachable data on screen.

| # | UI action or query | file | endpoint | request mapping | response mapping | status | notes |
|---|---|---|---|---|---|---|---|
| S1 | Platform access gate / "Platform (staff)" menu visibility | `PlatformScope` (no gate today), `app-header.tsx` menu | `GET /platform/rights`, `my_rights_handler` | none | `data: PlatformRight[]`; nothing held -> 403 screen/redirect; each action disabled without its right (`operate_fleet`, `act_on_tenant`) | API | new hook `usePlatformRights`. Without it every platform page shows toasts of 403s |
| S2 | Overview stat tiles: organisations, pilots, deployments (`'38'` hard-coded), data planes, degraded | `overview-container` | P1, P3, P4 (no extra endpoint) | counts client-side; deployments "35 running · 2 upgrading · 1 failed" from P3 statuses | tile values | PARTIAL | `pilots` has no source (G-tenant) |
| S3 | Overview open signals tile + list | `overview-container` (`SIGNALS`, `'2'`) | `GET /platform/signals`, `list_signals_handler` | `limit=100`, no kind filter | `Signal {id, kind, message, subject{kind,id}, opened_at}` -> `{id, tone, title, detail, dataPlane}`; `dataPlane` = name when `subject.kind==='dataplane'`; deployment/action subjects -> look up the plane via P3; `tone`: `dataplane.heartbeat_stale|deployment.unreachable|backup.failed`->er, `backup.missing|drill.overdue|action.stuck`->wa | PARTIAL | tone has no API field: mapping table above is ours. "Open data plane" button needs a dataplane (deployment subject: resolve via estate row) |
| S4 | Overview fleet versions bar (`FLEET_VERSIONS`, `FLEET_TOTAL`) | `overview-container` | P3 (group `deployment.version`) or `GET /releases/operator/ferriskey` (`ReleaseInUse.deployments`) | group by version | `{version, deployments}[]` | PARTIAL | choose estate grouping so the total equals the deployment tile |
| S5 | Overview capacity bars | `overview-container` | P4 | `cpu=[used,total]` | bar per plane | PARTIAL | `used` derived from P3 resources (G-dataplane) |
| S6 | Overview "Staff actions" list | `STAFF_ACTIONS` in `overview-container` | `GET /platform/audit-log?limit=3` (`list_fleet_audit_log_handler`) | `limit=3` | `{who=actor.subject, what, when}` | PARTIAL | actor is an OIDC `sub` (opaque), not "Nathael B."; no subject->display name mapping API |
| S7 | Overview activity charts + metric tabs (sign-ins, active users, API requests, deployments created, support tickets, failed provisions) and the usage tiles | `metrics.ts` `ACTIVITY_METRICS`, `overviewTiles`, seeded series | none | n/a | n/a | MOCK | no fleet-wide time series. `usage-metrics` and `active-users` endpoints are per deployment under an org (`/organisations/{o}/deployments/{d}/...`), would need N calls and the org-space rights. Stays seeded |
| S8 | Billing page (MRR, offers table, customers per offer, sales events, range picker, offer/metric filters) | `billing-container`, `billing-view.ts`, `data/billing.ts` | none | n/a | n/a | MOCK | billing endpoints are per organisation (`/organisations/{o}/billing/{account,statements,tiers}`), no fleet revenue. Possible partial later: customers per plan from P1 (`plan` counts) |
| S9 | Releases list page + release detail sheet (`rel:<version>`) | `releases-container`, `ReleaseDetailSheet` | `GET /releases/operator/ferriskey`, `list_releases_for_operator_handler` (this is P3-like, backing `usePlatformReleases`) | none | `ReleaseInUse` -> `Release`: `version`, `risk` (see G-release), `upgradesFrom=steps_through.join(', ')||'—'`, `minOperator=minimum_operator_version||'—'`, `published=created_at`, `deployments`, `notes` | PARTIAL | covers P-hook `usePlatformReleases` (same data, there is no separate row for the `usePlatformReleases` alias); covers the list page and the sheet. `GET /releases/operator/{kind}/{version}/hold-backs` (data planes held back by a release) and `PUT .../rollout` have no UI today |
| S10 | Data plane page header facts (name, owner, region, version, last seen, capacity) | `DataPlaneContainer` | `GET /dataplanes/{dataplane_id}`, `get_dataplane_handler` | route id | `DataPlane` | PARTIAL | today `planes.find`; list already holds it, so single-get is optional (use it on deep link when the list is not loaded) |

## 4. Field-level gaps (PARTIAL rows)

G-tenant (P1, P2, S2). Tenant UI fields vs API:
- `statusLabel`: UI shows `Active`, `Pilot`, `Suspended`. API `OrganisationStatus` = `Active | Suspended | Deleted`; there is no "pilot" concept on an organisation (release rollout has `pilot_organisations`, per release, not a tenant attribute). Adapter: `Pilot` never produced; filter chip "Pilot" and the "N pilots" sub-label need a source or removal (open question 1).
- `status` `er` for Suspended; `Deleted` rows are dropped.
- `plan`: API `Free | Starter | Business | Enterprise` (UI uses Starter/Business/Enterprise strings; `Free` is new).
- `q` (name/slug) client-side; no `sort`; `status` server filter exists (`active|suspended`) but filtering stays client-side because counts for all three chips are shown together.
- Server paging: cursor only, max 200 per page: follow `next_cursor`.

G-deploy (P3, P5).
- `offer`: UI column shows plan names (Starter/Business...); `deployment.offer` is `free|sandbox|standard|scale|private` or null; the org `plan` is only on P1. Adapter shows the offer, falling back to the owner's plan.
- `lastArchive`: no field on `Deployment` (`last_verified_restore_at` is the restore drill, not the archive). Real value needs `GET /organisations/{o}/deployments/{d}/backups` per deployment (N+1, org-scoped right). Adapter: `'—'`; decision in open question 5/notes.
- `label`: derived text for status (e.g. "Provisioning", `failure_reason` for failed).
- `status` filter: UI offers `all | er | in`; API accepts any of the 11 statuses (400 on a typo); counts shown are client-side.
- `dp` filter value is the data plane name; API filters by `dataplane_id` (UUID). Client-side by id.
- Whitelist `LISTED` in the container: remove.
- Estate/tenants lists are paginated by cursor (200).

G-dataplane (P4, A5, A8, S5, S10).
- `name`: API has none (`id` + `region`). Adapter: `${region}-${id.slice(0,4)}`; stable but invented. Real name needs an API field (open question 5).
- `provider`: no field (region string only; `allocation.customer` carries a cloud credential for customer-cloud planes, not a provider name). Adapter `'—'`.
- `owner`: `allocation = shared | {dedicated:{organisation_id}} | {customer:{...}}`: shared -> "Autharie", dedicated -> org name via P1, customer -> "Customer".
- `cpu/memory/storage [used,total]`: total = `capacity` (cpu_millis/1000, memory_mib/1024, storage_gib); "used" = sum of `resources` of non-deleted deployments from P3. The API does not report cluster usage, only reservation (matches the UI label "Reserved").
- `deployments`: count from P3 (or `capacity.max_deployments` as a limit).
- `status/label`: see section 0; "Degraded" is computed from `last_seen_at` staleness, not provided.
- `lastSeen`: `last_seen_at` (nullable -> "never").
- `version`: `operator_version` (nullable -> '—').
- Register: required `capacity.cpu_millis/memory_mib/storage_gib` missing from the sheet; `name` and `provider` fields are dropped; `owner` must become an organisation picker.
- Pagination: `GET /dataplanes` is not paginated (returns all).

G-release (P3-like S9, A11, A12).
- UI `risk: none | breaking | withdrawn`. API: `risk = none | config | breaking` and `status = upcoming | available | deprecated | withdrawn`. Adapter: `status==='withdrawn'` -> `withdrawn`; else `risk==='breaking'` -> `breaking`; `config` -> `none` (information lost, see open question 1); `upcoming` and `deprecated` are not representable (UI has no "planned"/"deprecated" tag).
- `published` = `created_at` (no publish date field distinct from creation); API has `updated_at` only for the last change.
- `upgradesFrom` = `steps_through` (versions a release steps through, not strictly "can upgrade from"): semantic close enough; empty -> '—'.
- `minOperator` nullable.
- Releases of kind `keycloak` also exist: UI shows FerrisKey only.
- List is not paginated server side (all releases): client page.

G-upgrade (P7, A10).
- UI "Version" options (`1.4.3`, `1.4.2`) are operator versions. No endpoint lists them (`/releases/*` kinds are `ferriskey|keycloak`). The API validates `target_version` against `DATAPLANE_UPGRADE_MIN_VERSION`. Options: free-text input, or keep a configured list. Decision needed (open question 5, bundled).
- `status`/`label`: only hand-off state; no step progress.
- `requested`: action creation time (`metadata`); the exact field name must be read from the generated client.
- Request is "all components" only; UI never exposes components/strategy/max_unavailable: defaults sent.
- No server paging (list of all data planes' actions).

G-feature (P8, A13-A16).
- Closed set of 2 flags; `description` provided by API.
- `Flag.overrides[tenantId] = {value, by, at}`: `value` from `TenantFeatureView.override`; `by`, `at` no source.
- Per flag detail "overrides" and "followers" are computed from N tenant calls; `overrides_on/overrides_off` from P8's list gives only counts. If the tenant count is large, an API addition (list overrides of a flag) is the clean answer.
- `rollout` counts in the list (tenants where effective on) are derived: `effective` from the N calls.

G-trail (P9, S6).
- Missing audit kinds (see P9 notes). `title`/`detail` text is composed by the adapter from `action`, `actor`, `target`, `change`; `FleetActor.kind=operator` has `subject` (opaque), `api` has `client_id`, `system` has none.
- Data plane targets are ids -> name via the same adapter as P4.
- `time`: ISO to the UI's "Dec 1 16:40" format in the adapter.
- Pagination: cursor only (`next_cursor`), no total.

G-offer (P10, A4). See open question 2: names differ, prices hard-coded, `override=null` state not exposed in the switch UI.

G-signal (S3). `tone` is derived from `kind`; `title`/`detail` from `message` + `kind`; `dataPlane` from `subject`; no pagination UI (max 100).

## 5. Support (org-side `/o/<org>/support[/new|/<ticket>]`, staff `/platform/support[/<ticket>]`)

There is no support API at all (no tickets, messages, status, diagnostics). Every support row stays on `src/api/mock/support.db.ts`. Reads of shared data (organisations, deployments, applications, data planes) come from Foundation's shared hooks and switch to API with them; the ticket snapshot builder (`domain/support/snapshot.ts`) reads the mock shared db directly and stays MOCK.

| # | UI action or query | file (hook/container) | endpoint | request mapping | response mapping | status | notes |
|---|---|---|---|---|---|---|---|
| U1 | List tickets (org list with filters/search; staff list with stats and sort) | `useTickets`; `support-list-page`, `staff-support-page` | none | n/a | n/a | MOCK | `q`, `status`, `type`, `page`, `pageSize` all client-side already |
| U2 | Open one ticket (org and staff detail) | `useTicket`; `ticket-detail-page` | none | n/a | n/a | MOCK | |
| U3 | Create a ticket ("New request") | `useCreateTicket`; `new-ticket-page` | none | n/a | n/a | MOCK | snapshot of org/deployment context is built from mock shared data; triage message is mock |
| U4 | Reply to a ticket / add internal note | `useReplyTicket`; `ticket-detail-page` | none | n/a | n/a | MOCK | |
| U5 | Mark a ticket resolved | `useResolveTicket`; `ticket-detail-page` | none | n/a | n/a | MOCK | |
| U6 | Reopen a ticket | `useReopenTicket`; `ticket-detail-page` | none | n/a | n/a | MOCK | |
| U7 | Run diagnostics on a ticket | `useRunDiagnostics`; `ticket-detail-page` | none | n/a | n/a | MOCK | `diagnostics(ticket.context)` is local logic |
| U8 | Staff set ticket status (select) | `useSetTicketStatus`; `ticket-detail-page` | none | n/a | n/a | MOCK | |
| U9 | Waiting-count badge update after each mutation | `useSetSupportWaiting` (shared), called in every mutation above | none | n/a | n/a | MOCK | stays with the mock; the org header badge reads `useSupportWaiting` (shared mock) |
| U10 | Support sheet shortcut (`registerSheet('support')`) -> opens new request, pre-fills failed deployment | `domain/support/register.ts` | none | n/a | n/a | MOCK | reads the first failed deployment from the mock `DEPLOYMENTS` static data (not `useDeployments`): switch to the shared hook result once Foundation migrates deployments, otherwise the pre-fill points to a mock UUID that the API-backed screens do not know |
| U11 | Ticket snapshot sections (health, recent changes, logs, traces, webhooks) | `domain/support/snapshot.ts`, `data/signals.ts` | none | n/a | n/a | MOCK | possible later: deployment logs (`GET .../logs`), webhooks, audit log (`GET /organisations/{o}/audit-log`) could feed a real snapshot, out of scope here |
| U12 | Staff ticket list stats / sorting | `staffStats`, `sortForStaff` | none | n/a | n/a | MOCK | pure functions over U1 |

## 6. Profile sheet, notes drawer, spotlight

| # | UI action or query | file | endpoint | request mapping | response mapping | status | notes |
|---|---|---|---|---|---|---|---|
| R1 | Profile sheet data (first/last name, email, sessions) | `profile-feature.tsx`, `data/profile.ts` | none (identity is in FerrisKey; `GET /users/@me/organisations` returns memberships only) | n/a | n/a | MOCK | the data is hard-coded to "Nathael Bonnal". Candidate: read name/email from OIDC token claims in `src/lib/auth` (not an API call); decision with open question 5 |
| R2 | Save profile | `ProfileSheet.onSave` | none | n/a | n/a | MOCK | toast "Profile saved" only |
| R3 | Remove passkey | `ProfileSheet` (toast) | none | n/a | n/a | MOCK | |
| R4 | Send password reset link | `ProfileSheet` (toast) | none | n/a | n/a | MOCK | |
| R5 | Notes drawer content | `NOTES` in `domain/shared/data/notes.ts`; `openNotes` | none | n/a | n/a | MOCK | static mockup notes (French), no server concept |
| R6 | Spotlight (cmd-K) index | `Spotlight` in `layer.tsx` | none (client-side search over shared queries) | n/a | n/a | MOCK | reads `useOrganisations`, `useDeployments`, `useRealms`, `useApplications`, `useUsers`: it follows whatever Foundation/infra/identity wire. Platform commands (go to dataplanes, tenants...) use route helpers only. No search endpoint exists |
| R7 | Platform tenant picker inside spotlight | `layer.tsx`/`search-nav.ts` | `GET /platform/organisations` (P1) | as P1 | as P1 | PARTIAL | only if the spotlight lists tenants today; otherwise nothing to do. Verify when implementing |

## 7. Endpoints in scope with NO UI action today

`GET /platform/organisations/{id}/plan` does not exist; `PUT /platform/organisations/{id}/plan` (`move_tenant_plan_handler`, `act_on_tenant`, body `{plan}`) has no UI (the tenant header shows the plan read-only). `GET/PUT/DELETE /platform/operators*`, `GET /platform/deployments/{id}/{uptime,downtime}`, `PUT /releases/operator/{kind}/{version}/rollout`, `POST .../rollout/preview`, `GET .../hold-backs`, `PATCH /releases/operator/{kind}/{version}` (revise notes/risk), `DELETE /dataplanes/{id}`, `GET /regions`, `GET /cloud-providers`: not wired, no UI. Report only; do not add UI in this workstream unless asked.

## 8. Final counts

- API: A5, A6, A12, A13, A14, A16, S1 = 7
- PARTIAL: P1-P5, P7-P10 (9), A4, A8, A9, A10, A11, A15, A20 (7), S2-S6, S9, S10 (7), R7 (1) = 24
- MOCK: P6, P11 (2), A1, A2, A3, A7, A17, A18, A19 (7), S7, S8 (2), U1-U12 (12), R1-R6 (6) = 29
- Total 60 rows.

## Open questions for the user

1. Pilot and release tags. The UI has a "Pilot" organisation status and chip, and release tags `none | breaking | withdrawn`. The API has no organisation pilot flag and has release `risk = config` plus statuses `upcoming | deprecated`. Do we remove "Pilot" and add "Config" / "Planned" / "Deprecated" tags, or keep the UI and map (lossy)?
2. Offers. The tenant offer switches are Sandbox/Starter/Business/Enterprise; the API offers are `free | sandbox | standard | scale | private`. Which mapping do you want (rename the UI rows to the API names, or map Starter->standard, Business->scale, Enterprise->private)? Prices (EUR 0/49/390/custom) are hard-coded in the UI.
3. Suspend, reactivate and act-on-behalf have no endpoint. Keep them mock (the toast "logged in Trail" will be false), hide them, or do you want the API to gain `PUT /platform/organisations/{id}/status` and an impersonation endpoint? Act-on-behalf will not show real org data once the org space uses the API, because an operator is not an org member.
4. Feature flags are a closed enum (`customer_cloud`, `agents`). "New flag" and "Delete flag" cannot exist. Mock only, or remove those two buttons and drop the 6 invented flags from the mock?
5. Data plane and upgrade UI inputs the API cannot supply: data plane `name`/`provider` (we would show `region-xxxx` and '—'), required `cpu/memory/storage` capacity on the register sheet, operator versions list for upgrades (free-text or fixed list), "Agents per deployment" limit mapping (`mcp_servers`?), last archive per deployment (N+1 or '—'). Do you accept these adapter defaults and the added capacity fields?

## Suggested implementation order

1. Generated client + http (Foundation prerequisite), `usePlatformRights` (S1) and the 403 handling.
2. Adapters with vitest: status enums, tenant, dataplane (capacity, owner, label), release, trail, signal, offer, feature.
3. Reads that unblock the others: P4 data planes (+ P3 estate deployments for usage), P1/P2 tenants.
4. Data plane mutations: A5/A6 (service), A9 (credential), A8 (register) with the one-time secret display and the added capacity fields.
5. Releases: S9 list, A11 publish (2 calls), A12 withdraw.
6. Upgrades: P7 list, A10 request.
7. Features: P8, A13-A16 (flags tab, detail, assign, default).
8. Tenant page: P10/A4 offers, A20 limits (read + save).
9. Trail P9 (cursor) and Overview S2-S6 (signals, versions, capacity, staff actions).
10. Leave MOCK: support (U1-U12), profile (R1-R4), notes (R5), billing (S8), activity metrics (S7), suspend/behalf/storage/flags create-delete/exit survey; verify spotlight (R6-R7) after the others land.

## Files this workstream touches

- `src/api/platform.api.ts`, `src/api/support.api.ts` (support: unchanged logic, only keep MOCK), `src/api/mock/platform.db.ts` (shrinks: keep trail-less mock for flags create/delete, offers none, upgrades none), `src/api/mock/support.db.ts` (unchanged)
- `src/api/shared.api.ts` / `src/api/mock/shared.db.ts` only through Foundation (tenants, data planes, releases keys); coordinate, do not edit here
- New: `src/domain/platform/adapters/*.ts` (+ `*.test.ts`)
- `src/domain/platform/register.tsx` (confirms: suspend/behalf stay mock; reissue, drain, startup, withdraw use API), `src/domain/platform/pages/feature/{overview,deployments,dataplanes,organisations,releases,upgrades,trail,tenant,features,billing}-container.tsx`, `register-sheet.tsx`, `release-sheets.tsx`, `flag-dialogs.tsx`, `platform-scope.tsx` (rights gate), `delete-survey-dialog.tsx` (unchanged, mock)
- `src/domain/platform/pages/ui/{tenant-page,dataplane-page,releases-page}.tsx` for the UI changes decided in the open questions (capacity fields, tags, copy fixes)
- `src/domain/platform/data/{overview,upgrades,trail,flags}.ts` (reduced to what stays mock)
- `src/routes/platform.tsx` (no route change expected), `src/routes/support.tsx` (no change)
- `src/domain/support/**`, `src/domain/profile/**`: no change expected
