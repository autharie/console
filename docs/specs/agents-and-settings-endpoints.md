# Wire the agents, webhook catalogue and IAM settings endpoints

Goal
Replace mock or constant data in the identity screens with the API endpoints that already exist and that the console did not call.

Context
Audit of `autharie/openapi.json` (163 operations) against `console/src`: these operations had no caller and have a screen or a constant standing in for them. Wiring rules are in `docs/api-wiring/SPEC.md` (hooks inline, adapters pure, no comments, tokens only).

Out of scope

- Platform endpoints (quotas, plan, operators, releases rollout), cluster-profile resize, `actions` history, `logs/group`, invitation accept page.
- Anything in `autharie/` (no API change).
- Editing the generated `src/api/api.client.ts`.

Invariants

- Every call goes through `createApi` with the generated types. No hand-written DTO that duplicates a generated one. [type]
- A secret returned by a sealed flow is shown once and never stored in the query cache. [test]
- Destructive actions (delete agent, delete server) go through `confirmDialog`. [test]
- An agent whose `access` is `pending` is never shown as connected. [test]
- Mutations invalidate the list they change. [test]

Workstreams (one PR each, stacked in this order, each branch targets the previous)
W0 fix/iam-poll-latency PR 38. Faster sealed polling. Done.
W1 feat/agents-clients Connected agents list, approve/block/unblock/delete, "approval required" switch, rotate secret of autonomous agents.
W2 feat/agents-servers MCP servers: list, register, change, remove, discover.
W3 feat/webhook-catalog `GET /webhook-events` and `GET .../webhook-realms` replace the constant and the realm picker source.
W4 feat/iam-settings `GET` and `PUT .../iam-settings` on the identity Overview.

Acceptance

- W1.1 The Agents page lists `GET .../agents/clients` rows: name or client id, kind, source, access state, last seen.
- W1.2 A `pending` row offers Approve and Block; an `approved` row offers Block; a `blocked` row offers Unblock; every row offers Delete.
- W1.3 Each action calls its endpoint then refetches the list. A failure toasts the API message and leaves the row unchanged.
- W1.4 Delete asks for confirmation naming the agent.
- W1.5 The "Require approval for new agents" switch reflects `approval_required` and calls `PUT .../agents/access`.
- W1.6 Rotate secret on an `autonomous` row runs the sealed flow (`POST .../autonomous/{id}/rotate`, poll `agents/credentials/{request_id}`), then shows the new secret once with copy. Not offered on `delegated` rows.
- W1.7 `truncated: true` shows a one-line notice that the list is partial.
- W1.8 Loading, empty and error states use the existing `SkeletonRows`, `EmptyState`, `ErrorNotice`.
- W2.1 A "MCP servers" box lists `GET .../agents/servers`: name, slug, url, enabled, discovery phase and tool count.
- W2.2 Register sheet validates slug (`^[a-z][a-z0-9-]{1,30}$`, not `ferriskey` or `autharie`) and an `https://` url before calling `POST`.
- W2.3 Change sheet edits name, url, enabled (`PUT`). Remove confirms then `DELETE`.
- W2.4 "Discover tools" calls `POST .../discover` and toasts that it was asked; the list refetches.
- W2.5 The generated `mcp_url` of a server is copyable.
- W3.1 The webhook form's event picker is fed by `GET /webhook-events`, grouped by `group`. `WEBHOOK_EVENTS` is removed.
- W3.2 The create form has no realm picker (the webhook uses the current realm). It reads `GET .../webhook-realms` and, when the current realm is not listed, shows a notice and disables submit. Amended: the picker the first draft assumed does not exist.
- W3.3 While loading or on error, the picker shows the existing states and submit is disabled.
- W4.1 The Overview reads `GET .../iam-settings` and shows branding colors and radius.
- W4.2 Saving calls `PUT .../iam-settings` (202) and shows the request status (`request.status`) until it settles, polling like webhooks do.
- W4.3 An unset field is sent as null, never as an empty string.

Simulation
No. No concurrency or time rule beyond the existing polling helpers.

Risks / open questions

- W4: the Overview currently shows static settings with no field list in the mockup; the editable fields are limited to what `BrandingInput` accepts (colors, radius). Owner: W4 implementer, report any mismatch.
- W1: `AgentClient.name` is nullable; fall back to `client_id`.

Verify (exit, per PR)
export PATH=/opt/homebrew/bin:$PATH
pnpm tsc -b && pnpm test && pnpm lint && pnpm format:check
