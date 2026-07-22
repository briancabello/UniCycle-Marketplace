# UX Rebuild Changelog

Running log of the portal/admin UX rebuild. Newest first.
Companion docs: `docs/UX-REBUILD-PLAN.md`, `docs/ADMIN-FINALIZATION-PLAN.md`, `DESIGN_DRIFT_LOG.md`.

## 2026-07-21 — Student listing form and validation rebuild

- Normalized Free presentation across seller cards and approval review. Asking
  price zero displays as Free, while an omitted optional retail comparison says
  Not provided rather than `$0` or Free.
- Rebuilt Upload/Manage Photos as the third Student listing workspace: one
  five-slot current-photo rail, explicit Primary thumbnail, compact solid-border
  drop target, selected-file previews, quiet checklist, and one action footer.
- Corrected photo removal to use the existing DELETE route, added primary-photo
  impact copy, mirrored server file type/size/capacity limits in selection, and
  made upload/submit labels and success feedback reflect the actual lifecycle.
- Added user-scoped, same-browser recovery for meaningful unfinished List an
  Item forms with an explicit Continue/Discard return state. Recovery survives
  navigation and browser restarts, remains through validation/network errors,
  and clears only after successful persistence reaches photo upload.
- Added one quiet Dashboard reminder for local unfinished forms and persisted
  Draft listings. Removed the duplicate Dashboard Drafts tab; My Listings is the
  canonical register with Continue and confirmation-backed Delete actions.
- Rebuilt List an Item as a deliberate Category, Item details, and Pricing and
  preview flow without category auto-advance; preserved the existing draft and
  photo-upload route sequence.
- Rebuilt Edit Listing as a direct settings surface with Listing information,
  Pricing, and Photos sections, an inline active-listing review explanation,
  standard delete confirmation, and normalized no-change Save behavior.
- Added one shared Student listing-form CSS contract with token spacing, 0.5px
  semantic borders, small radius, responsive actions, no shadows, and no reuse
  of Administrator form classes.
- Made Free an explicit submitted choice, retail price optional, and paid asking
  price positive. Centralized title, description, condition, meetup, category,
  and price validation in the listing domain and preserved invalid form values.
- Added focused use-case and command-mapper coverage for paid/Free prices,
  inactive categories, and unchanged edits.

## 2026-07-18 — Manage Users cleanup

- Removed the repeated Manage Users heading/count block and moved Add User into
  the Administrator portal header; the result count remains an assistive live
  status for AJAX updates.
- Kept the existing server-backed live search, Role/Status filtering, sorting,
  pagination, row navigation, permissions, and full-navigation fallback.
- Reused the canonical compact filter menu/option hierarchy, tokenized toolbar
  spacing, neutral reset treatment, sentence-case action commands, and 44px
  register action target.
- Presented Staff Role values in readable title case while preserving their
  existing backend enum values.
- Added one impact-specific confirmation modal for quick role and account-status
  changes while preserving the existing POST endpoints and delete modal.
- Rebuilt Create/Edit User as one centered profile-settings surface with Profile
  Information, Access & Permissions, Address, and Security sections, a bordered
  action footer, and disabled no-change Edit submission. Administrators can scan
  or change any section without Next/Previous wizard friction.
- No Student template, route, or behavior changed.

## 2026-07-18 — Administrator Categories direct-management cleanup

- Removed the obsolete New/Edit review flags, legacy Approve/Reject actions,
  rejection modal, review endpoints, application workflow, and repository
  commands from Categories.
- Reduced the Administrator register to the complete Active/Inactive lifecycle
  with direct View, Edit, Activate/Deactivate, and Delete commands.
- Replaced the obsolete Proposed statistic with Inactive.
- Preserved public category browsing, Administrator authorization, and approved
  category content while simplifying the database schema.
- Completed the collection-page cleanup by removing the repeated Categories
  heading/subheading and moving Add Category into the portal header. Restored
  row-wide detail navigation while keeping the category link and action menu
  behavior explicit.
- Added a minimal background-free toolbar with live category search at left and
  Status plus Sort by controls at right. Search, All/Active/Inactive filtering,
  and Name A–Z/Most Listings/Newest sorting apply immediately to rendered rows
  without Search, Apply, or Reset buttons.
- Added impact-specific confirmation modals for Activate and Deactivate from the
  register, inactive detail state, and Edit Category status changes.
- Cleaned Add/Edit Category into one centered border-defined form surface,
  removed the repeated route headings and loose divider, aligned the responsive
  icon/field/status layout, and disabled Edit submission until a field changes.
- Moved the icon picker modal outside the category form, removed its shadow and
  inline sticky offsets, and aligned its live search, empty state, focus, border,
  radius, and motion behavior with the shared portal rules.
- Replaced Hidden with Inactive and Show/Hide with Activate/Deactivate across
  the UI, application rules, statistics, and database contract.
- Removed Sell Item from Administrator category empty states; inactive details
  now explain availability and offer Activate Category instead.
- Added idempotent migration 009: expand the enum temporarily, normalize
  Proposed and Hidden records to Inactive, reduce the enum to Active/Inactive,
  and remove the retired category pending-review columns. Existing approved
  category content is preserved.

## 2026-07-18 — Project-wide search and radius normalization

- Replaced the admin-named search dependency with the shared
  `uc-search-control uc-compact-search` component from the form layer.
- Migrated Student Support, Messages, Listing Approvals, Manage Users, Reports,
  Appeals, Moderation History, admin Support, and category icon filtering to the
  same 44px height, padding, line-height, icon, border, focus, and radius rules.
- Normalized every rectangular CSS and inline-template radius to
  `--UC-RADIUS-SM`; retained only square resets and genuine circle/slider roles.
- Added `npm run check:ui-consistency` to prevent bespoke portal searches,
  MD/LG rectangular radii, inherited radii, and raw numeric radius drift.

## 2026-07-18 — Messages and Support workspace header alignment

- Matched Messages Thread Tools to Student Support's Case List header with the
  same 12px vertical and 16px horizontal tokenized inset, removing the
  Messages-only 80px minimum-height inflation.
- Set Conversation Header to the same compact 12px vertical and 16px horizontal
  inset at every width; removed the incorrect 24px desktop top-padding override.
- Added shared workspace-header spacing tokens and recorded the cross-panel rule
  in the design system and assistant instructions so future rebuilds reuse the
  reference measurements instead of approximating them.
- Applied the existing `uc-compact-search` normalization to Messages so its
  text and placeholder no longer sit bottom-heavy inside the field.
- Normalized the Conversation thumbnail and text stack to the same 44px content
  track as Thread Tools, producing aligned 68px header bands on both panes.

## 2026-07-18 — Admin Dashboard cleanup

- Removed the repeated Admin Dashboard title and subtitle so the portal
  breadcrumb remains the visible page locator.
- Restored the documented marketplace-health KPI set: Total Users, Active
  Listings, Items Sold, and Total Listings. Removed the mislabeled Reports card
  that was backed by Support counts and routed to Support.
- Consolidated the Moderation Queue heading, listing rows, and 30-day outcomes
  into one border-defined operational panel with the shared text-only View all
  section link.
- Replaced the queue row's inline height with scoped CSS, aligned New/Edit chips
  to the copy track, and used pending imagery for edit requests when available.

## 2026-07-18 — Student listing-card action correction

- Prevented the paired Edit and Mark as Sold controls from wrapping in compact
  My Listings and Dashboard cards. The scoped action treatment retains the
  standard button typography and 44px target while tightening only its inline
  padding and icon gap.

## 2026-07-18 — Listing Approvals cleanup

- Unified Student Support and Listing Approvals on one compact search-and-filter
  component, including clear search, filter trigger, active indicator, elevated
  dropdown surface, option spacing, and medium/selected-semibold hierarchy.
- Gave Listing Approvals the Student Support remaining-viewport height contract
  and internally scrolling panes. The decision bar follows review content at one
  fixed spacing step so Seller/Member and edit context keep a predictable distance
  to Preview, Reject, and Approve; tablet and mobile retain automatic page height
  with a 42rem detail minimum.
- Removed the duplicate `Pending Approvals` heading; the portal breadcrumb now
  consistently identifies the route as Listing Approvals.
- Kept the established listing review split pane, removed the redundant Pending
  total, and moved All/New/Edits with their real queue counts into one compact
  filter disclosure instead of a separate tab rail or KPI-card row.
- Replaced the visible Review Queue heading with the Student Support workspace's
  search-and-filter pattern. Search covers listing titles, sellers, and categories;
  the filter keeps the shared `badge-pill` count treatment and active-filter dot.
- Aligned the search surface with Manage Users' continuous inset control and moved
  the filter onto the shared Bootstrap dropdown surface and selection behavior;
  approval counts retain their queue-specific trailing layout.
- Corrected the queue search's optical vertical centering and removed the filter
  menu's redundant heading, extra padding, active rail, and oversized option rows;
  the menu now uses the standard compact dropdown item rhythm.
- Corrected the filter hierarchy from semibold on every option to medium for
  unselected options and semibold only for the selected option.
- Normalized the control header and queue-row insets to the Student Support pane's
  spacing rhythm, with a clear-search action and a combined no-results state.
- Removed queue-row dividers in favor of the Case Workspace's restrained inter-row
  gap and existing hover/active surface shifts.
- Rebuilt Current Version and Requested Changes as unindented, stacked disclosures
  using the New-review media, price, icon-fact, and labelled Description anatomy;
  edit reviews omit redundant seller identity and use the global internal scrollbar.
- Removed the custom Approval Seller component and reused the listing-detail Seller
  Info composition with its shared `ux-card p-3` and default portal avatar.
- Restored proportional auto-height images in full edit comparisons and repaired
  the desktop pane shrink chain so queue and detail overflow scroll independently.
- Unified the Changes-only table and full Requested Changes panel on the same
  field-difference checks so only values that actually changed receive emphasis.
- Combined Queue and Detail inside one Support-style border-defined workspace
  with a single internal divider instead of two detached cards.
- Aligned the queue and detail pane tops, headings, and subheading top edges, and
  fixed every New/Edit chip to the far-right track in queue rows and detail headers.
- Added a default Changes only view for edit requests that compares just the
  changed fields in Previous and Updated columns; its labelled switch reveals
  the existing full side-by-side listing comparison.
- Disabled edit-review submissions when no actual field difference exists and
  added the matching application-use-case guard against direct no-op requests.
- Prevented unchanged Student listing edits before they can enter the approval
  queue: Save Changes now follows the normalized form-difference state, with an
  inline explanation and matching `NO_LISTING_CHANGES` server enforcement.
- Consolidated the queue into one border-defined panel, moved the inline
  row-height rule into page CSS, and retained the image-forward new-submission
  review workflow.
- Removed stale `?tab=listings` redirects and notification destinations left by
  the retired category-proposals tab.
- Removed unused category-proposal and seller-email CSS from the approvals
  stylesheet and replaced the thumbnail-selection shadow with a border/outline
  treatment.

## 2026-07-15 — Session 12 (Fable): Trust & Support visual re-skin (correcting Session 11)

Session 11 wrongly assessed the case workspace as visually premium from markup
alone; rendered screenshots showed an undesigned skin. This pass re-skins it to
the system without touching the (sound) structure:

- **KPI strip**: auto-fit grid (no dead space beside 3-tile queues), soft
  radius, hairline borders, hover surface, tuscan inset rule on active,
  larger display metrics.
- **Case list**: 3px tuscan left rule + surface on the active row, hover
  surface, mono-soft references, 2-line subject clamp, nowrap meta (no more
  mid-date wraps). Overdue marker converted from a red-outlined box to a
  soft-danger chip (system vocabulary).
- **Detail pane**: gray slabs → hairline cards. Stat strip (AGE/DEADLINE/
  STATUS/PRIORITY) is one card with internal dividers. Conversation follows
  the messaging pattern: requester = neutral card, staff = tuscan rail +
  6% tuscan tint (10% in dark). Timeline = quiet mono log on a tuscan rail.
  Panels/sections get card treatment.
- **Rainbow buttons removed** (queue.ejs): btn-outline-primary/info/warning/
  success/secondary/danger workflow actions → btn-uc-subtle with Mark Resolved
  as the single btn-uc-main; "Clear filters" btn-link → btn-uc-subtle.
- **Leaked Bootstrap blues**: related-case links and any case-page btn-link now
  use accent tokens.
- Implemented as a cascade-final override layer at the end of
  public/css/pages/cases.css (structure rules untouched).

## 2026-07-15 — Session 11 (Fable): Trust & Support de-duplication + anonymous-contact fix

### Assessment (requested): keep the case workspace, keep the sidebar group
- `views/admin/cases/queue.ejs` already implements the premium split-pane ops
  pattern (clickable KPI strip, server-driven selection, role-gated queues) —
  a ground-up rebuild was rejected as churn. The work was de-duplication.
- Sidebar Trust & Support group verdict: **keep** — correct IA (permission-gated
  queues + badge counts + reference page last). "Support Requests" → "Support"
  (fixes the two-line wrap).

### Redundancy removed
- In-page queue tabs (`case-tabs`) deleted from `queue.ejs` — they duplicated
  the sidebar's Trust & Support navigation (one navigation owner).
- Dead legacy inquiry-era pages deleted: `views/admin/messages/support.ejs`
  (414 lines) and `views/student/support.ejs` — both unrouted since caseRoutes
  took over `/admin/support` and `/dashboard/support`. Their unrouted
  messageController handlers (report/reply/support/updateInquiry) removed.

### Bug fixed: anonymous /contact wrote into a black hole
- `POST /contact` still wrote legacy `inquiries`, whose only reader was an
  unrouted handler — anonymous submissions were invisible to staff.
- New `caseUseCases.submitPublicContact`: creates an anonymous case
  (`created_by NULL`, one-way per the existing ANONYMOUS_CASE_ONE_WAY guard),
  stores the contact email on `support_case_details`
  (`preferred_response_method='email'`), adds the initial message
  (`sender_id NULL`), audit event, and admin notifications. `postContact`
  repointed; legacy `inquiries` writes fully cease (read-only per roadmap).
- `GET /contact` now redirects logged-in students to `/support/contact`
  (the tracked case flow).

### Staged cleanup (flagged, not done)
- `messagingUseCases` legacy inquiry functions (submitInquiry,
  listSupportInquiries, addSupportReply, getMySupportRequests,
  submitListingReport) are now unreachable from any route. Removing them plus
  their tests is a safe follow-up once the anonymous-contact flow is verified
  in E2E.

## 2026-07-10 — Session 10c (Fable): Listing reports + two-way support (both approved)

**Migration `005_add_support_conversations.sql` — run `npm run db:migrate`.**

### Part A — Listing-linked reports
- `inquiries.listing_id` (FK, SET NULL on listing delete) + new inquiry type
  "Listing Report"; `schema.sql` kept in sync.
- "Report this listing" link (buyers only) under the safety note on listing
  detail opens a modal → `POST /listings/:listingId/report`. Use case guards:
  message required/≤2000, listing exists, not your own listing. Admins are
  notified ("Listing reported: …").
- Support tickets with a listing show a REPORTED LISTING panel: thumbnail,
  title link (slug URL), listing status, owner ("got reported"), reporter.

### Part B — Support conversations
- New `inquiry_replies` table (sender, is_admin, body ≤2000, CASCADE).
- **Admin side:** CONVERSATION panel on each ticket — reply history
  (ADMIN/REQUESTER + timestamps) and a reply form labeled "visible to
  requester" (internal notes remain separate). Email-only inquiries show
  "in-app replies unavailable" (guarded server-side: NO_LINKED_ACCOUNT).
- **Student side:** new `/dashboard/support` "My Support Requests" page
  (sidebar link added): each request shows status, original message, reported
  listing context, conversation, and a reply box. **Replying to a Resolved
  request reopens it to In Progress** (labeled in the UI, enforced in the use
  case).
- **Notifications:** new types `support_reply` (→ requester, links to
  `/dashboard/support#inquiry-N`) and `support_follow_up` (→ admins, links to
  `/admin/support#inquiry-N`); `support_updated` now also routes to the student
  page instead of `/contact`. Notifications type column is VARCHAR — no
  migration needed for types.
- 4 new use-case tests (78 total): report creation + notification, own-listing
  and empty-message guards, reply ownership + resolved-reopen, anonymous-reply
  block. One existing href assertion updated for the new student route.

## 2026-07-10 — Session 10b (Fable): Sold trend, sidebar/header alignment, Support UX v2

- **Items Sold tile**: now shows "+N This Week" (positive variant) or "None This
  Week" via `countSoldSince(7)` — approximated on `updated_at` of Sold rows
  (no `sold_at` column exists; noted in-code as a future migration candidate).
- **Sidebar/header alignment**: sidebar top padding removed; `.sidebar-brand` is
  now exactly `--UC-HEADER-HEIGHT` tall with a continuing bottom hairline, so
  the UniCycle wordmark vertically centers against the WORKSPACE breadcrumb and
  the top band reads as one continuous bar. Bottom padding trimmed to 1.25rem.
- **Support UX v2**:
  - Status dropdown + "Update" replaced with **explicit workflow actions**:
    Unresolved → Save Note / Start Progress / Resolve; In Progress → Save Note /
    Mark Unresolved / Resolve; Resolved → Save Note / Reopen. Same POST contract
    (buttons carry `status`); "Start Progress" is the missing signal for
    in-progress work.
  - Long messages clamp at 14rem with internal scroll (`.support-message-text`).
  - Search toolbar proportions matched to Manage Users (col-md-4 + col-md-2).
- **Brief written (later approved and implemented in Session 10c)**
  (`docs/SUPPORT-CONVERSATIONS-BRIEF.md`):
  Part A listing-linked reports (inquiries.listing_id + report type + report
  action on listing detail); Part B two-way support conversations
  (inquiry_replies table, student "My Support Requests" page, admin reply panel
  distinct from internal notes). Both were schema changes; the canonical future
  direction now lives in `docs/TRUST-SUPPORT-ROADMAP.md`.

## 2026-07-10 — Session 10 (Fable): Reports tile, brand details, Support rebuild

### Dashboard Reports tile
- "Open Reports" → "Reports"; now shows a trend line: "+N This Week" (new
  inquiries in the last 7 days, via `messagingRepository.countInquiriesSince`,
  threaded through `attachUser` as `res.locals.newSupportThisWeek`) or a quiet
  "None This Week". Attention variant still keyed to the unresolved count.

### Brand details
- Footer wordmark dot enlarged to match the nav brand (1.25em, weight 800,
  `landing-footer.css`).
- Sidebar brand: SVG logo removed — wordmark "UniCycle." only (the tuscan dot
  comes from the existing `navbar-brand span:last-child::after` rule). New
  `.sidebar-brand` block aligns the wordmark's left edge with nav link/label
  text (0.9rem inset) and matches the segmented-tab vertical rhythm
  (0.2rem frame padding, 2.75rem min-height).

### Support page rebuild (contracts unchanged)
- Status select replaced with **segmented status tabs** (All / Unresolved /
  In Progress / Resolved) with live count badges — same `.nav-tabs` language as
  Listing Approvals; tabs preserve the active search. Counts come from new
  `messagingRepository.countInquiriesByStatus()` returned by
  `listSupportInquiries` as `statusCounts`.
- Triage focus: only the first Unresolved ticket auto-opens (previously every
  non-resolved ticket opened at once); filtered views open their first row.
- Ticket summary line: status chip + subject + requester (linked account name
  when known, else email); right meta gets an inquiry-type chip + date.
- Request panel now states the sender identity explicitly ("From email •
  Linked account / No linked account"). Header subline surfaces the unresolved
  count. Search-only toolbar keeps Apply + Clear.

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
