# UX Rebuild Plan — Portal Consistency Pass

Date: 2026-07-08
Scope: User (student) and Admin portal views. Public landing pages are out of scope.
Contract: `DESIGN.md`, `BrandGuidelines.md`, `public/css/tokens.css`.

## Problem

Roughly half the portal templates predate the design system and never migrated.
Symptoms: 4 competing page-header patterns, mixed heading levels, raw Bootstrap
button/badge/utility classes (`rounded-pill`, `bg-light`, `text-warning`,
`badge bg-*`, `shadow-sm`), inline styles (worst: `admin/approvals.ejs` with 15),
and a duplicated moderation queue with two different reject-modal contracts.

## Standard patterns (target state)

- Page header: `uc-page-header` wrapper, `<h2 class="fw-bold mb-0">` title,
  optional muted subline, actions on the right. No decorative icons in titles.
- Buttons: `btn-uc-main` (one primary per group), `btn-uc-subtle` (secondary),
  `btn-uc-outline`, `btn-danger` (destructive). No raw `btn-success`,
  `btn-warning`, `btn-outline-secondary`, `btn-light`, `btn-secondary` in portal views.
  Approve actions use `btn-uc-main`; Reject uses `btn-danger` (modal-confirmed).
- Status: `status-chip status-*` variants only. No `badge bg-*` in portal views.
- No inline `style=""` in portal views; repeated values become shared classes.
- No `rounded-pill` on buttons; pills only for badges/chips/icon controls.
- Empty states: state what is empty + one next action, calm copy, no exclamation marks.

## Phases

### Phase 1 — Unify the moderation workflow (this pass)
- Shared partial `views/partials/reject-listing-modal.ejs` used by both
  `admin/dashboard.ejs` and `admin/approvals.ejs`. Reason textarea is `required`
  with a visible label in both (previously optional on the dashboard).
- Same status-chip vocabulary and button set in both queue renderings.
- New documented moderation component classes (see "New patterns").

### Phase 2 — Migrate remaining views to the system (this pass)
Order: `admin/approvals` → `admin/dashboard` → `admin/stats` → `admin/user-form`
→ `student/dashboard` → `profile/*` → `listings/create|edit|upload|details`
→ `categories/index|_form` → `404/500`.
Per view: standard header, standard buttons/chips, remove inline styles and
prohibited utilities. No route, form-field, or controller changes.

### Phase 3 — Copy and small fixes (this pass)
- Flash messages: remove exclamation marks (`authController`, `listingController`).
- Empty-state wording aligned to DESIGN.md §15/§16.
- Profile "danger zone": action deactivates (confirmed in `profileUseCases.deleteOwnAccount`),
  so all copy says "deactivate". Route stays `/profile/delete` (frozen contract).
- Vue script moves from the global layout into `views/listings/create.ejs`
  (only consumer); saves ~150KB on every other page.
- `categories/index.ejs` row navigation gets a real link for keyboard users.

### Phase 4 — Deferred (separate sessions, in priority order)
1. **Dark-mode consolidation**: 39 of 40 `data-bs-theme` rule blocks live in
   `ux-rebuild.css`. Move per-component dark rules into component files with
   visual verification per component, then shrink `ux-rebuild.css`.
   Do not attempt alongside template migration.
2. **Pagination** for `admin/users`, marketplace, `my-listings` (touches
   repositories/use cases — needs its own brief).
3. **Loading/skeleton states** per DESIGN.md §15.
4. Replace layout title-string matching (`['Home', ...].includes(title)`) with an
   explicit `publicPage` flag passed by controllers.
5. Portal page titles: consider `h1` semantics for route titles (currently `h2`
   per the migrated-generation pattern; changing size/semantics is a deliberate
   decision, not cleanup).

## New patterns introduced (documented per DESIGN.md §21)

- `.listing-thumb--review`: 6.25rem square review thumbnail (moderation).
- `.diff-panel`, `.diff-panel--current`, `.diff-panel--pending`: side-by-side
  current-vs-requested comparison panels for edit-request moderation.
  Pending panel uses `--UC-STATE-WARNING-BG` + `--UC-WARNING` border.
- `.diff-changed`: highlights changed fields inside a diff panel
  (`--UC-PRIMARY-DARK`, weight 700). Replaces `text-warning`.
- `.text-clamp-2`: two-line clamp for descriptions in queue rows.

## Acceptance criteria

- All touched EJS templates compile.
- `npm run check:architecture` passes; `git diff --check` clean.
- Zero inline `style=""` in migrated portal views.
- Zero `rounded-pill` on buttons, zero `badge bg-*`, zero raw Bootstrap button
  variants (except `btn-danger`, `btn-close`) in migrated portal views.
- Reject requires a reason from both admin screens.
- Routes, form field names, form methods, and controller behavior unchanged
  (except approved flash-copy edits).
