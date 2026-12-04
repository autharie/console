# Wire the actions history, data plane, tenant plan and quotas, uptime and invitation endpoints

Goal
Call five groups of existing API endpoints that the console never used, each on a screen that already exists or a minimal new one.

Context
Second batch of the audit behind `docs/specs/agents-and-settings-endpoints.md` (same rules: `docs/api-wiring/SPEC.md`, hooks inline, adapters pure and tested, no comments, tokens only, never edit `src/api/api.client.ts`).

Out of scope

- Any change to `autharie/`.
- Cluster resize, operators, releases rollout, feature flags.

Invariants

- Staff-only endpoints (`/platform/*`) are called only from platform screens, behind the existing platform gate. [test]
- Deleting a data plane goes through `confirmDialog` and names the data plane. [test]
- A plan change the API refuses (limits below current use) shows the API message and changes nothing on screen. [test]
- The invitation token never reaches an access log or the Referer: the link carries it in the URL fragment, the page reads it and sends it in the body. [test]
- Generated types only. [type]

Workstreams (one PR each, stacked in this order on feat/webhook-catalog)

- A feat/deployment-actions: `GET .../deployments/{id}/actions`, `.../actions/{action_id}`.
- B feat/dataplane-detail: `GET /dataplanes/{id}`, `DELETE /dataplanes/{id}`, `GET /dataplanes/{id}/deployments`.
- C feat/tenant-plan-quotas: `PUT /platform/organisations/{id}/plan`, `GET` and `PUT .../quotas[/{kind}]`.
- D feat/deployment-uptime: `GET /platform/deployments/{id}/uptime`, `.../downtime`.
- E feat/invitation-accept: `POST /invitations/accept` and the invite link.

Acceptance

- A.1 The deployment Overview side shows a "Recent actions" box fed by `GET .../actions` (limit 10): kind, status, created time, newest first.
- A.2 "Load more" follows `next_cursor` and appends; it disappears when `next_cursor` is null.
- A.3 Opening a row (sheet) reads `GET .../actions/{action_id}` and shows its status and timestamps.
- A.4 Loading, empty and error states use the existing components.
- B.1 The platform data plane page reads `GET /dataplanes/{id}` for its header facts and `GET /dataplanes/{id}/deployments` for "Deployments placed here", replacing values derived from the list.
- B.2 "Remove data plane" is offered only for a disabled or failed plane; it confirms, calls `DELETE`, then returns to the list and refetches.
- B.3 A refusal (409, still hosting live deployments) toasts the API message.
- C.1 The tenant page lists `GET .../quotas`: each kind with the offer defaults and the organisation's override.
- C.2 Setting a limit, "unlimited", or clearing (null) calls `PUT .../quotas/{kind}` and refetches.
- C.3 "Change plan" offers `free`, `starter`, `business`, `enterprise`, calls `PUT .../plan`, and shows the API refusal message when limits sit below current use.
- D.1 A platform deployments row opens an "Uptime" sheet with the 24h, 7d and 30d percentages (`—` when null).
- D.2 The sheet lists downtime intervals (`days` selectable, default 30); an open interval reads "ongoing".
- E.1 A route `/invitations/accept` reads the token from the URL fragment, requires sign-in (returning here after), and shows an "Accept invitation" button.
- E.2 Accept calls `POST /invitations/accept` with the token in the body and, on success, goes to the organisation it joined.
- E.3 403 (other address), 404, 409 (expired, revoked, used) each show a distinct message from the API.
- E.4 After inviting, the invite dialog shows each invitation link once, copyable, built as `<origin>/invitations/accept#token=<secret>`.

Simulation
No.

Risks / open questions

- A: no existing home was named for the history; the Overview side is chosen because it already hosts the audit activity. Owner: A implementer, report if the layout cannot take it.
- E: the API does not define the link format; this spec does (fragment, not query).
- D: one uptime call per row would be N+1, so it is on demand (sheet), not a column.

Verify (exit, per PR)
export PATH=/opt/homebrew/bin:$PATH
pnpm tsc -b && pnpm test && pnpm lint

(`pnpm format:check` fails on docs/ files that predate this work.)

## F. Enable agents (added after the audit)

Goal: call `PUT .../deployments/{id}/agents` ({enabled, realm?}), which the console never did; without it no agent can be created (409 "agents are not enabled on this deployment").

Invariants: the realm sent is one of the deployment's realms. [test] Turning agents off asks for confirmation. [test]

Acceptance

- F.1 The Agents page shows an "Agent access" box: enabled switch, realm select, and the status from `GET .../agents` (`status.phase`, `gateway_client_ready`, `message`).
- F.2 Switching on calls `PUT .../agents` with `{enabled: true, realm}`; the realm defaults to the one already set, else `master`.
- F.3 Switching off confirms, then calls `PUT` with `{enabled: false, realm}`.
- F.4 Changing the realm while on calls `PUT` and refetches.
- F.5 While the gateway client is not ready, the box says so and the Connect agent button stays usable (the API decides).
- F.6 A refusal (403 feature off, 409 not a FerrisKey deployment) shows the API message.

Out of scope: policy edit (`PUT .../agents/policies/{id}`).

## G. Organisation MCP switch

Goal: call `PATCH /organisations/{id}` with `{mcp_enabled}`. Agents only run when the organisation has it on (the API publishes `enabled = agents on && mcp_enabled`); the console had no control for it, so a deployment with agents on never got a ready gateway.

Invariants: only `mcp_enabled` is sent (the API refuses any other field with 422). [type] The switch is disabled without the manage-organisation right (never hidden). [test]

Acceptance

- G.1 Organisation Settings > General shows an "AI agents (MCP)" box with a switch reflecting `organisation.mcp_enabled`.
- G.2 Toggling calls `PATCH /organisations/{id}` with `{mcp_enabled}` and refetches the organisation; a refusal shows the API message and the switch returns to the server value.
- G.3 Turning it off confirms first (agents on every deployment of the organisation stop).
- G.4 In the Agent access box, when `organisation_mcp_enabled` is false, a notice says agents do not run until MCP is enabled for the organisation, with a link to Settings > General.

## H. Edit an agent policy

Goal: call `PUT .../agents/policies/{policy_id}`, so a policy can be changed instead of deleted and recreated.

Invariants: the policy keeps its name and its enabled flag on edit. [test] A policy the builder cannot represent (no stored `rule`) is never rewritten from the form. [test]

Acceptance

- H.1 The policy sheet (View Cedar) offers "Edit policy" for policies the builder can represent; it opens the policy form prefilled with the effect, agent, tools and time window.
- H.2 Saving calls `PUT` with the same name, the same enabled flag, the regenerated Cedar and rule, then refetches the policies and closes the sheet with a toast.
- H.3 A 422 (Cedar does not parse) or any refusal shows the API message and keeps the form open.
- H.4 For a policy without a builder `rule`, Edit is not offered and the sheet explains the policy was written outside the builder.
