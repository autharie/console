# Launch and Starter offers

Reference: the API spec `autharie/autharie` `docs/specs/offers-launch-starter.md` (PR autharie/autharie#73). The API gained two offers, `launch` (shared cluster) and `starter` (one cluster per deployment, built by the platform). Each is opened per organisation by a feature flag (`offer_launch`, `offer_starter`) and is reachable only through a catalogue offer. This spec is the console side.

## Context

- The creation screens read `GET /offers`, which does not know the organisation. An offer a flag opens to one organisation is never listed there.
- The offer editor of the backoffice sends no `profile`, so every offer it creates has the `free` profile. It also requires a data plane, which the API refuses for `starter`.
- The backoffice can register a data plane, not ask the platform to build one.
- The deployment detail fetches `provisioning` and renders it nowhere. The API now also returns `egress_address`.
- The feature flag pages render whatever keys the API returns. Nothing to do there.

## Scope

1. Offers of an organisation. `useOrganisationOffers(orgId)` calls `GET /organisations/{organisation_id}/billing/offers` (same body as `GET /offers`). The creation funnel and the new deployment page use it instead of `useSelectableOffers`.
2. Hosting on the offer cards. `PlanColumns` gains one row, `Hosting`, from the offer's profile: `Shared cluster` for `free` and `launch`, `Dedicated cluster` for `starter`. The summary step of the funnel says, for a dedicated profile, that a cluster is created for the deployment and that it takes several minutes.
3. Building a cluster on the deployment overview. While `provisioning.status` is `provisioning`, the overview shows the step: `creating_infrastructure` "Creating the cluster", `installing_data_plane` "Installing the data plane", `setting_up_iam` "Starting the identity service". When it is `failed`, it shows the failure reason. When it is `ready` or absent, nothing is shown. The `Instance` box gains an `Egress IP` row, copyable, only when the API returns `egress_address`.
4. Profile in the offer editor. On create, a `Profile` choice: `free` "Free" with the detail "Shared, free size.", `launch` "Launch" with "Shared cluster.", `starter` "Starter" with "Dedicated cluster.". It is sent as `profile` and shown read only on edit. For `starter` the data plane picker and the missing data plane warning are hidden, no data plane is required and `data_plane_ids` is sent empty. The offers table shows the profile.
5. Build a Launch data plane. On Platform, Data planes, a second action `Build data plane` opens a sheet: Region, Deployment limit (whole number, at least 1). It calls `POST /platform/dataplanes` with `{ blueprint: "launch", region, max_deployments }`. On success the sheet closes and the list is refreshed. A refusal shows the API message (409 when the installation has no platform account).
6. Built planes in the list. A plane with a `blueprint` in `provisioning` reads "Building cluster" instead of "Waiting for first report". The owner of an `exclusive` plane reads "One deployment".
7. Names. `free` is labelled "Free", `launch` "Launch", `starter` "Starter", wherever an offer is named. The `free` row of the per-organisation offer switches was labelled "Starter, €49": it becomes "Free, €0". `launch` and `starter` get no switch there: the API refuses an override on an offer a flag opens.
8. `src/api/api.client.ts` is regenerated from the API's `openapi.json`.

## Acceptance

- LS1. With `offer_starter` on for the organisation only, the funnel lists the Starter offer; another organisation does not see it. (hook reads the organisation route; adapter test on the mapping)
- LS2. The `Hosting` row reads `Dedicated cluster` for a `starter` profile and `Shared cluster` for `free` and `launch`. (vitest)
- LS3. Creating on the Starter offer sends `offer: "starter"` and the offer's code as `tier`. (vitest on `deploymentRequest`)
- LS4. Each provisioning step maps to its label; `failed` carries the reason; `ready` and `null` map to nothing. (vitest)
- LS5. `egress_address` is shown only when present. (vitest on the adapter that builds the rows, or on the view model)
- LS6. A `starter` form with no data plane validates and its request has `profile: "starter"` and `data_plane_ids: []`. A `launch` or `free` form that is available with no data plane is refused. (vitest)
- LS7. The build form refuses an empty region and a limit that is not a whole number of at least 1, and maps a valid form to `{ blueprint: "launch", region, max_deployments }`. (vitest)
- LS8. A provisioning plane with a blueprint reads "Building cluster"; an `exclusive` allocation reads "One deployment". (vitest)
- LS9. `pnpm exec tsc -b && pnpm test && pnpm lint` pass, and `pnpm format:check` names no file this change touches (11 files, docs and untracked, fail it on `main`).

## Out of scope

Changing a deployment's offer to Launch or Starter from the "Change offer" sheet (the API refuses a change of hosting mode). MAU pricing. Removing a built data plane. Showing the cluster's nodes or cost.
