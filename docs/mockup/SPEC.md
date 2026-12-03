# Console rebuild from the Autharie Console mockup

Source of truth: `docs/mockup/autharie-console.html` (copy of claude.ai/artifact/2bGhaH1rNhYbTs8X5AjFS2). The old UI (from `../autharie_old`) is NOT a source for any visual. Only architecture and wiring come from there.

## Goal

Pixel and behaviour fidelity to the mockup: same DOM structure, same class names, same copy, same sample data, same interactions (sheets, dialogs, menus, toasts, filters, forms, validation). The data is mocked.

## Frozen decisions

1. **Styling = Tailwind + shadcn, no copied CSS.** The mockup's stylesheet (lines 7-732 of the HTML) is a visual REFERENCE only. Every component is rebuilt with Tailwind utility classes (`cva` + `cn`) on top of shadcn/Radix components in `src/components/ui`. The mockup's palette, type scale, radii, spacing, shadows and animations are encoded once as Tailwind theme tokens in `src/index.css` (`:root` and `.dark`, `@theme inline`), then used through token classes. No hex colour and no mockup-specific CSS file in screens. Dark mode uses the existing `.dark` class (`src/components/theme-provider.tsx`).

   **Frozen token names** (values come from the mockup `:root`, light + dark, lines 12-28 of its `<style>`):
   `background` (bg1), `surface` (bg2), `muted` (n3), `secondary` (n4), `track` (n5), `border` (bd), `border-strong` (bd2), `foreground` (t1), `muted-foreground` (t2), `subtle` (t3), `primary` + `primary-hover` (pri, filled buttons), `brand` + `brand-hover` + `brand-soft` + `brand-container` + `on-brand` (br, brs, brc: links, active tab, focus ring colour), `ok`/`ok-soft`, `er`/`er-soft`, `wa`/`wa-soft`, `info`. Fonts: `font-sans` = Roboto 400/500, `font-mono` = Roboto Mono 400. Base text 14px/20px, letter-spacing .0025em. Radius base 6px (`rounded-md`), cards 8px (`rounded-lg`). Shadcn semantic vars (`card`, `popover`, `accent`, `input`, `ring`, `destructive`) are aliased to these.

2. **Layers.** `ui` components = pure presentational React producing the mockup DOM. `feature` containers = queries, mutations, state, router. Pattern per domain: `src/domain/<domain>/pages/{feature,ui}/`, imitate `autharie_old` for layering only.
3. **Data.** Sample data of the mockup is ported to typed fixtures in `src/domain/<domain>/data/*.ts` (owned by the workstream that uses it) and served through `src/api/<x>.api.ts` (TanStack Query hooks) over an in-memory db in `src/api/mock/<x>.db.ts` using `respond()` from `src/api/mock/respond.ts`. Mutations (add member, rename, revoke...) mutate the in-memory db and invalidate queries. Random-looking series must be generated with the mockup's seeded `rnd`/`gen` (port them to `src/lib/seeded.ts`, foundation owns it) so numbers match.
4. **Routing (shareable URLs, TanStack Router).** Every piece of view state that a person could want to share is in the URL. Nothing is in `localStorage` or a hidden store.
   - Path: `/o/$orgId/<tab>[/<sub>]` for the organisation space; `/o/$orgId/deployments/$deploymentId/<tab>[/<sub>]` for infrastructure; `/o/$orgId/deployments/$deploymentId/realms/$realmId/<tab>[/<sub>]` for identity; `/platform/<tab>[/<sub>]` for platform (staff). Only `/o` is abbreviated, every other segment is spelled out. `$orgId`, `$deploymentId`, `$realmId` are UUIDs. The sample data uses UUIDs as ids, the human name (`acme-prod`, `customers`) is only a display field.
   - Examples: `/o/<uuid>/overview`, `/o/<uuid>/settings/members`, `/o/<uuid>/support/<uuid>`, `/o/<uuid>/deployments/new`, `/o/<uuid>/deployments/<uuid>/observability/traces`, `/o/<uuid>/deployments/<uuid>/realms/<uuid>/branding/login`, `/o/<uuid>/deployments/<uuid>/realms/<uuid>/branding/templates/<templateId>/edit`, `/platform/dataplanes/<uuid>`, `/signin`.
   - Every tab, sub-tab and sub-menu entry is its own path segment, never component state. A page that switches content inside (webhooks endpoints/deliveries, tenant detail tabs) uses a path segment if the mockup used a hash sub, else `?tab=`.
   - Search params carry: filters, free-text search (`q`), sort (`sort`, `dir`), pagination (`page`, `pageSize`), time range (`range`), selected metric, selected row/sheet (`sheet=app:<id>` so a drawer is shareable), segmented controls. Each route declares `validateSearch` (plain parsing helpers in `src/lib/search.ts`, defaults applied, invalid values dropped). Default values are omitted from the URL. Changing a filter resets `page`. Use `replace` for typing in `q`, `push` otherwise.
   - Lists get real pagination (`Pagination` composite, default pageSize 10) wherever the mockup shows a table or list that can grow; the sample data stays the same, the pagination is additive and invisible when everything fits one page.
   - `goHash('d-observability-logs')` of the mockup's vocabulary is replaced by typed helpers in `src/lib/nav.ts`: `orgPath(orgId, 'settings/members')`, `deploymentPath(orgId, depId, 'observability/logs')`, `realmPath(orgId, depId, realmId, 'branding/login')`, `platformPath('dataplanes/' + id)`, each returning a `to` + `params` pair usable with `<Link>` / `navigate`.
5. **Session state.** The current org, deployment and realm come from the URL params, not from a store. `src/store/session.ts` (`useSyncExternalStore`) only holds `mode` (light/dark/system), `behalf` (acting on behalf of) and `signedIn`. Switchers (organisation, deployment, realm) navigate to the equivalent page in the target. Screen-local state that is not shareable (open menu, hover, form draft) uses `useState` in the feature container.
6. **Overlays.** `src/components/mockup/layer.tsx` (foundation): `toast(msg)`, `openSheet(node)`, `openDialog(node)`, `confirmDialog(opts)`, `<Menu>`, `<Popover>`, `<Spotlight>`, same classes (`.sheet`, `.modal`, `.pop`, `.ov`, `.toast`) and the same enter/exit animations.
7. **Primitives.** shadcn components in `src/components/ui/*` are restyled to the mockup (Button incl. variants pri/default/danger/ghost and sizes sm/icon, Input, Select, Textarea, Switch, Tabs, Table, Dialog, Sheet, DropdownMenu, Popover, Tooltip, Badge, Checkbox, Segmented control). Mockup composites live in `src/components/mockup/*` (names are frozen): `PageHeader`, `SectionTitle`, `Box`, `Stat`/`Stats`, `Meters`, `Field`, `StatusDot`, `Tag`, `StatusBadge`, `CopyButton`, `RowList`, `Timeline`, `Callout`, `DataTable`, `Chart`, `Icon`/`Logo`/`Sep` (exists), `EmptyState`. All Tailwind. Props instead of HTML strings.
8. **Not touched by workstreams:** `src/router.tsx`, `src/main.tsx`, `package.json`, `src/index.css`, `src/components/mockup/**`, `src/components/ui/**`, `src/lib/**`, `src/store/**`, `src/api/mock/respond.ts`, `src/api/api.*.ts`. A workstream needing a change there reports the exact line.
9. **Routes.** Each space exports its route list from `src/routes/<space>.tsx`: `orgRoutes`, `infraRoutes`, `identityRoutes`, `platformRoutes`. Foundation creates stubs, the workstream replaces its own file and only its own.

## Spaces and screens (mockup `V[...]` keys)

- `o` organisation: overview, deployments, audit, support, settings (general, members, roles, billing, usage, cloud, tokens, danger), `/new` funnel.
- `d` infrastructure: overview, observability (logs, traces, usage), backups, security, settings (general, resources, version, danger).
- `i` identity: overview, applications, users, organisations, roles, agents, webhooks, branding (login, domains, pages, theme, email, templates, phone), `/mail/$i` builder.
- `p` platform: overview, billing, deployments, organisations, support, dataplanes, upgrades, releases, features, trail.
- Shared: sign-in, `/portal/$t`, `/support/new`, notes drawer, spotlight (⌘K), profile sheet.

## Verify (exit)

```
PATH=/opt/homebrew/bin:$PATH rtk pnpm exec tsc -b
PATH=/opt/homebrew/bin:$PATH rtk pnpm lint
PATH=/opt/homebrew/bin:$PATH rtk pnpm build
```

## PR stack

1. `feat/ui-foundation` -> main
2. `feat/ui-organisation` -> 1
3. `feat/ui-infrastructure` -> 2
4. `feat/ui-identity` -> 3
5. `feat/ui-branding` -> 4
6. `feat/ui-platform` -> 5
