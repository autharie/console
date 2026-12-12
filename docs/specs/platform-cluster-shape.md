# Platform cluster shape

Reference: the API spec `autharie/autharie` `docs/specs/platform-cluster-shape.md` (branch `feat/platform-cluster-shape`). The API gained a shape for the clusters the platform builds (node type, fewest and most nodes, volume), a reshape of a built cluster, the removal of a disabled platform cluster, and `GET /platform/dataplanes/shape-options`. This spec is the console side, and follows `launch-starter-offers.md`.

## Context

- Building a Launch data plane sent a region and a deployment limit. Every platform cluster had the chart's shape.
- A built plane could not be changed from the backoffice.
- The data plane view now carries `shape`, `pending_shape` and `reshape_failure`.
- `shape-options` answers the limits, the Launch and Starter defaults, the allowed node types with resources and a monthly price per node (minor units, EUR, excluding tax, 720 hours), and the nodes in use. It answers 503 when platform clusters are off.

## Scope

1. `src/api/api.client.ts` is regenerated from the API's `openapi.json`.
2. `useShapeOptions(region)` reads the options, keyed by region. The build sheet reads them once the region has settled.
3. Build sheet. Node type (option cards with vCPU, memory and price per node), fewest nodes, most nodes and volume, prefilled with the Launch defaults. It shows the estimate, `most nodes x price per node`, labelled as excluding tax and covering the nodes only, and the fleet use `in use / cap`. The build sends `shape`. A refusal of the API (400, 409, 503) shows its message.
4. Change shape sheet, `shape:<dataplane id>`, from the data plane page for a plane with a `shape`, no `pending_shape`, and status active or draining. It is prefilled with the applied shape and sends `PUT /platform/dataplanes/{id}/shape`. A change of node type shows a callout: the node pool is replaced and a deployment with one replica is interrupted while its pods move.
5. Fleet check. A build asks `in use + most nodes`. A reshape asks `in use + max(0, new most nodes - applied most nodes)`. Over the cap, the submit is disabled and says why.
6. Data plane list and page show the applied shape (`2–3 × DEV1-M · 100 GiB`), `Reshaping to …` while `pending_shape` is set, and the `reshape_failure` text in an error callout.
7. Removal. The data plane page offers `Remove data plane` for a disabled or failed plane. The confirm says the cluster is released first and the deletion is refused while a deployment is still on it.
8. The audit trail names `dataplane.reshape_requested` as "requested a new shape for".

## URL

- `/platform/dataplanes?sheet=build` opens the build sheet.
- `/platform/dataplanes/<id>?sheet=shape:<id>` opens the change shape sheet.

## Acceptance

- PS1. A shape form maps to a shape and back, and refuses a node type outside the list, a node count outside the limits, a most below the fewest, and a volume outside `1..max_volume_gib`. (vitest)
- PS2. The estimate is the price of the node type times the most nodes, in euros, and absent for an unknown node type. (vitest)
- PS3. A build counts its most nodes against the cap, a reshape counts its growth only, and the submit is blocked with a reason over the cap. (vitest)
- PS4. A change of node type is flagged, a change of bounds or volume is not. (vitest)
- PS5. The build request carries the shape. (vitest)
- PS6. A plane is offered a reshape only with a shape, no pending shape, and status active or draining. (vitest)
- PS7. The applied and the pending shape read as in scope 6. (vitest)
- PS8. The trail names `dataplane.reshape_requested`. (vitest)
- PS9. `pnpm exec tsc -b && pnpm test && pnpm lint` pass.

## Out of scope

The cost of the Public Gateway and of the load balancer. A reshape of a customer cloud cluster. Changing the region or blueprint of a built plane. A list row action for the change of shape.
