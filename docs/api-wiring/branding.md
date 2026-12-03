# API wiring: branding

Scope: `src/api/{branding,auth-pages,email-template}.api.ts`, `src/api/mock/{branding,auth-pages,email-template}.db.ts`, `src/domain/{branding,auth-pages,email-templates}/**`, `src/routes/{branding,mail-builder,page-builder}.tsx`.
Sources read: `api/openapi.json` (tag branding, 10 operations), `api/libs/autharie-api/src/handlers/deployments/{themes,smtp}.rs`, `api/docs/specs/branding.md`, old console `autharie_old/apps/console/src/api/{themes,smtp,branding-scope}.ts` and `src/domain/branding/**`.

## What the API really offers

Base: `/organisations/{organisation_id}/deployments/{deployment_id}/branding/{realm}/...`. `{realm}` is a realm NAME string (`customers`), not the realm UUID of the console route. Adapter resolves `realmId` (UUID) to `realm.name` from shared realms (Foundation). Only FerrisKey deployments (409 otherwise). View needs VIEW_INSTANCES, change needs MANAGE_INSTANCES (403).

| Operation | operationId | Notes |
|---|---|---|
| GET `.../branding/realms` | list_branding_realms_handler | `{data: string[]}` |
| GET/PUT/DELETE `.../{realm}/smtp` | get/put/delete_smtp_handler | one SMTP config per realm, password write-only, 202 + state Pending/Applied/Failed |
| GET/POST `.../{realm}/themes` | list/create_theme_handler | max 10 per realm, name unique (case-insensitive), `state` (revision + phase) of last send to FerrisKey |
| PUT/DELETE `.../themes/{theme_id}` | update/delete_theme_handler | PUT = rename and/or tokens, delete refused if active (409) |
| POST `.../themes/{theme_id}/activate` | activate_theme_handler | 202, one active per realm |
| POST `.../themes/deactivate` | deactivate_themes_handler | 202, back to FerrisKey default |

Document model: a theme is NOT an opaque JSON. It is `{id, name, tokens, active, created_at, updated_at}` with typed `ThemeTokens` (`additionalProperties: false`, unknown field = 400, <= 32 KiB): `colors` (18 hex keys), `fonts` (baseSize 10-24, url, title/subtitle/body/buttons/inputLabels `{weight 100-900 step 100, sizePct 50-300}`, links + style), `borders` (radii/weights 0-64, widgetShadow none|small|large), `spacing` (widgetPadding, fieldGap, sectionGap 0-128). No page tree, no version history, no draft/published split: versioning is only a per-realm `revision` of the data-plane send, exposed as `state`. SMTP is a typed struct, not a document.

NOT in the API (confirmed: no handler, no openapi path, `grep email-template` = 0): email templates (planned by `api/docs/specs/branding.md` S4 as `GET/PUT/DELETE .../{realm}/email-templates/{email_type}` with `structure: json`, types reset_password | magic_link | email_verification, MJML rendered server side, 256 KiB), page trees / page builder documents (declared out of scope in the spec: "Page trees a customer built in FerrisKey are kept as they are"), custom domains and DNS (spec: "Soon", nothing behind), phone/SMS provider and templates, test email, logo/image upload, plan gate read.

## Table

Status: API = fully served, PARTIAL = served in part (gaps in notes), MOCK = no endpoint, mock kept.

| UI action or query | file (hook/container) | endpoint | request mapping | response mapping | status | notes |
|---|---|---|---|---|---|---|
| Load Login branding (colour, background, layout, title, logo, methods) | `useLoginSettings` in `src/api/branding.api.ts`; `LoginFeature` | GET `/organisations/{o}/deployments/{d}/branding/{realm}/themes`, list_themes_handler | path: orgId, deploymentId, realm name | active theme `tokens.colors.primaryButton` -> `theme.color`, `tokens.colors.pageBackground` -> `theme.background`; no active theme -> `INITIAL_LOGIN` neutral defaults | PARTIAL | `layout`, `title`, `logo`, `methods` (passkey/google/magic/mfa/reg) have no token: kept in mock (see rows below). Plan gate: list is allowed whatever the plan |
| Publish Login branding (button "Publish") | `useSaveLogin`; `LoginEditor.onPublish` | PUT `.../themes/{theme_id}` update_theme_handler, then POST `.../themes/{theme_id}/activate` activate_theme_handler; POST `.../themes` create_theme_handler when the realm has no theme | `{tokens:{colors:{primaryButton,pageBackground}}}` (PUT replaces `tokens`, so adapter merges with current tokens first); name `Default` on create | 200/201 `ThemeView`, 202 on activate; invalidate `brandingKeys.login` and `authPagesKeys.all` | PARTIAL | Login screen and Theme screen edit the same API theme: share one adapter. `primaryButtonLabel` must stay readable on the new colour (adapter derives black/white). 403 when plan has no branding, 409 non-FerrisKey or 10 themes. `layout`/`title`/`logo`/`methods` still go to mock |
| Login: layout (card/split), title, logo, method toggles | `LoginEditor` (`onLayout`,`onTitle`,`onMethod`) | none | n/a | n/a | MOCK | Tokens have no layout/title/methods. Methods are realm auth settings, an identity-domain concern, not branding |
| Login: logo upload (file input) | `LoginEditor.onLogo` | none | n/a | n/a | MOCK | No asset endpoint, no logo token. Only the filename + size string is stored today |
| Login: discard draft | `LoginEditor.onDiscard` | none | n/a | n/a | MOCK | client state reset, no call |
| List custom domains | `useDomains`; `DomainsFeature` | none | n/a | n/a | MOCK | Spec: "Soon", nothing behind |
| Add custom domain (sheet) | `useAddDomain`; `NewDomainSheet` | none | n/a | n/a | MOCK | same |
| Verify domain DNS | `useVerifyDomain`; `DomainsFeature.check` | none | n/a | n/a | MOCK | same; mock flips status to Verified |
| Remove domain | `useRemoveDomain`; `DomainsFeature.confirmRemove` | none | n/a | n/a | MOCK | same |
| Show DNS records of a pending domain | `dnsRecordsFor`, `DomainsFeature.onShowRecords` (search `dns`) | none | n/a | n/a | MOCK | records are computed from `DNS_TARGET` constant |
| Renew certificate | `DomainsFeature.onRenew` | none | n/a | n/a | MOCK | toast only |
| Load email provider | new `useSmtp` in `branding.api.ts`; `EmailFeature` (today `useState(INITIAL)`) | GET `.../{realm}/smtp`, get_smtp_handler | path realm name | `data: null` -> empty form; else host, port (number -> string), username, from_name+from_email -> `Name <email>`, `password_set` -> placeholder mask, `state.phase` -> badge Pending/Applied/Failed(message) | PARTIAL | UI has no state badge: add one. UI providers Postmark and Amazon SES (token, accessKey, region) have no API field |
| Save email provider ("Save") | new `useSaveSmtp`; `EmailFeature.onSave` | PUT `.../{realm}/smtp`, put_smtp_handler | `{host, port:int 1-65535, encryption, username, password?, from_email, from_name}`; adapter splits `from` string; `encryption` has no UI field: default `starttls` for 587, `tls` for 465, else `none` | 202 `SmtpSavedResponse`; invalidate smtp key; poll while Pending (old console polled 3 s) | PARTIAL | Only SMTP provider is real. Password required on first save (400), omitted afterwards keeps stored one: never send the mask. Postmark/SES stay MOCK (no key) |
| Remove email provider | new `useRemoveSmtp` (no UI trigger today) | DELETE `.../{realm}/smtp`, delete_smtp_handler | path | 202 | API | Not reachable from the mockup. Wire the hook, add a button only if the user asks (open question 3) |
| Switch email provider (SMTP/Postmark/SES) | `EmailFeature.onProvider` (search `provider`) | none | n/a | n/a | MOCK | URL state only; non-SMTP choices cannot be saved to the API |
| Send test email (provider page) | `EmailFeature.onTest` | none | n/a | n/a | MOCK | FerrisKey has no route; API spec explicitly refuses a test button |
| Phone: save provider | `PhoneFeature.onSave` | none | n/a | n/a | MOCK | Spec: "Soon" |
| Phone: switch provider (Twilio/Vonage/None) | `PhoneFeature.onProvider` | none | n/a | n/a | MOCK | URL state |
| Phone: send test SMS | `PhoneFeature.onTest` | none | n/a | n/a | MOCK | no endpoint |
| Load theme + page docs + live state | `useAuthPages` in `auth-pages.api.ts`; `ThemeScreen`, `AuthPagesScreen`, `BuilderRoute` | GET `.../{realm}/themes`, list_themes_handler | path | active theme tokens -> `AuthTheme {c,bg,card,text,radius,font,mode}` (see mapping below); `live`: no active theme -> `draft`, active + `state.phase` Applied -> `live`, Pending -> `changed`, Failed -> `changed` (toast message); `docs` stays from mock | PARTIAL | Token mapping: `c`<-colors.primaryButton, `bg`<-colors.pageBackground, `card`<-colors.widgetBackground, `text`<-colors.bodyText, `radius`<-borders.widgetRadius. `font` (roboto/arial/georgia/mono) has no token (only `fonts.url` for a CSS file) and `mode` (light/dark) has none: both stay in mock. The mock `live` can never be "changed" from the API alone (no draft vs applied diff) |
| Edit theme token (primary colour, background, radius, font) | `useUpdateTheme`; `ThemeScreen.onPatch` | PUT `.../themes/{theme_id}` update_theme_handler (create via POST when no theme) | merge patch into current tokens: `c`->primaryButton (+ primaryButtonLabel contrast), `bg`->pageBackground, `radius`->borders.widgetRadius, buttonRadius, inputRadius | `ThemeView`; optimistic cache write kept | PARTIAL | Each keystroke-like change would be a PUT: debounce or keep the draft local and send on Publish (recommended, matches "Publish" button and avoids Pending churn; PUT on a non-active theme sends nothing to the data plane, on the active one it does). `font` patch stays mock |
| Toggle light/dark mode (applies surface presets) | `ThemeScreen.onMode` (`useUpdateTheme`) | PUT `.../themes/{theme_id}` | `MODE_SURFACES[mode]` -> pageBackground, widgetBackground, bodyText | `ThemeView` | PARTIAL | `mode` flag itself not stored; only the three colours it implies |
| Theme: discard draft | `ThemeScreen.onDiscard` | none | n/a | n/a | MOCK | toast only today; with API: re-fetch themes to reset the local draft |
| Publish theme (Theme screen "Publish") | `usePublishTheme`; `ThemeScreen.onPublish` via `publishTheme()` | POST `.../themes/{theme_id}/activate` activate_theme_handler (after the PUT) | path theme_id | 202 `ThemeView`; optimistic `live` kept, then poll list `state` | PARTIAL | Publishes tokens only. Page docs are not sent anywhere. Toast host `PUBLISH_HOST` is a constant, not an API value |
| Publish all pages (Pages list "Publish", enabled only when all pages ready) | `AuthPagesScreen`; `usePublishTheme` | same as above | same | same | PARTIAL | Same hook as the row above, second entry point. Copy implies pages are published: they are not (see page docs row) |
| Use FerrisKey default look (no active theme) | none today | POST `.../themes/deactivate` deactivate_themes_handler | path | 202 `{}` | API | No UI trigger in the mockup; hook optional (add `useDeactivateTheme` only if a control is added) |
| Delete / rename / duplicate / create extra theme, import/export JSON | none (UI edits a single implicit theme) | POST/PUT/DELETE themes | n/a | n/a | MOCK | Not in the mockup. API supports up to 10 named themes; UI shows one. Out of scope unless asked |
| Save one auth page (builder "Save", Ctrl+S) | `useSavePage`; `BuilderScreen.save` | none | n/a | n/a | MOCK | `PageDoc {tree: BlockNode[], va}` has no destination: API stores no page tree (spec out of scope; FerrisKey page trees are kept untouched) |
| Page history: undo / redo | `historyReducer` in `model/history.ts`; `BuilderScreen` | none | n/a | n/a | MOCK | In-memory snapshot stack (limit 100). There is no server-side page history or revert |
| Reset page to default layout | `BuilderScreen.resetPage` | none | n/a | n/a | MOCK | local `seedTree` |
| Builder: add/move/duplicate/delete block, edit text/props, vertical align, providers, presets | `BuilderScreen` (`doc-ops.ts`) | none | n/a | n/a | MOCK | pure local reducer on `PageDoc` |
| Builder: image upload (<400 KB, data URI) | `BuilderScreen.uploadImage` | none | n/a | n/a | MOCK | inlined `data:` URI into `props.src`; no asset endpoint |
| Builder: device, preview, left tab, pane (URL state) | `BuilderScreen.setSearch` | none | n/a | n/a | MOCK | URL only |
| Builder: back with unsaved changes (discard dialog) | `BuilderScreen.back` | none | n/a | n/a | MOCK | local |
| Pages list cards (status Ready / N missing) | `AuthPagesScreen`, `pageStatus()` | none | n/a | n/a | MOCK | computed from mock docs |
| List email templates | `useEmailTemplates`; `TemplatesListPage` | none | n/a | n/a | MOCK | API spec plans only 3 types (reset_password, magic_link, email_verification) and one template per type per realm; UI lists 4 named templates (Verify, Reset, Invitation, New device). No endpoint exists yet |
| Save email template (builder "Save", Ctrl+S) | `useSaveEmailTemplate`; `BuilderSession.saveNow` | none (future: PUT `.../{realm}/email-templates/{email_type}`) | n/a | n/a | MOCK | See document compatibility: `MailDoc` JSON string is not the API `structure` |
| Email builder: send test email (top bar) | `BuilderSession` `onTest` | none | n/a | n/a | MOCK | no route (FerrisKey has none) |
| Email builder: start from preset / apply template | `BuilderSession.applyPreset` | none | n/a | n/a | MOCK | local replace of layout |
| Email builder: undo/redo, add/move/duplicate/delete node, rich text, variables, columns, social, image upload, device, preview | `BuilderSession`, `editor/reducer.ts`, `model/tree.ts` | none | n/a | n/a | MOCK | local reducer; image is a data URI (<400 KB) |
| Templates list: open builder (Edit) | `TemplatesListPage.onEdit` | none | n/a | n/a | MOCK | navigation. Template create/duplicate/delete are NOT in the UI, nothing to wire |
| Resolve route `realmId` to API realm name | adapter used by every API row above (reads shared realms) | (optional) GET `.../branding/realms`, list_branding_realms_handler | path | `string[]` of realm names | API | Names come from the Foundation realms migration; this endpoint only needed to validate/disable branding for a realm. Not required for the screens |

## Document-shape compatibility

### Theme and Login (PARTIAL, feasible)
API `ThemeTokens` is a flat typed schema, camelCase, `additionalProperties: false`. UI `AuthTheme {c, bg, card, text, radius, font, mode}` and `LoginTheme {color, background, layout, title}` map to 5 colour keys and radii only.
- Mapped: c->`colors.primaryButton`, bg->`colors.pageBackground`, card->`colors.widgetBackground`, text->`colors.bodyText`, radius->`borders.widgetRadius`/`buttonRadius`/`inputRadius` (0-64; UI uses 0/6/12/20, fine).
- Unused API tokens (UI has no control): 13 other colours, `fonts.*`, `spacing.*`, `borders.*Weight`, `widgetShadow`. Adapter must preserve them on PUT (merge with current tokens, since PUT replaces `tokens`), never blank them. Old console had a full token builder (Colors, Typography, Buttons, Inputs, Widget, Page panels) in `autharie_old/.../domain/branding/theme-panels.ts` if more panels are wanted.
- Not representable: `font` key, `mode`, login `layout`, `title`, `logo`, `methods`. Hex must be `#rrggbb` (UI swatches are, 400 if not).
- Hex case: UI uses uppercase; API accepts hex, normalise on read to avoid dirty diffs.

### Page builder `PageDoc` (MOCK, incompatible)
`PageDoc = {tree: BlockNode[], va}`, 37 block types (`container, card, heading, username_input, passkey_button, identity_providers, consent_scopes, totp_qr_code, ...`), 14 page types (login, register, totp, ... account_chooser), props `p` with short keys (`dir, gap, pad, bg, r, fw, fs, src...`). The API stores no page tree and no per-page document: themes carry design tokens only. FerrisKey's own page builder format is a different schema and the operator never writes it. No endpoint can accept `PageDoc`. A real wiring needs a new API (e.g. `PUT .../{realm}/pages/{page_type}` storing an opaque JSON, revisioned, plus a data-plane action and a renderer that understands these block types, plus asset upload for `image.src`). Until then pages stay local, and the "Publish" copy must not claim pages go live.

### Email template doc (MOCK, endpoint missing and shape differs)
`EmailTemplate.doc` is a JSON string of `MailDoc {subject, pre, bg, font(roboto|arial|georgia|mono), brand, root: MailNode[]}`, nodes `section|column|text|image|button|divider|spacer|social` with `{id, type, p, c, html, nets}`; text is rich HTML with `{{variables}}`; `subject` and `edited` live beside the doc. API plan: `PUT {name, structure}` where `structure` is FerrisKey builder-core JSON (MJML blocks) rendered to MJML by the server, 256 KiB cap, `email_type` limited to reset_password | magic_link | email_verification, id = UUID. Gaps once the endpoint exists: (1) `MailDoc` is not FerrisKey `structure`, needs a converter or the API must accept an opaque doc and render it; (2) `subject`, `pre` (preheader) have no slot in `{name, structure}`; (3) variable names (`{{user.first_name}}`, `{{verify_url}}`) must match FerrisKey's per-type variables; (4) UI has Invitation and New device templates with no FerrisKey type; (5) images are inlined data URIs (up to 400 KB each, over 256 KiB total quickly).

### SMTP (PARTIAL, compatible)
Typed struct, no document problem. Gaps: UI `from: "Name <email>"` single string vs `from_name` + `from_email`; port string vs int 1-65535; no `encryption` field in UI; password mask `••••••••••` must never be sent (omit instead); Postmark/SES fields (`token`, `accessKey`, `region`) have no API field.

## Open questions for the user

1. Page builder: pages and email templates have no endpoint (API spec marks page editing out of scope and email-templates is a future slice S4 not in openapi.json). Keep them 100% MOCK for now, or do you want the API repo to get a `pages` and `email-templates` endpoint first (opaque JSON document, revision)?
2. Login and Theme screens both edit the one API theme (tokens only). OK to treat the Login screen's colour/background and the Theme screen as the same active theme named "Default", with layout/title/logo/methods/font/mode kept in mock?
3. Email provider: wire SMTP only. Postmark and Amazon SES entries cannot be saved to the API: hide them, keep them as visible-but-mock, or show "Soon"? Also add the missing "Remove provider" button and a Pending/Applied/Failed badge?
4. Publish semantics: Theme "Publish" = PUT tokens then activate (202, async Pending then Applied). Is it right that "Publish all pages" on the Pages list does the same and does not publish page docs?
5. Realm param: the API wants the realm name (`customers`), the route has the UUID. Confirm resolving it from the shared realms (Foundation) rather than changing the route.

## Suggested implementation order

1. Shared helper: realm UUID -> name, `useBrandingPath` (org, deployment, realm) and adapters `src/domain/branding/adapters/theme.ts` (tokens <-> LoginSettings / AuthTheme, merge-preserving, contrast label) with vitest.
2. SMTP: `useSmtp`, `useSaveSmtp`, `useRemoveSmtp` in `branding.api.ts`, adapter `adapters/smtp.ts` (from split, port, encryption, state), `EmailFeature` wired, polling while Pending.
3. Themes read: `useLoginSettings` and `useAuthPages` (theme + live) from list_themes; docs stay mock.
4. Themes write: create-or-update then activate for `useSaveLogin`, `useUpdateTheme` (draft local, send on Publish), `usePublishTheme`; toast API errors (403 plan, 409 limit).
5. Leave domains, phone, pages docs, templates, test sends, uploads on mock; fix publish copy if question 4 says so.

## Files this workstream touches

- `src/api/branding.api.ts`, `src/api/auth-pages.api.ts`
- `src/api/mock/branding.db.ts`, `src/api/mock/auth-pages.db.ts` (keep only mock-only slices: logo/layout/title/methods, font/mode, docs, domains)
- `src/api/api.client.ts`, `src/api/http.ts` (generated/foundation, consumed only)
- `src/domain/branding/adapters/{theme,smtp}.ts` (+ tests), `src/domain/auth-pages/adapters/theme.ts` (+ tests) (new)
- `src/domain/branding/pages/feature/{login,email}-feature.tsx`, `src/domain/branding/pages/ui/email-page.tsx` (state badge, provider list)
- `src/domain/auth-pages/pages/feature/{theme-screen,pages-screen,builder-route,publish}.ts(x)`
- Untouched: `email-template.api.ts`, `email-template.db.ts`, `src/domain/email-templates/**`, domains and phone features, `src/routes/{branding,mail-builder,page-builder}.tsx` (routes unchanged, URL state unchanged)
