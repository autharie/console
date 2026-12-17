# Platform locations

Reference: the API spec `autharie/autharie` `docs/specs/platform-capacity.md` (PR #114). The API gained locations: a provider and one of its regions, e.g. `scaleway/nl-ams`, each open or closed with an optional cap on the clusters it holds at once. A closed or full location is out of stock for built offers and refuses a Launch build. This spec is the console side, and follows `platform-cluster-shape.md`.

## Context

- `GET /platform/locations` (view_estate) lists every location with `open`, `max_clusters` (null is no cap) and `clusters_in_use`, the built clusters of every blueprint together (Dev, Starter, Launch).
- `PUT /platform/locations/{provider}/{region}` (operate_fleet) creates or replaces `{ open, max_clusters }`. A cap below the clusters in use is accepted: the location is then full.
- `DELETE /platform/locations/{provider}/{region}` (operate_fleet) answers 409 while clusters are in use and 404 when the location does not exist.
- `POST /platform/dataplanes` answers 422 `E_REGION_NOT_BUILDABLE` for a closed or unknown location and 409 `E_OFFER_OUT_OF_STOCK` for a full one.
- The fleet audit log gained `location.set` and `location.removed`, with a `location` target and the state `{ open, max_clusters }` before and after.
- The providers come from `GET /providers`. Only `scaleway` today; `ovh` follows.

## Scope

1. `src/api/api.client.ts` is regenerated from the API's `openapi.json`. The API no longer publishes the theme token types, so `src/domain/auth-pages/tokens.ts` owns them.
2. `usePlatformLocations()` reads the locations under `['platform', 'locations']`. `useSetLocation()` and `useDeleteLocation()` refresh the locations and the trail. Building, reshaping or removing a data plane refreshes the locations too.
3. Screen `/platform/locations`, next to Data planes in the platform navigation. A table of provider (logo and name), region, status (Open or Closed), and clusters in use: `in use / cap` with a bar, or `n clusters, no cap`. A full location shows a `Full (n/cap)` badge.
4. Edit sheet, `location:edit:<provider>/<region>`: status (Open or Closed) and most clusters (empty is no cap, a whole number from 0). A cap below the clusters in use shows a warning: the location becomes full and the clusters already built keep running.
5. Add sheet, `location:new`: provider (from `GET /providers`), region (letters, digits and dashes, as the provider names it), status and most clusters. It sends the same `PUT`. A location that already exists is refused in the form.
6. Remove dialog. Disabled, with the reason, while clusters are in use. A refusal of the API shows its message.
7. Without `operate_fleet`, the screen is read only: no add, edit or remove.
8. Build sheet. The region is a select of the open locations. A full one is listed but disabled, with `Full (n/cap)`. The shape options keep following the region. `E_REGION_NOT_BUILDABLE` and `E_OFFER_OUT_OF_STOCK` read as a closed and a full location.
9. The trail names `location.set` as "set location scaleway/nl-ams" and `location.removed` as "removed location ovh/GRA11", with what changed: `cap 20 → 15`, `open → closed`, `added: open, no cap`, `was closed, cap 20`.

## URL

- `/platform/locations?sheet=location:new` opens the add sheet.
- `/platform/locations?sheet=location:edit:scaleway/nl-ams` opens the edit sheet.

## Acceptance

- PL1. A location view maps to a row, an absent cap reads as no cap, and the rows sort by provider and region. (vitest)
- PL2. A location is full once its clusters in use reach its cap; without a cap it never is. (vitest)
- PL3. The form refuses an unknown provider, an empty or malformed region, an existing location, and a cap that is not a whole number from 0; an empty cap sends `max_clusters: null`. (vitest)
- PL4. A cap below the clusters in use warns; a cap at or above does not. (vitest)
- PL5. Removal is blocked while clusters are in use. (vitest)
- PL6. The build lists open locations only, the full ones disabled. (vitest)
- PL7. The build refusals read as a closed and a full location. (vitest)
- PL8. The trail words `location.set` and `location.removed` with what changed. (vitest)
- PL9. `pnpm exec tsc -b && pnpm lint && pnpm format:check && pnpm test && pnpm build` pass.

## Out of scope

The provider of a Launch build: `POST /platform/dataplanes` carries a region only and the API builds on Scaleway. Once a second provider can build, the request needs a provider and the build sheet sends the location's. Caps per offer or per organisation.
