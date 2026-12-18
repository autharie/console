# Billing cadence

Reference: the API spec `autharie/autharie` `docs/specs/billing-cadence.md`. An organisation is billed monthly (the first month prorated from the opening, then a started month is due in full, so a deleted deployment still owes the rest of the month) or hourly (prorated to the second). A switch applies from the 1st of next month. This spec is the console side.

## Context

- `GET /platform/organisations/{id}/billing-cadence` (act_on_tenant) returns `{ current, next }`; `next` is null or `{ cadence, from }` with `from` a period `YYYY-MM`.
- `PUT /platform/organisations/{id}/billing-cadence` (act_on_tenant, audited) takes `{ cadence }` and schedules it from next month. Setting the cadence in force removes a pending switch.
- `GET /organisations/{id}/billing/account` carries `cadence`, the one in force this month.

## Scope

1. `src/api/api.client.ts` is regenerated from the API's `openapi.json`.
2. `useTenantCadence()` reads the cadence under `['platform', 'billing-cadence', id]`, only when the viewer has `act_on_tenant`. `platformActions.setCadence()` refreshes it and the trail.
3. Organisation page, Offers tab, under Plan: a Billing cadence box. It shows `Billed hourly this month.`, the pending switch (`Switches to monthly on 1 January 2027.`), a Monthly/Hourly choice, `Save cadence`, and `The change applies from the 1st of next month. This month keeps its cadence.`
4. Without `act_on_tenant` the box is left out: the API refuses the read too.
5. Choosing the cadence in force while a switch is pending enables Save: it removes the switch. With nothing pending, the cadence in force cannot be saved.
6. Billing settings page, Payment method box: `Billing cadence`, `Billed monthly` or `Billed hourly`, and its meaning. A monthly customer reads that a deleted deployment still owes the rest of the month. An organisation with no billing account reads as monthly.

## Acceptance

- BC1. The response maps to a view; an absent `next` reads as no pending switch. (vitest)
- BC2. A pending switch reads `Switches to hourly on 1 January 2027`. (vitest)
- BC3. Save is enabled only for a change, or to drop a pending switch. (vitest)
- BC4. The organisation page shows the box with the right, and not without. (vitest)
- BC5. The billing page states the cadence and its meaning. (vitest)
- BC6. `pnpm exec tsc -b && pnpm lint && pnpm format:check && pnpm test && pnpm build` pass.

## Out of scope

Showing the pending switch to the customer. Ordering nodes by the month.
