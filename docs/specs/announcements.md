# Announcements: tell customers what was added

## Problem

Customers have no way to learn that a capability was added to Autharie. The only "notes" in the product are the notes of a FerrisKey `Release`, and only staff sees them.

## Decision

A new concept, the **announcement**: a short text staff writes in the Platform space and publishes to every signed-in user. Users read announcements in a "What's new" panel opened from the header; a dot marks the ones published since they last opened it.

Term: `Announcement` in code, API and specs. "What's new" is the customer-facing label. Rejected synonym: "release note", because a `Release` is a FerrisKey version and already has `notes`.

Decided with the product owner (2026-12-07): platform additions only, shown in the console only, written by staff through the API, visible to everyone.

## Contract (frozen)

The control plane (`autharie/autharie`) owns it. The console generates its client from `openapi.json`.

```
Announcement = {
  id: uuid,
  title: string,          // 1..120 chars after trim
  body: string,           // 1..2000 chars after trim, plain text, line breaks kept
  link?: string | null,   // absolute https URL, 1..500 chars
  status: "draft" | "published",
  published_at?: string | null,   // RFC 3339, set at first publish
  created_at: string,
  updated_at: string,
}
```

| Method and path                            | Who                | Body                                                   | Answer                                                                                                           |
| ------------------------------------------ | ------------------ | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `GET /announcements?cursor&limit`          | any signed-in user |                                                        | `{ data: [Announcement], next_cursor? }`, published only, newest `published_at` first, `limit` 1..50, default 20 |
| `GET /announcements/unread`                | any signed-in user |                                                        | `{ data: { count } }`                                                                                            |
| `PUT /announcements/seen`                  | any signed-in user |                                                        | `204`, records "seen now" for the caller                                                                         |
| `GET /platform/announcements?cursor&limit` | `view_estate`      |                                                        | `{ data: [Announcement], next_cursor? }`, drafts included, newest `created_at` first                             |
| `POST /platform/announcements`             | `operate_fleet`    | `{ title, body, link? }`                               | `201 { data: Announcement }`, status `draft`                                                                     |
| `PATCH /platform/announcements/{id}`       | `operate_fleet`    | any of `{ title, body, link }`, `link: null` clears it | `{ data: Announcement }`                                                                                         |
| `PUT /platform/announcements/{id}/status`  | `operate_fleet`    | `{ status: "published" }`                              | `{ data: Announcement }`                                                                                         |
| `DELETE /platform/announcements/{id}`      | `operate_fleet`    |                                                        | `204`                                                                                                            |

Errors: `400` on a field outside its bounds (names the field), `403 MissingPlatformRight` on the platform routes, `404` on an unknown id, `409` when publishing an announcement that is already published. Unknown body fields are refused.

Unread count for a user = published announcements whose `published_at` is later than the user's last `seen` time, or later than `users.created_at` when the user never opened the panel.

Storage: table `announcements`, and one nullable column `users.announcements_seen_at`.

## Invariants

- I1. A draft never leaves the platform routes. `GET /announcements` and the unread count only read `published`.
- I2. Status only moves `draft` to `published`. Taking a published announcement back means deleting it.
- I3. `published_at` is written once. Editing a published announcement fixes its text and does not make it unread again.
- I4. An announcement has no audience: no plan, no organisation. Every signed-in user sees the same list.
- I5. Each platform write (create, edit, publish, delete) is recorded in the fleet trail with the acting subject. The body is not copied into the trail.
- I6. `body` is rendered as text. The console never injects it as HTML.

`status` is an enum on both sides. Title, body and link are validated newtypes in the domain, not checks in a handler.

## Console

1. Header: a "What's new" button left of Search. A dot shows when `count > 0`. It opens a sheet listing announcements (title, date, body, optional "Learn more" link), newest first, with "Load more" when `next_cursor` is set.
2. Opening the sheet calls `PUT /announcements/seen` and clears the dot. The unread count is fetched on load and refetched when the window regains focus.
3. Platform space: an "Announcements" tab. A table of all announcements (title, status badge, published date), a "New announcement" sheet (title, body, link, validated client-side with the bounds above), and on each row: Edit, Publish (draft only, with confirmation: "Every user will see it"), Delete (with confirmation).
4. Empty states: "Nothing new yet." for users, "No announcement yet." for staff.

## Acceptance

Control plane:

- A1. A signed-in user without the operator role lists published announcements and never receives a draft.
- A2. A newly published announcement raises that user's unread count by one; `PUT /announcements/seen` brings it to zero; editing the announcement afterwards leaves it at zero.
- A3. A user created after an announcement was published has an unread count of zero for it.
- A4. Create, edit, publish and delete answer `403 MissingPlatformRight` without the operator role.
- A5. A title, body or link outside its bounds answers `400` naming the field and stores nothing.
- A6. Publishing twice answers `409`; `published_at` is unchanged.
- A7. Each platform write adds one entry to the fleet trail.
- A8. `openapi.json` contains the eight routes. `cargo fmt --check`, `cargo clippy -D warnings`, `make test` and `make test-integration` pass.

Console:

- C1. The dot shows when the count is above zero and disappears once the sheet is opened.
- C2. The sheet lists what `GET /announcements` returns, shows "Nothing new yet." on an empty list, and renders a body containing `<b>` as literal text.
- C3. The Platform tab lists drafts and published announcements; an invalid form shows the field error and sends nothing.
- C4. Publish and Delete ask for confirmation, call the route, and refresh the list; a failed call shows the API message in a toast.
- C5. Pure helpers (form validation, date label) have vitest tests.
- C6. `pnpm tsc -b && pnpm test && pnpm lint` pass.

## Out of scope

Email or any notification outside the console. Targeting by plan or organisation. Markdown, images, categories. Translations (announcements are written in English). Scheduled publishing. A public changelog page. Per-announcement read state. Showing FerrisKey release notes to customers. Removing the mockup `NotesDrawer` still used by the email builder.

## Delivery

1. `autharie/autharie`: migration, domain module `announcements`, Postgres repository, handlers, `make openapi`. One PR.
2. `autharie/console`: regenerate the client, header button and sheet, Platform tab. One PR, after 1 is merged.
