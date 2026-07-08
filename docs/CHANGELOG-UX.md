# UX Rebuild Changelog

Running log of the portal/admin UX rebuild. Newest first.
Companion docs: `docs/UX-REBUILD-PLAN.md`, `docs/ADMIN-FINALIZATION-PLAN.md`, `DESIGN_DRIFT_LOG.md`.

## 2026-07-08 — Session 4: Listing Approvals split-pane triage

- `views/admin/approvals.ejs`: rebuilt from card-per-item scrolling into a
  **split-pane triage** — queue list left (compact rows: thumb, title, New/Edit
  chip, seller, price), full review detail right. Selection uses Bootstrap
  list-tabs (`data-bs-toggle="list"`, vertical tablist), which gives arrow-key
  navigation and correct tab/tabpanel ARIA with zero custom JS.
- Detail pane shows full untruncated descriptions (it is the review surface) and
  keeps the diff panels for edit requests; edit-request queue rows show the
  pending image when one exists.
- New page CSS `public/css/pages/admin.css` (imported via `pages/index.css`):
  `.triage-list` (scrollable, border-separated rows; active row = `--UC-SURFACE-2`
  + 3px `--UC-PRIMARY` left rule) and `.triage-detail`. Tokens only, no shadows.
- Categories tab unchanged (compact cards remain the right density there).
- No route, controller, or data contract changes.

## 2026-07-08 — Session 3: Admin panel rebuild (first slice)

### Navigation
- `src/interfaces/web/middleware/globalMiddleware.js`: added `res.locals.currentPath`
  so templates derive nav state from the route, never from page-title strings.
- `views/partials/sidebar.ejs`: rebuilt. Path-based active states via `navActive()`
  helper (title-matching removed); admin nav grouped into **Moderation**
  (Listing Approvals, Categories) and **Management** (Manage Users, Analytics,
  Support); student nav grouped under **Selling**; `.portal-nav-label` section
  labels added (monospace uppercase, in `utilities.css`).
- Decision: **no route or folder renames.** URLs are a frozen contract;
  `/admin/stats` mismatch fixed at label level ("Analytics").

### Admin Dashboard (task-led rebuild)
- `views/admin/dashboard.ejs`: metric cards replaced with **work tiles** — every
  number links to where the work happens (approvals, users, listings) and pending
  tiles show a "Review" chip when action is needed (drift-log rule: metrics must
  communicate status or next action).
- Moderation queue re-rendered as flat scanable **list rows** (one bordered card,
  `list-group` rows) instead of one card per item — faster triage, less chrome.
- Quick Actions extended with Support Inbox. No controller/data changes.

### Demo data
- `database/seedDemo.js` (+ `npm run db:seed:demo`): idempotent seeder creating
  8 students, 5 active categories, 12 listings across all statuses (Active,
  Pending ×3, Draft, Sold, Rejected-with-reason) so moderation, pagination, and
  status chips render with realistic data. Run manually; never runs automatically.

## 2026-07-08 — Session 2: Admin finalization steps 1–4

- **Server-side reject validation**: `rejectListing` now fails without a trimmed,
  non-empty reason (`REJECTION_REASON_REQUIRED`) — previously only HTML `required`.
  Tests added (`test/application/adminUseCases.test.js`).
- **Guardrail QA confirmed existing protections**: self-demotion, self-block,
  self-delete, and last-active-admin guards were already in `adminUseCases`.
- **Category reject confirmation**: shared `views/partials/reject-category-modal.ejs`
  used from dashboard and approvals; no form contract changes.
- **Pagination on /admin/users** (approved contract): repository `listUsers` runs
  LIMIT/OFFSET + COUNT and returns `{ users, total }`; use case returns
  `pagination { page, pageSize: 20, total, totalPages }`; reusable accessible
  `views/partials/pagination.ejs` preserves filters in links.
- **Error pages**: 404/500 migrated to system classes (`.error-shell`,
  `.error-copy`, `.error-debug`); "Whoops/Oops" copy removed; debug info stays
  dev-only. Non-admin `/admin/*` access verified (flash + redirect).

## 2026-07-08 — Session 1: Portal consistency pass + dark-mode consolidation

- **18 views migrated** to one vocabulary: `uc-page-header` + `h2` titles,
  `btn-uc-main`/`btn-uc-subtle`/`btn-danger` only, `status-chip` statuses,
  decorative heading icons removed, zero inline styles in portal views.
- **Shared reject modal** (`views/partials/reject-modal.ejs`) with required reason;
  replaced two diverging modals (dashboard's was optional).
- **Moderation diff panels** tokenized: `.diff-panel--current/--pending`,
  `.diff-changed` replace `rgba(255,193,7,.1)` inline styles and `text-warning`.
- **New utility classes** (documented in DESIGN.md/drift log): `listing-thumb--review`,
  `listing-thumb--grid`, `review-thumb-empty`, `text-clamp-2`, `text-preline`,
  `listing-gallery-*`, `thumb-remove-btn`, `portal-user-avatar--xl`, `uc-form-shell`.
- **Dark-mode consolidation**: 6 of 8 dark blocks removed from `ux-rebuild.css`;
  new tokens `--UC-BAND-BG`, `--UC-NAV-ACTIVE-BG/TEXT`; `.text-warning` maps to
  `--UC-TEXT-PRIMARY`. Theme differences now live in `tokens.css`.
- **Copy pass**: flash messages and empty states calmed (no exclamation marks);
  profile danger zone consistently says "deactivate" (matches actual behavior).
- **Vue scoped** to `listings/create.ejs` (removed from global layout, ~150KB
  saved per page); categories table rows got real links for keyboard users.
