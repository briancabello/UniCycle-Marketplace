# UX Rebuild Changelog

Running log of the portal/admin UX rebuild. Newest first.
Companion docs: `docs/UX-REBUILD-PLAN.md`, `docs/ADMIN-FINALIZATION-PLAN.md`, `DESIGN_DRIFT_LOG.md`.

## 2026-07-10 — Session 10: Rendered typography audit + role hardening

- Audited source declarations and computed styles on public, profile, and authenticated admin surfaces.
- Fixed the portal footer's Bootstrap system-font leak and mapped Bootstrap's body/sans/mono variables to UniCycle tokens.
- Narrowed the default display mapping from `h1–h3` to `h1–h2`; operational `h3–h6` component headings now default to DM Sans while explicit public/editorial selectors keep Space Grotesk.
- Overrode Bootstrap's `.font-monospace` utility with `--UC-FONT-MONO` and removed undeclared 750/850 weight values.
- Capped every explicit Space Grotesk exception at the loaded maximum of 700.
- Updated `DESIGN.md`, `BrandGuidelines.md`, `DESIGN_AUDIT.md`, `DESIGN_DRIFT_LOG.md`, `.interface-design/system.md`, and `docs/HANDOFF.md` with the durable ownership rules.

## 2026-07-08 — Session 9: Public nav fixes + font-role consolidation

### Public navigation (assessed: layout is sound, no rebuild)
- Structure already matches DESIGN.md §12 (brand left, centered board links,
  theme toggle + auth actions right; offcanvas-free Bootstrap collapse). Kept.
- Fixed the logged-in navbar variant's **title-string active states**
  (`title === 'Admin Panel'`, `title.includes('Category')`) → route-based
  `currentPath` checks, same pattern as the sidebar.

### Font roles (33 hardcoded stacks removed)
- Every `font-family: "Space Grotesk", sans-serif` → `var(--UC-FONT-DISPLAY)`
  and `"DM Sans", sans-serif` → `var(--UC-FONT-BODY)` across all CSS
  (nav, forms, info-pages, messaging, landing, landing-footer, ux-rebuild).
  Hardcoded stacks had weaker fallbacks than the tokens provide.
- **Role rule codified in `base.css`**: `h1–h3` (+ `.h1–.h3`) use the display
  face; `h4–h6` and body inherit `--UC-FONT-BODY`; metadata uses
  `--UC-FONT-MONO`. Previously heading fonts depended on scattered per-page
  rules, which is why styles differed page to page.
- Note for visual QA: Google Fonts loads Space Grotesk at 500–700 only; any
  `fw-bolder`/800 on h1–h3 will synthesize. DM Sans is loaded through 800.

## 2026-07-08 — Session 8: Browse bookmarks, unread badge, handoff doc

### Favorites on the marketplace grid
- `favoriteRepository.getFavoriteListingIds` + `favoriteUseCases.listFavoriteIds`;
  browse controller passes `favoriteIds` for students.
- Cards wrapped in `.market-listing-wrap` (position:relative); save button is a
  **positioned sibling** of the card link (cards are `<a>` — interactive
  elements must not nest). `.market-save-btn` in `pages/marketplace.css`:
  44px pill, tokens only, `.is-saved` state. Hidden on your own listings.

### Unread messages badge
- `messagingRepository.countUnreadForUser` (uses the existing
  `idx_messages_recipient_read` index).
- `attachUser` middleware (now optionally injected with `messagingRepository`)
  sets `res.locals.unreadMessages` for students; sidebar Messages link shows a
  soft-warning count badge when > 0.

### Continuity
- `docs/HANDOFF.md` created: current state, verification commands, established
  conventions, next-work order (incl. the password-reset brief that needs
  schema-change approval), and gotchas — so any future session can continue cold.

## 2026-07-08 — Session 7: Favorites feature + portfolio README

### Favorites (first new feature — full vertical slice)
- `favoriteRepository` (MySQL, uses existing `listing_favorites` table — no schema
  change): isFavorited / add (INSERT IGNORE) / remove / getSavedListings
  (joins listing, category, first image; Active/Sold only).
- `favoriteUseCases`: toggleFavorite (guards: listing exists, is published, not
  your own listing), getSavedListings, isFavorited. 3 new tests (23 total).
- Routes: `GET /listings/saved`, `POST /listings/favorite/:id` (student-only,
  registered before `/:id`). Controller redirects back via referer.
- UI: "Save for later / Saved" bookmark button on listing details (buyers only),
  new Saved Items page (card grid + remove), "Saved Items" sidebar link.
- Follow-up candidate: bookmark toggles on the marketplace browse grid
  (needs favorite-ids threading through the browse view model).

### README
- Rewritten as the portfolio front door: features by role, architecture diagram
  + rules, design-system doc index, quickstart with seeders, scripts table,
  testing approach, deliberate-scope limitations.

## 2026-07-08 — Session 6: Public track — palette alpha consolidation

- Public views audited: **zero** inline styles or prohibited utilities remained
  (the consistency pass had already covered markup). The real work was CSS-level.
- **97 raw `rgba(...)` palette-alpha values converted** to
  `color-mix(in srgb, var(--UC-<PALETTE>) N%, transparent)` across pages,
  components, layout, base, and the compat layer. Exactly value-preserving:
  the four palette tokens are constant across light/dark themes.
- Chose `color-mix` over new alpha tokens to avoid a 15-token sprawl; rule added
  to DESIGN.md §25 and the drift log. Raw palette rgba now lives only in
  `tokens.css`. (Requires evergreen browsers — `color-mix` baseline 2023.)
- Non-palette values (whites/creams, one off-palette blue) left untouched for
  the visual-QA session.

## 2026-07-08 — Session 5: Users area task-led pass + public CSS finding

### Student dashboard (task-led rebuild)
- Metric cards → **work tiles** linking to filtered My Listings views
  (`?status=Active|Pending|Draft|Sold`); Pending shows "Waiting", Drafts show
  "Finish" chips when non-zero.
- New **Needs attention** section: flat list rows for drafts (Add Photos CTA)
  and rejected listings (shows rejection reason + "Fix & Resubmit"). Derived
  from the existing `listings` payload — no controller changes.
- Recent listings capped at 6 with "View all (N)" link to My Listings.

### My Listings
- Filter card compacted to the standard toolbar (Apply + Clear-when-filtered),
  matching Manage Users and Support. Student messages needed no changes.

### Public CSS tokenization — investigated, deliberately deferred
- The ~90 raw color values in `landing.css`/`marketplace.css`/`info-pages.css`
  are almost entirely **alpha variants of Graphite** (paper-board shadows/borders)
  plus fixed whites/creams. No constant-token equivalents exist; converting them
  requires either `color-mix()` or new alpha tokens and **visual verification on
  the public pages**. Decision deferred to the Public track. The only palette
  hexes found were already `var(--tuscan, #e8c547)` fallbacks (correct as-is).

## 2026-07-08 — Session 4d: Categories + Support panels

### Categories (admin table)
- **Inline status toggle**: Active rows get a "hide" action, Hidden rows get a
  "make active" action — one-click forms posting to the existing
  `/categories/status/:id` route (no contract change). Proposed rows stay
  chip-only (they resolve through approvals).
- New **Listings count** column; review chips (New / Update Request) now link to
  Pending Approvals; empty state gains an "Add Category" action.
- Chips unified on `status-chip` variants; redundant thead utility classes removed.

### Support
- Toolbar aligned with Manage Users: compact row, "Apply", Clear button when
  filters active; decorative header icon removed.
- Empty state differentiates "no inquiries yet" from "no match for filters"
  (with Clear filters action). Expandable-ticket pattern unchanged
  (per `.interface-design/system.md`).

## 2026-07-08 — Session 4c: Analytics trends (approved data-contract change)

- `marketplaceReadRepository`: new read queries `getWeeklySignups(8)`,
  `getWeeklyNewListings(8)` (YEARWEEK buckets), `getModerationSummary(30)`
  (approved = moderated Active/Sold, rejected = Rejected).
- `adminUseCases.getStats` now returns `trends`; stats controller passes them through.
- `views/admin/stats.ejs`: three trend cards — signups bars (accent), new-listings
  bars (primary), moderation approved/rejected with approval rate. Bars are
  **CSS-only** (`.trend-bars` in `pages/admin.css`), no chart library.
  Exception noted: bar heights use inline `style="height: N%"` because they are
  data-driven values — the only permitted inline-style case.
- Test added: trends passthrough with stubbed repositories.

## 2026-07-08 — Session 4b: Manage Users toolbar + density pass

- Filter card compacted into a toolbar row (search grows, selects tighten,
  "Apply" + a Clear button that appears only when filters are active).
- Empty state now explains the filtered condition and offers "Clear filters".
- **Self-row guard UX**: your own row shows a "You" chip and the actions menu
  hides role/status/delete (server guards already blocked them; now the UI
  doesn't offer dead ends). `text-warning`/`text-success` dropdown colors
  removed — semantic color only on destructive items.
- Joined dates use monospace metadata style; redundant `thead bg-light` removed.
- No route, controller, or data contract changes.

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
