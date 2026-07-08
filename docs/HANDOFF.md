# Session Handoff — UX Rebuild & Feature Work

Last updated: 2026-07-08. This file lets any assistant (or future session)
continue the work cold. Read `AGENTS.md` first — it is the binding contract.

## Current state (all verified green)

- 45 EJS templates compile; 23/23 use-case tests pass; `npm run check:architecture` passes.
- **Admin area: code-complete.** All panels rebuilt (dashboard work-tiles,
  split-pane approvals, users toolbar+pagination, analytics trends, categories
  inline toggles, support triage). See `docs/ADMIN-FINALIZATION-PLAN.md`.
- **Users area: code-complete.** Task-led student dashboard, toolbar-consistent
  My Listings/Messages, full sell flow migrated.
- **Public area: code-complete** at markup level; palette alphas consolidated
  to `color-mix`. Visual polish decisions remain (see below).
- **Features shipped:** Favorites (details button + browse-grid bookmarks +
  Saved page + sidebar link), unread-messages sidebar badge, /admin/users
  pagination, analytics trend queries.
- Full dated history: `docs/CHANGELOG-UX.md`. Design rules added along the way:
  `DESIGN.md` + `DESIGN_DRIFT_LOG.md`.

## Blocking on the user (do not redo)

1. **Commit** — many sessions of work are uncommitted, mixed with the user's own
   earlier edits (notably `tokens.css`, `layout/nav.css`, `theme-toggle.js`,
   `partials/nav.ejs`). Recommend committing in logical chunks.
2. **Manual E2E/visual QA** — light/dark, keyboard, mobile per
   `docs/ADMIN-FINALIZATION-PLAN.md` §5. No agent in this environment has seen
   the rendered app; visual regressions are the open risk.

## How to verify any change (run all four)

```bash
node -e "const ejs=require('ejs'),fs=require('fs');/* compile all views */ require('child_process').execSync('find views -name \"*.ejs\"').toString().trim().split('\n').forEach(f=>ejs.compile(fs.readFileSync(f,'utf8'),{filename:f}))" && echo views-ok
npm test
npm run check:architecture
git diff --check
```

## Conventions established (beyond AGENTS.md/DESIGN.md)

- Portal page header: `uc-page-header` + `<h2 class="fw-bold mb-0">` + muted
  small subline. No decorative icons in headings anywhere.
- Buttons: `btn-uc-main` (one per action group; approve/primary),
  `btn-uc-subtle` (secondary/cancel/back), `btn-danger` (destructive, always
  confirmed via modal). Nothing else in portal views.
- Toolbars: compact `ux-card py-3` form row, submit labeled "Apply", Clear
  button (`btn-uc-subtle` with x icon) rendered only when filters are active.
- Empty states: bold one-liner + muted explanation + one next action; filtered
  vs truly-empty variants where filters exist.
- Nav active state: path-based via `res.locals.currentPath`
  (`globalMiddleware.js`) and `navActive()` in `views/partials/sidebar.ejs`.
  Never match on titles.
- Shared partials: `reject-modal.ejs` (listing rejection, reason required),
  `reject-category-modal.ejs`, `pagination.ejs` (preserves filters).
- Inline styles allowed ONLY for data-driven values (e.g. trend-bar heights).
- Palette transparency: `color-mix(in srgb, var(--UC-<PALETTE>) N%, transparent)`;
  raw palette rgba only in `tokens.css`.
- New-feature pattern (see Favorites, commit-worthy reference):
  repository (`src/infrastructure/.../favoriteRepository.js`) → use case with
  ok/fail results + tests → route (registered BEFORE `/:id` catch-alls) →
  controller via container injection → EJS view. No schema changes were needed;
  `listing_favorites` already existed.

## Next work, in recommended order

### 1. Fix findings from the user's E2E pass (when provided)

### 2. Password reset via email tokens (BRIEF — needs user approval first)
- Requires: new `password_reset_tokens` table (migration), a mail abstraction
  in infrastructure (dev implementation can log the link to console; no
  provider dependency needed initially), use cases (requestReset with token
  hash + expiry, resetWithToken), routes/views for request + reset forms.
- Replaces the DOB-based `resetPassword` flow in `authUseCases`.
- **Schema change → get explicit approval before building.**

### 3. Marketplace browse pagination
- Same contract pattern as /admin/users (LIMIT/OFFSET + total, reuse
  `views/partials/pagination.ejs`). Touches `browseListings` use case and
  `marketplaceReadRepository.getActiveListings`.

### 4. Public visual polish session (requires the user viewing pages)
- Off-palette values left in public CSS deliberately (whites/creams,
  `rgba(96,131,190,.55)`, `rgba(248,248,243,.78)`) — decide per-case with
  visual QA.
- `ux-rebuild.css` shrink: prove rules redundant one component at a time.

### 5. Smaller candidates
- Favorites count on student dashboard tile row.
- Admin approvals: preserve active tab across actions (post/redirect loses the
  categories tab selection).
- `docs/THEME-SYSTEM.md` referenced by AGENTS.md but check it stays accurate.

## Gotchas

- `views/layouts/main.ejs` picks the landing shell partly by matching `title`
  strings — deferred fix (pass `publicPage` everywhere instead).
- `dashboardController` serves both student and admin dashboards from
  `/dashboard` based on role.
- Marketplace browse cards are `<a>` elements; the save button is a positioned
  sibling inside `.market-listing-wrap` (never nest interactive elements).
- `mysql2`: use `.query` (not `.execute`) — the codebase relies on it.
- The Vue CDN script lives in `views/listings/create.ejs` only (not the layout).
- Session 9 (public nav + font roles) is logged in CHANGELOG-UX.md; heading role rule lives in base.css; remaining font QA note: Space Grotesk max weight 700.
- Footer fix (Session 9b): .landing-footer strong gets margin-bottom 0.6rem so column labels separate from link groups (grid gap 0.45rem alone felt uniform). User confirmed nav renders correctly via screenshot.
