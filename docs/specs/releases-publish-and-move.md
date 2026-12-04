# Releases: publish, move, offer to everyone

Reference: the old monorepo console (`autharie_old/apps/console/src/domain/releases`, `src/api/release.api.ts`). Same features, restyled with the current console components.

## Scope

1. Publish sheet fields, FerrisKey only (Keycloak is dropped for now), validated client-side, sent to `POST /releases/operator/{kind}`:
   - Version, exact (`26.0.1`), not a tag.
   - Risk: Drop in (`none`), Config may need attention (`config`), Breaking (`breaking`).
   - Release notes, optional.
   - Steps through (comma-separated versions, `steps_through`), a version cannot be a step towards itself.
   - Minimum operator version, optional.
   The release is created as `upcoming`; it is no longer made `available` automatically.
2. "Move" on each row: forward-only status change (`upcoming` → `available` → `deprecated` → `withdrawn`) through `PUT …/status`. The `withdrawn` item shows how many deployments are still on it and asks for confirmation.
3. "Offer to everyone": `PUT …/rollout` with `{percentage: 100, plans: null, pilot_organisations: []}`, only on `available` releases whose rollout is not already global.
4. Each row shows: version, status badge (Planned, Available, Deprecated, Withdrawn), risk badge, audience (rollout) label, deployments count ("nothing runs it" at 0), "still serving" when withdrawn with deployments. Notes are shown in the detail sheet only.
5. The existing Withdraw… button of the detail sheet becomes the same forward move.

## Acceptance

- R1. Publishing with an invalid version, a bad step, a step equal to the version or a bad minimum operator shows the field error and sends nothing.
- R2. A valid publish calls `POST /releases/operator/{kind}` with `version`, `risk`, and `notes`, `steps_through`, `minimum_operator_version` only when filled, and the new release shows as Planned.
- R3. Move only offers statuses after the current one, and calls `PUT …/status`; a failed call shows the API message in a toast.
- R4. Moving to `withdrawn` with deployments on it names the count in the confirmation.
- R5. "Offer to everyone" appears only for an available, non-global release and sends the body above.
- R6. Pure helpers (validation, next statuses, audience label) have vitest tests.
- R7. `pnpm tsc -b && pnpm test && pnpm lint` pass.

## Out of scope

Revising a release (`PATCH`), rollout preview, hold-backs, percentage and plan targeting.
