# Wiring the console to the Autharie API

Goal: every action and query of the new console that has an endpoint in the new API calls it. Where no endpoint exists, the in-memory mock stays, untouched.

Sources of truth
- API contract: `/Users/baptiste.parmantier/Development/ferrislabs/autharie/api/openapi.json` (163 operations). API code: `/Users/baptiste.parmantier/Development/ferrislabs/autharie/api/libs/autharie-api/src/handlers/**`.
- How the OLD console called it (architecture and wiring only, never UI): `/Users/baptiste.parmantier/Development/ferrislabs/autharie_old/apps/console/src/api/*.ts` and `src/domain/**` there.
- New console: `/Users/baptiste.parmantier/Development/ferrislabs/autharie/console`, `src/api/*.api.ts` (hooks), `src/api/mock/*.db.ts` (mock db), `src/domain/**/pages/feature` (containers).

Frozen decisions
1. Client. `src/api/api.client.ts` is GENERATED from openapi.json with `typed-openapi` (as the old console did), committed, never edited by hand. A script `pnpm api:generate` copies/reads `../api/openapi.json` (path overridable by `OPENAPI_PATH`). Types come from there; no hand-written DTO that duplicates a generated one.
2. Transport. `src/api/http.ts`: one `fetch` wrapper. Base URL `VITE_API_URL` (default `http://localhost:7777`). Adds `Authorization: Bearer <getAccessToken()>` from `src/lib/auth`. Non-2xx throws `ApiError {status, code, message}` parsed from the API error body. 401 triggers sign-in redirect once. No retries on 4xx.
3. Hooks. Same layering as today: `src/api/<domain>.api.ts` holds the hooks; each hook inlines its own `useQuery` / `useMutation` / `useQueryClient` (NO builder helper like `useXMutation`, NO shared mutation factory). Query keys stay exported (`deploymentKeys` ...). Mutations invalidate the affected keys on success.
4. Hybrid per action. A query or mutation with an endpoint calls the API through an adapter. One without an endpoint keeps its current mock implementation (`respond()` over the mock db) and is listed in the domain's table as `MOCK`. A screen can mix both. Never fake an endpoint.
5. Adapters. API DTO -> UI domain type conversion lives in `src/domain/<domain>/adapters/*.ts` (pure functions, unit-tested with vitest when they hold logic: status mapping, units, dates, ids). UI components keep their current props; the adapter bridges the gap. When a UI field has no API source, adapter fills a fixed neutral default and the table says so.
6. Ids and URLs. API UUIDs are the route ids. Display refs (`org_...`, `evt_...`) are derived from the UUID by a pure helper, never invented per call. Mock fixtures that were keyed by fake UUIDs stay only behind `MOCK` actions; where a screen lists API entities, the mock list for that entity is no longer consulted.
7. Empty and error states. Every query-backed screen renders loading (skeleton/spinner token already in `components/mockup`), empty (existing EmptyState copy) and error (toast with the API message + inline retry). Mutations toast the existing mockup copy on success and the API message on failure.
8. Shared data (`src/api/shared.api.ts`, `src/api/mock/shared.db.ts`): organisations, deployments, realms (identity instances), members, data planes, regions, tiers. Foundation workstream owns the migration of shared reads (organisations, deployments, members, regions, tiers, data planes) to the API; other workstreams consume them.
9. Rules inherited from `docs/mockup/SPEC.md` and WORKSTREAM.md: Tailwind tokens only, no hex, no comments in code, no `any`, URL state unchanged, hooks inline, prettier/oxlint/tsc clean.
10. Local stack: API on http://localhost:7777 (CORS allows http://localhost:5173), FerrisKey realm `autharie` on http://localhost:3334, console login already wired (`src/lib/auth`). Only the API process needs restarting if a handler changes; never edit the API repo from this task, report needed API changes.

Per-domain deliverable (written BEFORE code, in `docs/api-wiring/<domain>.md`): a table with columns `UI action or query | file (hook/container) | endpoint (METHOD path, operationId) | request mapping | response mapping | status (API / MOCK / PARTIAL) | notes`. Every hook in the domain's `*.api.ts` and every mutation reachable from a UI action appears exactly once.

PR stack (stacked, each targets the previous): foundation, organisation, infrastructure(deployment), identity, branding, platform+support.

## Decisions on the inventories' open questions (orchestrator, applying the rule "API where an endpoint exists, mock where none")

General: a UI element without endpoint stays visible and behaves as today (mock effect, same copy). A mock effect must never write into an API-backed entity's displayed state: mutations with no endpoint on an API row only toast (and keep their mock record keyed by id in a local overlay when the screen needs to show it). Rows created by a MOCK action are merged AFTER the API rows in the list hook. When copy becomes false because of the API (e.g. a credential in use), the API message replaces it.

Organisation
- Region step of the funnel stays, value ignored (API refuses `region`). Tiers/plans list and "Change plan" stay mock. Questionnaire stays mock.
- Roles: the five built-in roles stay as static read-only rows from fixtures; custom roles come from the API. Role-permission label to bitmask map lives in `src/domain/organisation/adapters/permissions.ts`.
- Invitations: API call per address, existing toast, no accept page, no link dialog. Retry/Restart on API rows: toast only.
- Organisation list: `GET /users/@me/organisations` (SH01). Display ref derived from UUID by a pure helper `orgRef(id)` in `src/domain/shared/ref.ts`.
- Permissions: `useMyPermissions(orgId)` is added; disable controls only when the bit is absent (never hide).

Infrastructure
- Maintenance window, CIDR labels (kept client-side per deployment in a mock overlay), resources, grants, Restart, Retry, scheduling stay mock. Security block and "Open admin console" keep UI, wire credential issuance to the API where the inventory says API. Quota rows for Realms/Applications/Agents stay mock; users/MCP servers/policies/webhooks use the API.

Identity
- Realm ids: deterministic UUID derived from deployment id + realm name (pure helper in `src/domain/shared/ref.ts`); the realm name is what the API gets. New realm stays mock. Users, realm orgs, realm roles, create/rotate application, webhook toggles/retry policy/test event stay mock; webhook event names keep the mockup's. Agents: use the real autonomous-agent flow; encryption helper goes in `src/domain/identity/lib/`. Cedar text: generated by the existing `cedarOf`, sent as is.

Branding
- Pages and email templates stay mock (no endpoint). Login and Theme screens edit the API theme named "Default"; fields without API source stay mock. SMTP provider is wired; Postmark/SES stay mock. Publish activates theme tokens only. Realm name from shared realms.

Platform and support
- Support is entirely mock. Release statuses: keep the UI vocabulary, lossy mapping in the adapter. Offers: Sandbox=`sandbox`, Starter=`free`, Business=`standard`, Enterprise=`scale` (`private` reads as Enterprise). Suspend, reactivate, act-on-behalf, New/Delete flag stay mock. Adapter defaults for data planes accepted as proposed in platform.md section 4.

Convergence points owned by the orchestrator: the shared workstream (B0) runs alone first and owns `src/main.tsx` exports (a `queryClient` module), `src/api/shared.api.ts`, `src/api/mock/shared.db.ts`, `src/domain/shared/**`, `src/components/mockup/layer.tsx` (peek -> query cache), `src/components/shell/**`. Domain workstreams run in parallel afterwards and do not touch those files.
