# UniCycle Design Drift Log

Date: 2026-07-07

This log records recurring visual inconsistencies and the permanent rules added to prevent them from returning.

## Manage Users breadcrumb, controls, and form drift

Date: 2026-07-18
Component/page: Administrator Manage Users register and Create/Edit User.

Observed inconsistency:
Manage Users repeated the portal breadcrumb with a visible route heading, count,
and Add User action. Its filters predated the shared compact dropdown option
hierarchy, register action triggers were smaller than the documented touch
target, quick access mutations submitted immediately, and Create/Edit used a
malformed loose header/card wrapper with no no-change protection.

Root cause:
The page remained the historical source of several newer shared patterns, but it
had not been migrated to the breadcrumb-led collection and consolidated form
contracts established by later Administrator cleanup work.

Correction:
Moved Add User to the portal header, retained only a visually hidden `h1` and
live result count, reused the canonical search and compact filter contracts,
normalized the action target to 44px, and added one impact-specific confirmation
for quick role/status changes. Consolidated Create/Edit into one centered User
Details surface and disabled Edit submission until a value changes.

Permanent rule:
Manage Users is the searchable six-column Administrator register reference. It
uses breadcrumb-led route context, a background-free live control rail, shared
compact filter menus, 44px actions, confirmed access mutations, and one
border-defined Create/Edit form surface. Student surfaces remain out of scope.

Files affected:
`views/admin/users.ejs`, `views/admin/user-form.ejs`,
`views/partials/portal-header.ejs`, `public/css/pages/admin.css`, `DESIGN.md`,
`.interface-design/system.md`, `docs/ADMIN-TABLE-PATTERN.md`,
`docs/SEARCH-AND-FILTERS-PATTERN.md`, and `docs/CHANGELOG-UX.md`.

## Portal search and rectangular-radius drift

Date: 2026-07-18

Observed:
Student Support, Listing Approvals, and Messages used the compact Support search, while Manage Users, Reports, Appeals, Moderation History, the admin Support queue, and the category icon picker used partial or bespoke search shells. Rectangular surfaces also mixed `--UC-RADIUS-SM`, `--UC-RADIUS-MD`, inherited values, and raw numeric radii.

Root cause:
The canonical search border lived under the admin-specific `admin-user-search-control` selector while its height and inner-padding fix lived separately under `uc-compact-search`. The radius scale still permitted page authors to choose among multiple rectangular tokens.

Correction:
Moved the operational search shell into `public/css/components/forms.css` as `uc-search-control`, paired it with `uc-compact-search`, and migrated every authenticated operational search. Normalized every rectangular CSS and inline-template radius to `--UC-RADIUS-SM`; preserved only intentional square resets and genuine circular or slider geometry.

Permanent rule:
Authenticated portal searches use `uc-search-control uc-compact-search` and may only receive outer layout sizing from page CSS. Every rectangular interface element uses `--UC-RADIUS-SM`. Run `npm run check:ui-consistency` after changing searches, cards, panels, menus, badges, or radii; the check rejects bespoke portal searches and unsupported radius values.

Files affected:
`public/css/components/forms.css`, portal search templates, project CSS radius declarations, `scripts/checkUiConsistency.js`, `package.json`, `AGENTS.md`, `DESIGN.md`, `.interface-design/system.md`.

## Split-workspace header padding drift

Date: 2026-07-18

Observed:
Student Messages gave Thread Tools and Conversation Header a page-specific `1rem` inset, while Thread Tools also forced a `5rem` minimum height. The corresponding Student Support list and detail headers used a more compact, intentionally asymmetric workspace rhythm.

Root cause:
The two workspaces copied similar padding values into page styles instead of sharing a named layout contract, so matching panels could drift while still appearing superficially similar.

Correction:
Added shared workspace-header padding tokens, removed the Messages-only minimum-height inflation, and made Messages and Student Support consume the same tokens at the same responsive breakpoints. Messages now also uses the existing `uc-compact-search` normalization so Bootstrap input padding cannot recreate the bottom-heavy search text alignment. Its Conversation thumbnail was normalized from 48px to the shared 44px control height so equal padding produces equal header bands rather than a four-pixel divider mismatch.

Permanent rule:
Split-workspace list tool headers and the Messages Conversation Header use `--UC-WORKSPACE-HEADER-PADDING-BLOCK` and `--UC-WORKSPACE-HEADER-PADDING-INLINE` without a desktop override. Compact search fields reuse `uc-compact-search` for height, block padding, line-height, and optical centering. Parallel header bands must normalize their tallest child to the same semantic content height; Messages uses `--UC-CONTROL-HEIGHT` on both sides, producing a 68px band with the shared insets. Student Support Case Details alone changes its tablet/desktop top inset to `--UC-WORKSPACE-DETAIL-HEADER-PADDING-BLOCK-START` for the documented three-rail alignment. New panels reuse these contracts rather than copying numeric padding.

Files affected:
`public/css/tokens.css`, `public/css/pages/messaging.css`, `public/css/pages/cases.css`, `DESIGN.md`, `.interface-design/system.md`, `AGENTS.md`.

## Hidden override layer

Observed:
`ux-rebuild.css` was loaded separately after `style.css`, making the real design system depend on a second stylesheet outside the documented component import chain.

Root cause:
The V2 refresh needed a compatibility layer while older Bootstrap-heavy templates were still being cleaned up.

Correction:
The compatibility layer remains for now, but token-like values are moved into `tokens.css`, and `style.css` becomes the single stylesheet entry point.

Permanent rule:
`public/css/tokens.css` is the source of truth. Compatibility CSS may consume tokens but must not define a competing token system.

Files affected:
`public/css/tokens.css`, `public/css/style.css`, `public/css/ux-rebuild.css`, `views/layouts/main.ejs`.

## Portal inline visual values

Observed:
Metric icons, user avatars, thumbnails, and price text used repeated inline dimensions or colors in EJS templates.

Root cause:
The portal screens grew from Bootstrap utility composition before shared visual primitives existed.

Correction:
Reusable classes were added for metric icons, portal avatars, listing media, and price text.

Permanent rule:
Repeated dimensions, color assignments, and object-fit image rules belong in shared CSS, not inline template styles.

Files affected:
`public/css/utilities.css`, `views/partials/sidebar.ejs`, `views/partials/portal-header.ejs`, `views/student/dashboard.ejs`, `views/admin/dashboard.ejs`.

## Bootstrap pill drift

Observed:
Buttons and links used `rounded-pill` in workflow screens even though the product direction favors medium-radius controls.

Root cause:
Bootstrap utility defaults were used as quick styling decisions.

Correction:
Global button rules continue to normalize `rounded-pill` buttons to the standard small radius, except for documented badges, status chips, and public CTA exceptions.

Permanent rule:
Pill shapes are permitted only for badges, tags, compact icon controls, and named public CTA moments. Default buttons use `--UC-RADIUS-SM`.

Files affected:
`public/css/components/buttons.css`, `DESIGN.md`.

## Two-generation template split (portal consistency pass)

Date: 2026-07-08

Observed:
Roughly half the portal views predated the design system: 4 competing page-header patterns, mixed h1/h2 route titles, raw Bootstrap button/badge variants (`btn-success`, `btn-warning`, `btn-outline-secondary`, `badge bg-*`), `rounded-pill` on buttons, decorative heading icons, and inline styles (worst: `admin/approvals.ejs`).

Root cause:
Views written before `DESIGN.md`, `tokens.css`, and the `uc-page-header`/`btn-uc-*`/`status-chip` vocabulary existed were never migrated.

Correction:
All portal views migrated to `uc-page-header` with `h2` titles, `btn-uc-main`/`btn-uc-subtle`/`btn-danger` buttons, `status-chip` statuses, and shared utility classes replacing inline styles. The duplicated admin reject modal became a shared partial (`views/partials/reject-modal.ejs`) with a required reason field. New documented classes: `.diff-panel(--current|--pending)`, `.diff-changed`, `.listing-thumb--review`, `.listing-thumb--grid`, `.review-thumb-empty`, `.text-clamp-2`, `.text-preline`, `.listing-gallery-*`, `.thumb-remove-btn`, `.portal-user-avatar--xl`.

Permanent rule:
Portal page titles use `uc-page-header` + `<h2 class="fw-bold mb-0">`. Approve actions use `btn-uc-main`; destructive actions use `btn-danger` with confirmation. No raw Bootstrap color-button variants, `badge bg-*`, or `rounded-pill` buttons in portal views. Rejection always requires a reason via the shared partial.

Files affected:
`views/admin/*`, `views/student/dashboard.ejs`, `views/profile/*`, `views/listings/*`, `views/categories/*`, `views/partials/reject-modal.ejs`, `public/css/utilities.css`, `public/css/components/cards.css`, controllers (flash copy only), `views/layouts/main.ejs` (Vue scoped to create page).

## Raw palette alphas scattered across page CSS

Date: 2026-07-08

Observed:
97 raw `rgba(...)` values across page/component/layout CSS were alpha variants of the four palette colors (Graphite, Tuscan Sun, Glaucous, Ash Grey), making color usage impossible to audit against the palette.

Root cause:
No documented way to express "palette color at N% opacity," so authors hardcoded rgba values.

Correction:
All 97 converted mechanically to `color-mix(in srgb, var(--UC-<PALETTE>) N%, transparent)` — computationally identical values (the palette tokens are constant across themes). Raw palette rgba now exists only in `tokens.css`.

Permanent rule:
Semi-transparent palette colors use `color-mix` with the constant palette tokens. Raw palette `rgba(...)` is permitted only in `tokens.css`.

Files affected:
`public/css/pages/*.css`, `public/css/components/*.css`, `public/css/layout/nav.css`, `public/css/ux-rebuild.css`, `public/css/base.css`, `DESIGN.md`.

## Dark-mode rules living in the override layer

Date: 2026-07-08

Observed:
`ux-rebuild.css` carried 8 `[data-bs-theme="dark"]` blocks. Several restated values the token system already flips (`--UC-ACTION-BG`, `--UC-CONTROL-BORDER`, `--UC-TEXT-PRIMARY`); others hardcoded dark values (`#23252d`, inverted nav-active colors) with no token.

Root cause:
Dark styling was patched per component in the compatibility layer instead of extending `tokens.css`.

Correction:
Redundant dark blocks deleted; component rules now consume flipping tokens. New tokens added: `--UC-BAND-BG`, `--UC-NAV-ACTIVE-BG`, `--UC-NAV-ACTIVE-TEXT`. `.text-warning` maps to `--UC-TEXT-PRIMARY`. One intentional dark block remains (public footer/auth link contrast).

Permanent rule:
Theme differences are expressed as token values in `tokens.css`. Component CSS must not contain `[data-bs-theme="dark"]` selectors unless the difference is genuinely structural, and any exception is documented here.

Files affected:
`public/css/tokens.css`, `public/css/ux-rebuild.css`, `DESIGN.md`.

## Decorative dashboard metric pattern

Observed:
Student and admin dashboards use repeated icon-number-label metric cards.

Root cause:
This is a common generated dashboard pattern and was not yet tied to a stronger task model.

Correction:
The metric treatment is standardized first to reduce drift. A later page-level refactor can make metrics more task-led without changing data contracts.

Permanent rule:
Metric cards must communicate status or next action. Icons are allowed only when they clarify the metric category.

Files affected:
`views/student/dashboard.ejs`, `views/admin/dashboard.ejs`, `public/css/utilities.css`.

## Pill shapes vs. rectangles — one shape language (2026-07-10)

Date: 2026-07-10
Component/page: App-wide (chips, badges, tags, CTAs, overlay pills) + Listing Approvals.

Observed inconsistency:
Chips, badges, category tags, and several public CTAs were full pills (999px),
while buttons, cards, inputs, and containers were softly rounded rectangles
(8/12px). The two shape families read as unrelated.

Root cause:
`--UC-RADIUS-PILL` was historically allowed for badges/chips/tags/CTAs (old
DESIGN.md §9), so those elements diverged from the rectangle-based chrome.

Correction:
All chips, badges, status pills, tags, overlay pills (photo-count, "% off"),
and the pill-shaped CTAs (hero primary, Join Campus, hero text-link) moved to
`--UC-RADIUS-SM` (8px). Pills are now RESTRICTED to the theme toggle and
genuinely circular primitives (count bubbles, avatars, status dots, circular
icon buttons).

Rule updated:
DESIGN.md §9 rewritten — pill radius restricted; 8px is the chip/badge/tag/CTA
radius.

Files affected:
`components/badges.css`, `components/cards.css`, `layout/nav.css`,
`utilities.css`, `pages/admin.css`, `pages/landing.css`, `pages/responsive.css`,
`pages/marketplace.css`, `DESIGN.md`.

## Hairline borders + border-first elevation (2026-07-10)

Date: 2026-07-10
Component/page: Shared cards & buttons + Listing Approvals surface.

Observed inconsistency:
1px borders felt heavy against the refined rounded-rectangle language; the user
found the "consistency hard to tell." A stray blue focus ring appeared on the
alert dismiss button, and a light shadow had briefly been added to the
Approve/Reject buttons.

Root cause:
Default 1px border weight everywhere; Bootstrap's default `.btn-close:focus`
box-shadow (blue) was never overridden; shadow was mis-applied to filled buttons.

Correction:
Border weight standardised to 0.5px (hairline) on cards, `btn-uc-subtle/outline`,
and all admin/approvals containers. Filled buttons (Approve/Reject) stay
borderless — their colour is the affordance. Removed the button shadow; the only
sanctioned shadow is the raised active segmented-tab pill. Killed the blue
focus ring on `.alert .btn-close`.

Rule updated:
DESIGN.md §9 — borders 0.5px hairline; one documented shadow exception.

Files affected:
`components/cards.css`, `components/buttons.css`, `components/badges.css`,
`pages/admin.css`, `DESIGN.md`.

## Admin approvals image crop & background (2026-07-10)

Date: 2026-07-10
Component/page: Admin Listing Approvals review gallery.

Observed inconsistency:
Main review gallery images were cropped or zoomed (due to object-fit: cover), and showed grey letterbox/pillarbox background bars on the sides when the image aspect ratio differed from the container's fixed 4:3 ratio.

Root cause:
Forcing `aspect-ratio: 4 / 3` on the container with `object-fit: cover` or `contain` without letting the container scale its height dynamically.

Correction:
Removed fixed aspect-ratio from `.approval-gallery-main` and enabled flex centering. Refactored the image element to use `width: 100%`, `height: auto`, and a safety `max-height: 500px`. Standardized similar items fallback error handlers across student/saved/messages templates.

Rule updated:
DESIGN.md §17 — Admin review images scale proportionally to fill width without letterbox backgrounds.

Files affected:
`public/css/pages/admin.css`, `public/css/utilities.css`, `views/listings/details.ejs`, `views/listings/index.ejs`, `views/listings/saved.ejs`, `views/profile/public.ejs`, `views/student/messages/index.ejs`, `DESIGN.md`.

## Typography role leakage across public and portal surfaces (2026-07-10)

Date: 2026-07-10
Component/page: Public shell, student/profile workspace, admin workspace, and portal footer.

Observed inconsistency:
The main body and page titles generally used the intended DM Sans / Space Grotesk pairing, but the portal footer rendered in Bootstrap's system stack, Bootstrap's monospace utility did not use the UniCycle mono token, operational `h3` component headings inherited Space Grotesk, and some display text requested unsupported 800–850 weights.

Root cause:
Bootstrap font aliases were not mapped to UniCycle tokens; `.font-monospace` carried Bootstrap `!important`; global `h1–h3` styling treated HTML heading level as the visual role; typography documentation allowed either family for section and component headings.

Correction:
Mapped Bootstrap body/sans/mono variables to the UniCycle tokens, made `.font-monospace` resolve to `--UC-FONT-MONO`, changed the default role split to `h1/h2` display and `h3–h6` body, fixed the portal footer, removed 750/850 declarations, and capped explicit Space Grotesk usage at 700.

Rule updated:
`DESIGN.md` §7 and `BrandGuidelines.md` §4 now assign one family to each role and document supported weights. `.interface-design/system.md` carries the compact implementation rule.

Files affected:
`public/css/tokens.css`, `public/css/base.css`, `public/css/layout/nav.css`, `public/css/pages/student-pages.css`, `public/css/pages/notifications.css`, `public/css/ux-rebuild.css`, `DESIGN.md`, `BrandGuidelines.md`, `DESIGN_AUDIT.md`, `.interface-design/system.md`, `docs/CHANGELOG-UX.md`, and `docs/HANDOFF.md`.

## Status accents and focus suppression (2026-07-11)

Date: 2026-07-11
Component/page: Shared flash alerts, portal notification bell, student message
threads, public theme toggle, and shared pagination.

Observed inconsistency:
Success/error alerts and the selected message thread used thick coloured side
stripes, the theme-toggle thumb used bounce easing, and shared alert/bell rules
removed the keyboard outline while trying to suppress Bootstrap's blue focus
effect. Pagination controls also rendered below the documented 44px target.

Root cause:
Local polish rules solved each component visually without rechecking the shared
anti-pattern, motion, focus, and target-size contracts.

Correction:
Alerts now use a quiet semantic full-perimeter border plus their existing icon;
the selected message uses a semantic surface and standard border; the toggle
uses the shared fast ease-out motion; alert and bell controls retain the shared
focus ring; pagination links have a 44px minimum box.

Rule updated:
Semantic status may use a full border, surface, icon, and text, but not a thick
one-sided accent. Replacing a framework focus effect must always preserve the
project focus ring. Compact navigation controls still meet the 44px target.

Files affected:
`public/css/components/badges.css`, `public/css/pages/messaging.css`,
`public/css/pages/landing-footer.css`, `public/css/layout/nav.css`, and
`public/css/components/tables.css`, and `public/css/pages/marketplace.css`.

## Detached admin filters and duplicated navigation (2026-07-11)

Date: 2026-07-11
Component/page: Admin Manage Users.

Observed inconsistency:
Manage Users placed five form groups in a separate filter card, required an
Apply button for every filter/sort change, repeated portal navigation with a
generic Back button, used seven narrow table columns, and labelled the row menu
with a wide Actions button.

Root cause:
The page grew from a Bootstrap grid form and table before the My Listings
toolbar and high-volume admin-table decision rules were documented together.

Correction:
Search, link-based Role/Status filters, and My Listings-style sort now form one
background-free control rail; Role, Status, and Sort use the same borderless
dropdown treatment. The table and pagination form the user-register surface
below it. Related access data is grouped while Contact and Joined remain
separate in a six-column model. The Back button is removed,
the primary Add User action stays in the header, and row commands use a 44px
accessible vertical-dot menu with fixed Popper positioning.

Rule updated:
High-volume admin collections use a background-free control rail above one data
register surface. Search submits explicitly; filters and sort share one visual
language and apply through state-preserving links; persistent sidebar navigation
replaces generic Back buttons; four or more row actions use a named vertical-dot
menu.

Files affected:
`views/admin/users.ejs`, `public/css/pages/admin.css`, `DESIGN.md`, and
`docs/ADMIN-TABLE-PATTERN.md`.

## Admin register inconsistency — Categories and Listings metric (2026-07-11)

Drift:
Manage Users displayed an `Active / Total` fraction plus a second-line label,
while Categories used one listing count and exposed three inline row actions.
The two admin registers therefore had different density, action rhythm, and
numeric typography despite serving the same operational shell.

Root cause:
Categories predated the high-volume register decisions, and the Users metric
attempted to expose available repository data without proving that both values
supported an admin decision.

Correction:
Both registers now render one monospace, tabular Listings count. Categories
uses the same compact row spacing, semantic page-title hierarchy, dedicated
Created column, 44px vertical-dot action trigger, worded menu items, destructive
confirmation, and fixed Popper positioning as Manage Users. Its existing
five-column information model remains intact. No search, filter, or sort rail
was added because the category list use case does not accept query state.

Rule updated:
Shared admin styling does not imply invented functionality. Reuse the register
surface, typography, density, numeric treatment, date column, and action-menu
behavior; add collection controls only when the route contract supports them.

Files affected:
`views/admin/users.ejs`, `views/categories/index.ejs`,
`views/partials/admin-register-menu-script.ejs`,
`public/css/pages/admin.css`, `public/css/components/tables.css`, `DESIGN.md`,
and `docs/ADMIN-TABLE-PATTERN.md`.

## Unified workspace form actions and visibility controls (2026-07-11)

Date: 2026-07-11
Component/page: Category Edit/Create, Listings Edit, Profile Edit, Admin User Form.

Observed inconsistency:
Circular avatar triggers inside category forms conflicted with the square category card style. Form visibility settings used basic segmented buttons with colored background borders, and duplicate Cancel buttons existed in both the header and footer of multiple edit screens.

Root cause:
Quick Bootstrap utilities were composed without standardizing where Abort actions belong, and visibility options lacked descriptive contexts.

Correction:
- Standardized form actions (Option B): Removed the Cancel button from page headers on all workspace edit/create forms. The Cancel button now resides next to the submit button in the footer card, grouping final form decisions together.
- Simplified Category Icon trigger: Style changed to a square-rounded `.category-icon-picker-btn` with a `0.5px` border thickness matching the design system standard.
- Simplified Visibility Selector: Removed the colored shield icon, simplified the text to a plain "Visibility" label, removed the dashed container background, and styled options as clean horizontal flex tiles (`.status-radio-tile`) with a `0.5px` border thickness and plain surface highlights on selection.

Rule updated:
Workspace forms place Cancel buttons in the footer next to the submit button (Option B), leaving headers clean. Form picker buttons and descriptive status selectors use `0.5px` borders, plain backgrounds, and horizontal layouts to prevent vertical layout growth.

Files affected:
`views/categories/edit.ejs`, `views/categories/create.ejs`, `views/categories/_form.ejs`, `views/listings/edit.ejs`, `views/profile/edit.ejs`, `views/admin/user-form.ejs`, and `public/css/components/forms.css`.

## Unified empty states and call-to-action alignment (2026-07-11)

Date: 2026-07-11
Component/page: All empty state displays (Browse Categories, Category Details, My Listings, Saved Items, Dashboard, Approvals, Notifications, Profile Public, Messages, Support Inbox).

Observed inconsistency:
Empty state layout styling, spacing, borders, icon treatments, and button composition differed across views. Some views had card background fills while others used straight borders, and some buttons lacked descriptive icons or text labels.

Root cause:
Empty state views were built on ad-hoc Bootstrap utility classes instead of using a unified global design pattern for empty states.

Correction:
- Established unified premium empty state styling rules `.ux-card--empty` and `.admin-empty` inside `public/css/ux-rebuild.css`.
- Removed card background fills and borders; they now display a transparent background with a subtle `1px dashed var(--UC-BORDER)` border.
- Standardized content structure: `Icon` -> `Heading (h5/h3)` -> `Subtitle (p)` -> `Action Button`.
- Set empty icons inside a square-rounded sage-background container (`var(--UC-SURFACE)`) styled with a thin `0.5px` border.
- Guaranteed that every empty state has exactly one call-to-action button containing both a descriptive icon and text (e.g. `bi-plus-lg` for creation actions, `bi-x-circle` for filter clears, `bi-arrow-clockwise` for refresh).

Rule updated:
Empty states utilize transparent backgrounds, a dashed `1px` border thickness, and center-aligned, square-rounded, sage-tinted icon containers. Every empty state must display exactly one call-to-action button showing both an icon and text.

Files affected:
`public/css/ux-rebuild.css`, `views/listings/my-listings.ejs`, `views/student/dashboard.ejs`, `views/categories/details.ejs`, `views/categories/index.ejs`, `views/admin/messages/support.ejs`, `views/listings/saved.ejs`, `views/admin/dashboard.ejs`, `views/admin/approvals.ejs`, `views/notifications/index.ejs`, `views/profile/public.ejs`, and `views/student/messages/index.ejs`.

## Unified grey icon background and darkened foreground colors (2026-07-11)

Date: 2026-07-11
Component/page: All grey background icon wrappers (Empty states, fallbacks, notification rows, picker controls, thumbnails, neutral KPI stat-cards, and Category Proposals queues).

Observed inconsistency:
Fallback listing media, empty state containers, notification row indicators, category icon picker buttons, neutral KPI stat-cards, and Category Proposals queues used soft grey backgrounds (`var(--UC-SURFACE)`) but rendered their foreground icons with different muted colors (`var(--UC-TEXT-SOFT)`, `var(--UC-TEXT-MUTED)`, `var(--UC-PRIMARY-DARK)`, `var(--UC-ACCENT)`), resulting in inconsistent visibility and density.

Root cause:
Foreground icon colors were composed ad-hoc across page-specific CSS files rather than inheriting the main text color from the shared visual theme.

Correction:
Unified all fallback media, empty state icons, picker buttons, notification row wrapper icons, Category Proposals queue `.icon-box` containers, and neutral KPI stat-card icons to use `color: var(--UC-TEXT-MAIN) !important` (or variable equivalents) and remove borders (`border: none !important`), establishing identical visual density matching the `.uc-cat-icon` style.

Rule updated:
Visual icon elements that render over a grey background (`var(--UC-SURFACE)`) use a dark foreground color (`var(--UC-TEXT-MAIN)`) rather than muted or colored styling and have no borders, ensuring unified high-contrast legibility.

Files affected:
`public/css/ux-rebuild.css` and `public/css/pages/admin.css`.

## Unified button typography and sizing consistency (2026-07-11)

Date: 2026-07-11
Component/page: All standard and small buttons (`.btn` and `.btn-sm`).

Observed inconsistency:
Buttons rendered with inconsistent font sizing, font weights, and layout paddings across components. The `.btn-sm` class, despite having its height normalized to `2.75rem`, retained smaller Bootstrap font sizes (`0.875rem`) and tighter paddings, leading to a stretched appearance with disproportionately small text and icons compared to standard buttons.

Root cause:
Buttons inherited differing font weights and font sizes from parent elements or Bootstrap defaults due to a lack of explicit font-size and weight declarations in components styles.

Correction:
Defined explicit typography, weight, and padding rules for `.btn` and `.btn-sm` in `public/css/components/buttons.css` using `font-size: var(--UC-TYPE-BUTTON) !important` and `font-weight: var(--UC-FONT-WEIGHT-BOLD) !important`, guaranteeing that all buttons share matching text sizes, font weights (700), and proportional icon scaling.

Rule updated:
All action buttons, including those styled with `.btn-sm`, utilize a unified font size (`var(--UC-TYPE-BUTTON)` / `0.95rem`), font weight (`700`), and height (`2.75rem`) to maintain perfect typographic consistency.

Files affected:
`public/css/components/buttons.css`.

## Unified empty state icon dimensions and color override protection (2026-07-11)

Date: 2026-07-11
Component/page: All general empty state card components (My Listings, Categories, Saved, Dashboard, Approvals, Notifications) and Student Messages panel layouts.

Observed inconsistency:
Empty state icons were styled too small (`2.25rem`), making them feel lost inside large blank card spaces. In addition, Student Messages empty states were affected by general empty state styles (such as dashed borders and margin resets), which disrupted the messaging workspace's side-by-side layout.

Root cause:
General empty state card properties were coupled with page-specific split-pane components.

Correction:
- Increased general empty state card icon container dimensions to `3.25rem` width/height and `1.45rem` font-size for optimal visual prominence.
- Translocated the primary `.message-empty` thread empty state panel (containing the "No Message Threads Yet" title and the "Find Listings" CTA button) from the narrow left sidebar to the wide right conversation panel when `threads.length === 0`, ensuring a cleaner, less cramped visual layout.
- Added a `.thread-search` input group at the top of the sidebar panel, enabling instant client-side query filtering of conversations by peer names, listing titles, or message previews. Added a simple `.sidebar-empty-fallback` message when the inbox has zero threads.
- Consolidated search and sorting into one compact top toolbar. Search now reuses the gray form-control surface with a `0.5px` semantic outer border and a fixed icon segment separated by a matching vertical divider, while Recent and Unread use adjacent icon-over-label controls with quiet gray active states instead of a separate pinned footer.
- Restricted the `.message-empty i` and `.conversation-empty i` selectors in `public/css/pages/messaging.css` to use direct child combinators (`> i`). This prevents illustration icon styles from leaking into nested button icons, ensuring standard button icon sizes are preserved.
- Kept explicit color and font-size inheritance rules (`color: inherit !important` and `font-size: inherit !important`) for all standard `.empty-icon` inner icon elements to prevent muted overrides.

Rule updated:
General empty state cards use a prominent `3.25rem` square-rounded, sage-tinted icon container with a darkened, inherited foreground color and no border. Student Messages empty states translocate their detailed CTA panels to the wide right conversation pane when the inbox is empty, display a clean disabled search bar and simple "Inbox is empty" label on the left sidebar, and use a real-time JS query search to filter threads dynamically when conversations exist. Search, Recent, and Unread share one compact control rail with the standard gray form surface, `0.5px` semantic borders, and icon-over-label sort controls.

Files affected:
`public/css/ux-rebuild.css`, `public/css/pages/messaging.css`, and `views/student/messages/index.ejs`.

## 404 Page Browse Listings Button Icon Exception (2026-07-11)

Date: 2026-07-11
Component/page: `views/404.ejs` error view.

Observed inconsistency:
The "Browse Listings" button on the 404 page was text-only and lacked the standard marketplace shop icon (`bi-shop`), disrupting the visual balance of the page's dual action buttons.

Correction:
Added the `bi-shop` icon with standard spacing (`me-2`) inside the `Browse Listings` secondary action button on the 404 page.

Rule updated:
The 404 error page is a design exception where the secondary "Browse Listings" action button must include the themed shop icon to maintain visual equilibrium alongside the primary "Go Home" button.

Files affected:
`views/404.ejs`.

## Admin Panel Moderation Queue Thumbnail Resizing (2026-07-11)

Date: 2026-07-11
Component/page: Admin dashboard and queue templates (`views/admin/dashboard.ejs` and `views/admin/approvals.ejs`).

Observed inconsistency:
The moderation queue listing thumbnail was taller than the metadata block. Having the listing date ("Listed Jul 10") inside the compact sidebar queue row created a cluttered 3-line layout that disrupted visual alignment with the 2-line Category Proposals layout.

Correction:
Removed the creation/listing date line from the sidebar queue row and relocated it to the main review details pane header (in `views/admin/approvals.ejs`). Resized both Moderation Queue list items and Category Proposals to a simplified 2-line layout with a height of exactly `3rem` (matching the `3rem` square thumbnail and icon box).

Rule updated:
Moderation queue list items and Category proposals use a consistent 2-line metadata layout with a height of exactly `3rem`, paired with `3rem` square thumbnails/icon boxes for optimal design balance.

Files affected:
`public/css/utilities.css`, `views/admin/dashboard.ejs`, and `views/admin/approvals.ejs`.

## Public Profile Category Icon & Listing Detail Campus Email Removals (2026-07-11)

Date: 2026-07-11
Component/page: Public user profile page (`views/profile/public.ejs`) and Listing details page (`views/listings/details.ejs`).

Observed inconsistency:
* The user's active listings listed on the public profile detail stack contained a small category icon that added unnecessary visual weight.
* The listing details preview page displayed a "Campus email" verified indicator, which was redundant/unnecessary for student-facing listing previews.

Correction:
* Removed the category icon Lucide call from listing rows on the public profile page.
* Removed the "Campus email" dot and text block indicator from the listing details seller info block.

Rule updated:
* Public seller profiles present user listings in a clean, text-only description stack without category icons.
* The student-facing listing details page presents simple member registration metadata without moderation verification markers like "Campus email".
* User active listings on the public profile stack use `3rem` square thumbnail blocks (aligned with moderation queue row thumbnails).

Files affected:
`views/profile/public.ejs`, `views/listings/details.ejs`, and `public/css/pages/student-pages.css`.

## Student Messages per-user inbox removal (2026-07-11)

Date: 2026-07-11
Component/page: Student Messages thread list.

Observed inconsistency:
Students had no way to clear a conversation from their own inbox without implying that the shared buyer/seller message history should be deleted for both participants.

Correction:
Added a quiet vertical-dot action to each thread row with a “Remove from inbox” command confirmed through the shared UniCycle Bootstrap modal pattern. The centered modal uses a static backdrop, standard alert header and dividers, Cancel-first action order, and destructive-styled Remove button. The action stores visibility per student, marks that student’s existing messages read, leaves the other participant’s conversation intact, and automatically restores the thread for the recipient when a new message arrives.

Rule updated:
Thread cleanup is per-user and reversible. Student-facing message controls must never imply ownership over or deletion of the other participant’s history, and destructive confirmations must use the project modal system rather than native browser dialogs.

Files affected:
`database/schema.sql`, `database/migrate.js`, `src/infrastructure/database/mysql/repositories/messagingRepository.js`, `src/application/messaging/messagingUseCases.js`, `src/interfaces/web/controllers/messageController.js`, `src/interfaces/web/routes/messageRoutes.js`, `views/student/messages/index.ejs`, and `public/css/pages/messaging.css`.

## Student Messages composer context and live limit (2026-07-11)

Date: 2026-07-11
Component/page: Student Messages conversation composer.

Observed inconsistency:
The empty conversation composer was labelled “Reply” before any conversation existed, and the static `MAX 1500` note sat away from the textarea without communicating remaining capacity while typing.

Correction:
The composer now uses “Message” with the editable prefilled starter “Hi, is this item still available?” before the first message, then “Reply” with an empty value and “Write your reply.” placeholder afterward. The initial remaining count is rendered server-side with the starter already included, then a red monospace counter continues decreasing to `0 LEFT` on input; textarea padding reserves space for it.

Rule updated:
Composer labels and starter content must reflect conversation state. Prefilled text counts against the limit immediately, and character limits use an in-control live remaining count when immediate writing feedback is useful.

Files affected:
`views/student/messages/index.ejs`, `public/css/pages/messaging.css`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Header notification action-menu overflow (2026-07-11)

Date: 2026-07-11
Component/page: Portal notification dropdown.

Observed inconsistency:
Opening a notification’s three-dot action menu positioned the panel below its trigger inside the scrollable notification body. The panel increased the scroll area, produced a heavy scrollbar, and collided visually with the footer.

Correction:
Positioned the action panel beside the trigger within the notification row’s vertical footprint, reserved enough row height while it is open, prevented horizontal overflow, and removed the unsupported dropdown shadow.

Rule updated:
Nested notification actions must overlay within the panel without changing its scroll geometry. Header dropdowns use elevated surfaces and semantic borders, not decorative shadows.

Files affected:
`public/css/layout/nav.css`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Notification destination read state (2026-07-11)

Date: 2026-07-11
Component/page: Portal notification dropdown.

Observed inconsistency:
Selecting an unread notification opened the correct destination but bypassed the existing mark-read action, so the notification remained visually active and continued contributing to the unread count.

Correction:
Unread notification rows now submit through the existing user-scoped mark-read endpoint and pass the notification destination as the safe redirect target. Already-read rows remain direct links.

Rule updated:
The primary unread-notification interaction must persist the read state before navigation; it must not depend on a client-side request racing against a page redirect.

Files affected:
`views/partials/portal-header.ejs`, `public/css/layout/nav.css`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Notification header density (2026-07-11)

Date: 2026-07-11
Component/page: Portal notification dropdown header.

Observed inconsistency:
The Notifications title row used generous vertical container padding, making the compact dropdown header feel visually detached from its notification list.

Correction:
The header now uses a single standard control-height row with no additional vertical padding. The read-all action fills that row to preserve its accessible touch target.

Rule updated:
Compact portal dropdown headers use the standard control height as their vertical rhythm instead of combining a text line with extra top and bottom padding.

Files affected:
`public/css/layout/nav.css`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Notification icon read-state hierarchy (2026-07-11)

Date: 2026-07-11
Component/page: Portal notification dropdown rows.

Observed inconsistency:
Unread rows combined a separate yellow dot with an already tinted icon tile, duplicating the same state signal and adding uneven left indentation.

Correction:
Removed the standalone dot and moved the complete state treatment onto the icon tile. Unread icons use a soft primary-yellow tint blended into the neutral surface with the calibrated primary-dark accent foreground; read icons use the neutral grey surface with theme-aware main text.

Rule updated:
Notification read state uses one icon-tile indicator only. Use a quiet tint for unread state and reserve the solid primary fill for primary actions. Do not combine the icon state with an additional dot or badge unless it communicates different information.

Files affected:
`public/css/layout/nav.css`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Full Notifications activity-inbox alignment (2026-07-16)

Date: 2026-07-16
Component/page: Full Notifications route.

Observed inconsistency:
The route repeated the page title already present in the portal breadcrumb,
styled unread state across the complete row, exposed Mark Read and Delete as
permanent buttons, and sent unread destination clicks directly to their target
without first persisting the read state. Its page treatment therefore diverged
from the notification bell's established hierarchy and interaction contract.

Correction:
Rebuilt the route as one border-defined Recent Activity surface on the global
portal ceiling. The compact panel header now carries total and unread counts and
shows Mark All Read only while needed. Rows use the shared neutral/unread icon
tile distinction, group actor context with the semantic relative timestamp, and
move secondary actions into an accessible vertical-ellipsis menu. Unread primary
actions post to the existing user-scoped mark-read endpoint before redirecting;
read items remain direct links. Desktop menus stay beside their trigger, while
mobile rows reserve internal menu space instead of covering the next update.
Page-local actions preserve the active pagination page, and the empty route uses
the shared dashed state with one Return to Dashboard action. Full-page and bell
dropdown rows now keep visually neutral interaction surfaces and highlight only
the trailing vertical-ellipsis control with `--UC-PRIMARY-DARK`, without a row
fill or line. Their full-page and bell-row action disclosures now share one
exclusive interaction controller so opening one closes every other row menu;
outside click and Escape also dismiss the active disclosure, with keyboard focus
returned to its trigger after Escape. Both disclosures also reuse the same
intrinsic content-fit icon-and-label action panel, including equal insets, a
compact 4px icon-to-label gap, typography, focus feedback, and the danger-token
Delete treatment. Each panel now resolves its width from its own longest rendered
action before stretching the action rows, so Delete-only menus no longer retain
the wider two-action footprint. Only contextual placement differs. Bell-row panels now
measure the visible internal notification body whenever they open, scroll, or
resize, staying downward when they fit and flipping upward before the lower edge
can be clipped.

Rule updated:
The notification bell and full activity inbox share one read-state, destination,
menu, typography, and surface contract. The route breadcrumb is the visible page
locator, and notification counts do not become separate KPI cards.

Files affected:
`views/notifications/index.ejs`, `public/css/pages/notifications.css`,
`views/layouts/main.ejs`, `public/js/notification-menus.js`,
`.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Shared pagination component alignment (2026-07-16)

Date: 2026-07-16
Component/page: Shared pagination partial across Marketplace, Notifications, and admin registers.

Observed inconsistency:
The shared partial inherited Bootstrap's joined pagination treatment, while the
Marketplace overrode it with a separate page-specific skin. Current and disabled
states stayed link-shaped, long page ranges lost first/last context, and the full
desktop control could pressure narrow mobile viewports.

Correction:
Rebuilt the shared partial as one unframed operational pager with separated 44px
soft rectangles, arrow-and-label direction controls, monospaced tabular page
numbers, first/last context with quiet ellipses, and an elevated semantic-border
current-page state. Current and disabled states now use non-link spans. Mobile
keeps the 44px targets while hiding direction labels, then removes distant page
numbers and ellipses below 480px rather than overflowing. The Marketplace-only
pagination skin was removed so every consumer follows the shared component.

Rule updated:
Shared route pagination uses `uc-pagination`; page styles may position its
container but must not replace its visual, interaction, or responsive states.

Files affected:
`views/partials/pagination.ejs`, `public/css/components/tables.css`,
`public/css/pages/marketplace.css`, `.interface-design/system.md`, `DESIGN.md`,
and `DESIGN_DRIFT_LOG.md`.

## Student dashboard secondary link treatment (2026-07-11)

Date: 2026-07-11
Component/page: Student Dashboard recent-listings header.

Observed inconsistency:
The secondary “View all” navigation was presented as an outlined button even though it supports exploration rather than a primary workflow action.

Correction:
Reused the established `board-link` treatment from the landing-page “List an item” link, including its directional arrow and understated Tuscan underline interaction.

Rule updated:
Section-level navigation such as “View all” uses the regular directional text-link pattern rather than competing with primary or secondary buttons.

Files affected:
`views/student/dashboard.ejs` and `DESIGN_DRIFT_LOG.md`.

## Student Messages unified conversation header (2026-07-11)

Date: 2026-07-11
Component/page: Student Messages conversation header.

Observed inconsistency:
Listing identity and conversation metadata were split across two equally weighted full-width rows, each with its own divider. This made one conversation header read like unrelated table rows and added unnecessary visual fragmentation.

Correction:
Merged listing identity and supporting context into one header block. Removed the system-like `LISTING / ACTIVE` label; routine listing states remain hidden, while Sold appears only after the linked listing is completed. One divider separates the complete header from the message stream, and View opens the listing in a secure, clearly labelled new tab so the Messages workspace stays open.

Rule updated:
Conversation identity and metadata form one hierarchy and share one boundary. Avoid routine system-style status strings when existing content already communicates the context; Sold is the only listing-status chip shown because it materially changes the transaction. New-tab actions must communicate their behavior accessibly and include `rel="noopener"`.

Files affected:
`views/student/messages/index.ejs`, `public/css/pages/messaging.css`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Marketplace Listing Cards Unified Refactor (2026-07-12)

Date: 2026-07-12
Component/page: Marketplace index (`views/listings/index.ejs`) and Similar Items in details view (`views/listings/details.ejs`).

Observed inconsistency:
* The marketplace listings page and details page similar items section rendered cards using the legacy `.market-listing-card` paper-style cards.
* The category listing page (`views/categories/details.ejs`) used a unified, modern `.ux-card` layout.

Correction:
* Refactored listing cards on the Marketplace Listings page and Similar Items section to use the identical, modern `.ux-card` layout.
* Repositioned the bookmark save/favorite button form (`.market-save-form`) to the top-left of the card to prevent overlap with the top-right status chip.
* Standardized metadata display including status badge, category name badge, view count, price reduction badge, item condition, and owner firstName.

Rule updated:
* All card-based listing grids across the marketplace (listings directory, category listings, and similar items section) use the unified `.ux-card` layout rather than legacy paper-card templates.
* Top-right card space is reserved for status badges (e.g. `Active`, `Sold`), and interactive bookmark/save buttons are absolute positioned at the top-left to avoid overlaps.

Files affected:
`views/listings/index.ejs`, `views/listings/details.ejs`, `public/css/pages/marketplace.css`, and `DESIGN_DRIFT_LOG.md`.

## Icon and SVG system enforcement (2026-07-12)

Date: 2026-07-12
Component/page: Project-wide icon markup, category illustration data, theme toggle, message status, and listing placeholder assets.

Observed inconsistency:
The intended Bootstrap/Lucide/custom-SVG split existed in the brand guidance but was not mechanically enforced. Decorative Bootstrap Icon markup applied `aria-hidden` inconsistently, message sent/seen state relied on icon titles, the theme SVG was duplicated across two partials, and the listing placeholder contained SVG markup under a `.jpg` filename.

Correction:
Preserved every established icon-library role and verified current names against the installed packages. Standardized Bootstrap Icon accessibility, added text equivalents for message status, extracted the theme artwork into one shared partial, corrected the placeholder extension, documented the approved custom SVG register, and added `npm run check:icons`.

Rule updated:
Bootstrap Icons own operational controls, Lucide through `lucideIcon()` owns established category/public-board illustration, and custom SVG is limited to registered UniCycle brand/theme assets. Decorative icon markup is hidden from assistive technology; meaning belongs to visible labels, accessible control names, or visually hidden status text. Icon names and asset formats must pass the repository check.

Files affected:
`AGENTS.md`, `BrandGuidelines.md`, `DESIGN.md`, `docs/ICON-SYSTEM.md`, `package.json`, `scripts/checkIcons.js`, `views/**/*.ejs`, `public/img/placeholder.svg`, `src/interfaces/web/dtos/ListingDTO.js`, `src/infrastructure/database/mysql/repositories/messagingRepository.js`, and `DESIGN_DRIFT_LOG.md`.

## Profile security width and avatar workflow (2026-07-13)

Date: 2026-07-13
Component/page: Profile Settings, Security, shared user identity surfaces, and profile-photo storage.

Observed inconsistency:
The student Security screenshot rendered the shared password surface much wider than the admin reference, even though both roles use the same view. Profile identity surfaces also read the existing `users.avatar` value inconsistently: messaging attempted to render the missing default image while profile, sidebar, seller, moderation, and admin-user views continued to show unrelated person-icon markup. No upload or removal workflow existed.

Correction:
Applied the existing `40rem` narrow form shell to Security for both roles. Added a single-file, signature-validated avatar upload and removal workflow backed by the existing `users.avatar` column, randomized managed filenames, safe replacement cleanup, local preview, and one shared avatar partial used across all user identity surfaces. The default database path remains a sentinel and renders deterministic initials on an approved palette color without requesting a missing image; the Bootstrap person fallback is reserved for users without a valid name.

Rule updated:
Focused password forms use the same narrow width regardless of role. Profile photos are one optional user-owned image, accept JPG/PNG/WebP up to 2MB, and use the shared avatar renderer with circular `object-fit: cover` presentation. Without a usable photo, use up to two uppercase initials and a deterministic user-ID/name-derived UniCycle palette tone with accessible contrast; use the operational Bootstrap person icon only when no valid name exists. File storage and cleanup stay in infrastructure; persistence stays in the repository/use-case flow.

Files affected:
`.gitignore`, `DESIGN.md`, `DESIGN_DRIFT_LOG.md`, `public/css/pages/student-pages.css`, `public/css/utilities.css`, `src/shared/avatar.js`, `src/infrastructure/storage/{multerAvatarUpload,localAvatarStorage}.js`, `src/infrastructure/database/mysql/repositories/{userRepository,listingRepository,marketplaceReadRepository}.js`, `src/application/profile/profileUseCases.js`, `src/interfaces/web/{app/createExpressApp,controllers/profileController,routes/profileRoutes,dtos/UserDTO,session/currentUser}.js`, `src/composition/container.js`, `views/partials/user-avatar.ejs`, profile and identity views, `test/application/profileUseCases.test.js`, and `test/shared/avatar.test.js`.

## Student seller analytics and actual sale tracking (2026-07-13)

Date: 2026-07-13
Component/page: Mark as Sold workflow and Student Dashboard KPIs/activity.

Observed inconsistency:
Student KPI cards exposed totals without trustworthy time context, the dashboard named active asking value as potential earnings, Profile Settings called asking-price sums earned income, and the admin weekly sold count approximated sale time from `updated_at`. No actual sale price or durable view/save/inquiry/status event history existed, so a truthful seller graph was impossible.

Correction:
Added nullable actual `sale_price` and `sold_at` fields, transactional status/activity event recording, a required actual-price Mark as Sold modal, event-backed weekly deltas, a Sales Overview donut, and a dedicated period-selectable Seller Activity panel. The established Active Listings, In Review, Items Sold, and Saved Items KPI set remains on the Dashboard, while Potential Earnings and Recorded Sales form the separate value comparison. The most recent tracked transaction is integrated as Last Sale inside that panel. Profile Settings stays focused on account information. Active dashboard listings expose Mark as Sold directly. Unknown legacy sale prices and times remain null instead of being guessed.

Rule updated:
KPI cards may show one event-backed weekly delta and one concise destination/value line but never contain charts. Student seller KPI order is Active Listings, In Review, Items Sold, and Saved Items. Potential Earnings and Recorded Sales live in the separate Sales Overview donut and do not imply a target. Seller time series live in the dedicated activity panel, offer history-aware weekly periods, and never render dates before the first listing. Sale and activity dates come only from explicit sale/status/activity records; `updated_at` is not a sale timestamp. Seller KPIs do not appear in Profile Settings. Saved Items is the product term; the bookmark is its icon metaphor, not a competing feature name.

Files affected:
`database/schema.sql`, `database/{migrate,seedDemo}.js`, `database/migrations/006_add_seller_analytics.sql`, listing/favorite/messaging repositories and use cases, dashboard/profile/listing EJS views, shared Mark as Sold/stat-card partials, `public/css/{ux-rebuild.css,pages/admin.css,pages/student-pages.css}`, architecture/design documentation, and targeted application tests.

## Sold listing history and media-status contrast (2026-07-13)

Date: 2026-07-13
Component/page: Student Dashboard, My Listings, saved/category listing cards, and shared status chips.

Observed inconsistency:
Sold seller cards removed the retail comparison and discount, newly tracked sales added a second `sold` text label beside the existing Sold badge, and translucent Active overlays became difficult to read against listing photos in both light and dark themes.

Correction:
Introduced one shared seller-card price partial. Tracked sales now show the actual sale price, an `Asked $X` note only when that amount differs, the original retail comparison, and the resulting discount. Legacy sold records retain their asking/retail history without fabricating a sale price. Media status chips now use opaque, palette-token fills with stable foreground contrast.

Rule updated:
Listing status is stated once through the status chip. Sold state must not erase known price history. Status chips over media use `status-chip--media`; translucent status treatments stay on quiet non-image surfaces.

Files affected:
`views/partials/listing-card-price.ejs`, student/dashboard and listing-card EJS views, `public/css/components/badges.css`, `public/css/pages/student-pages.css`, `DESIGN.md`, `.interface-design/system.md`, and `DESIGN_DRIFT_LOG.md`.

## Dark-theme first paint and seller dashboard refinement (2026-07-13)

Date: 2026-07-13
Component/page: Shared layout theme initialization, Student Messages, and Student Dashboard analytics.

Observed inconsistency:
Every server-rendered page started with `data-bs-theme="light"`, while the stored dark preference was applied by a deferred footer script. Full navigations such as Mark as Sold redirects and message-thread selection could therefore expose a light frame. The Messages Sold chip sat inside secondary metadata, media status chips added an unnecessary border, and the seller dashboard had drifted from its established KPI meanings.

Correction:
Applied the validated saved theme synchronously in the document head before stylesheets load. Moved the conditional Sold chip beside the conversation listing title and removed borders from status chips over listing media. Restored the established Student KPI set and potential-earnings copy, replaced the standalone latest-sale strip with an integrated Last Sale row, added an accessible SVG Sales Overview donut, and made Seller Activity periods selectable and bounded by the first listing date.

Rule updated:
Saved theme state must be established before CSS paint on every server navigation. Message conversation headers show a borderless Sold chip beside the title only for sold listings. Student KPI labels retain their established product meanings; value comparison and time-series analysis stay in separate panels using real data and properly formatted dates.

Files affected:
`views/layouts/main.ejs`, `public/js/theme-toggle.js`, message/dashboard EJS views, dashboard use cases/tests, `public/css/{components/badges.css,pages/messaging.css,pages/student-pages.css}`, `scripts/checkIcons.js`, `docs/ICON-SYSTEM.md`, and design documentation.

## Student seller analytics hierarchy correction (2026-07-13)

Date: 2026-07-13
Component/page: Student Dashboard KPI cards, Sales Overview, Seller Activity, and transaction history.

Observed inconsistency:
The four KPI cards repeated secondary values already explained by the analytics panels. Sales Overview reversed the intended potential/finalized color meanings and embedded a Last Sale row beneath the macro comparison, creating an unbalanced divider and unclear ownership. Seller Activity rendered daily values as long segmented tracks whose labels and totals were visually detached from the data.

Correction:
Removed the Student KPI metadata line while retaining trustworthy event-backed weekly deltas. Mapped Potential Earnings to Tuscan Sun and Recorded Sales to Glaucous blue consistently across the donut and legend. Kept Sales Overview macro-only, moved up to three accurately timed sales into a dedicated Recent Transactions list, replaced its generic completion check with the listing's primary image using the shared Moderation Queue thumbnail and fallback treatment, and replaced the segmented daily treatment with compact proportional horizontal bars for the selected period.

Rule updated:
Student KPI cards contain label, value, icon, and at most one weekly delta. Sales Overview contains aggregate values only. Individual tracked sales belong to Recent Transactions and lead with their listing thumbnail rather than a generic status icon. Seller Activity compares selected-period totals with recognizable proportional horizontal bars and keeps labels, totals, and bars in one compact row.

Files affected:
`views/student/dashboard.ejs`, `public/css/pages/student-pages.css`, `src/application/dashboard/dashboardUseCases.js`, `src/infrastructure/database/mysql/repositories/marketplaceReadRepository.js`, `test/application/dashboardUseCases.test.js`, `.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Seller Activity proportional-bar calibration (2026-07-13)

Date: 2026-07-13
Component/page: Student Dashboard Seller Activity.

Observed inconsistency:
Although the rendered bars measured at the correct rounded ratios, multiple series colors and a 34rem track made equal totals appear visually inconsistent and detached the data from its labels.

Correction:
Standardized every analytical bar on Glaucous blue, preserved percentage precision to two decimal places, capped the shared track at 28rem, and moved each total inline with its label within 0.75rem of the bar.

Rule updated:
Seller Activity uses one selected-period maximum. Equal totals must render equal measured widths; every standard metric bar uses the same color, track width, and baseline. Bar percentages use `value / maximum × 100` with two-decimal precision.

Files affected:
`views/student/dashboard.ejs`, `public/css/pages/student-pages.css`, `.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Dashboard empty-state containment and soft-rectangle radius (2026-07-13)

Date: 2026-07-13
Component/page: Shared portal empty states and Student Dashboard listing tabs.

Observed inconsistency:
The dashboard's preserved listing-grid height stretched the Drafts empty-state card across all reserved dead space, causing its dashed border to outline a very large empty region. Shared empty states also used the rare 16px large-panel radius instead of the standard 12px soft-rectangle panel radius.

Correction:
Kept the grid's invisible minimum height for viewport stability but aligned the visible dashboard empty card to the start at its natural content height. Changed shared `.ux-card--empty` and `.admin-empty` surfaces to `--UC-RADIUS-MD`, including the earlier admin declaration, while preserving the established 1px dashed semantic border.

Rule updated:
Layout-stability reservations belong to the parent layout and must not become visible empty-state borders. Standard empty-state cards use the same 12px soft-rectangle radius as other portal panels; reserve 16px for rare large composed panels.

Files affected:
`public/css/pages/student-pages.css`, `public/css/pages/admin.css`, `public/css/ux-rebuild.css`, `.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Student Dashboard shell hierarchy and grid alignment (2026-07-13)

Date: 2026-07-13
Component/page: Student Dashboard header, sidebar navigation, and KPI grid.

Observed inconsistency:
The Sell Item action appeared in both the student sidebar and the dashboard page header, while the workspace breadcrumb, sidebar state, and a second large My Dashboard heading repeated the same route context. The KPI grid also used intrinsic `1fr` minimums that could let card content push its outer edge beyond the shrink-safe sections below it.

Correction:
Removed Sell Item from the student sidebar and moved the dashboard's one icon-and-label action into the portal header beside the global controls. Removed the duplicate dashboard title/subtitle block. Changed the Student Dashboard KPI tracks to `minmax(0, 1fr)` across the existing 4/2/1 responsive layout so every top-level section follows the same content boundary.

Rule updated:
The Student Dashboard uses its workspace breadcrumb as the primary page locator, keeps one visible Sell Item action in the portal header, and aligns KPI and content sections through shrink-safe shared-width grid tracks.

Files affected:
`views/partials/sidebar.ejs`, `views/partials/portal-header.ejs`, `views/student/dashboard.ejs`, `public/css/layout/nav.css`, `public/css/pages/student-pages.css`, `.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Portal sidebar density and Dashboard top alignment (2026-07-13)

Date: 2026-07-13
Component/page: Portal sidebar and Student Dashboard content shell.

Observed inconsistency:
The student sidebar link stack retained looser spacing than the dashboard's compact operational cards. After removing the duplicate visible page heading, the first KPI row also kept the general 2.5rem desktop page inset and sat lower than the active Dashboard navigation control. Dashboard section gaps then alternated between 1rem and 1.75rem, while Recent Listings used a wider card gutter.

Correction:
Reduced the sidebar link padding to `--UC-SPACE-2` and the row gap by 25% while preserving the standard 44px control height. Normalized the sidebar brand-to-navigation offset to `--UC-SPACE-4`. Removed the base `main` element padding from `.portal-main` so `.portal-main-inner` is the sole gutter owner. Added the route-scoped `.portal-main--student-dashboard` selector with a `--UC-SPACE-4` top inset and standard 2.5rem side/bottom gutters. Added `.student-dashboard-flow` as the single owner of a `--UC-SPACE-4` section gap, removed competing top-level margins, and changed Recent Listings to the matching Bootstrap `g-3` gutter. A dashboard flash alert now occupies the aligned first-surface position when present and uses the same `--UC-SPACE-4` gap before the KPI flow. Recent Transactions row padding and action spacing remain unchanged.

Rule updated:
Portal navigation uses compact token-derived spacing without sacrificing touch targets. Only the Student Dashboard receives the reduced desktop top inset needed for sidebar-to-content alignment; page-header routes retain the standard portal padding. The dashboard's first visible surface, including a flash alert when present, owns that aligned top position. Dashboard section spacing is owned by one flow container plus the equivalent alert-to-flow gap rather than accumulated margins.

Files affected:
`views/partials/sidebar.ejs`, `views/layouts/main.ejs`, `views/student/dashboard.ejs`, `public/css/utilities.css`, `public/css/ux-rebuild.css`, `public/css/pages/student-pages.css`, `.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Explicit sale details and stable dashboard filters (2026-07-13)

Date: 2026-07-13
Component/page: Mark as Sold modal, Recent Transactions, Messages report handoff, and Recent Listings / Drafts tabs.

Observed inconsistency:
Recent Transactions could not show a trustworthy buyer or payment method, contextual receipt language would have implied a payment system that UniCycle does not provide, and switching from a populated listing tab to a short or empty tab reduced the document height enough to move the viewport upward.

Correction:
Added nullable persisted buyer, payment status, payment method, and custom payment method fields to completed sales and their status history. The sale modal now requires actual price and payment metadata, offers only real message-thread participants as optional buyer candidates, and requires explicit seller selection. Recent Transactions now uses three responsive visual areas for sale identity/date, buyer/payment details, and total payout/actions. Message Buyer and Report an Issue appear only when the selected buyer has a linked thread; View Listing replaces fake receipt/invoice wording. Legacy sales retain explicit not-recorded fallbacks. The shared listing grid retains its initial rendered height while filtering so Drafts and Recent Listings do not move the user up the page.

Rule updated:
Never infer a completed-sale buyer, invent an order number, or imply that UniCycle generated a payment receipt. Payment metadata is required for new sales, buyer linkage is optional and explicit, and dashboard filter changes must preserve viewport stability.

Files affected:
`database/schema.sql`, `database/migrate.js`, `database/migrations/007_add_sale_completion_details.sql`, listing/dashboard application and repository files, shared Mark as Sold and Student Dashboard views, Messages report handoff, `public/css/pages/student-pages.css`, targeted tests, `.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Sales Overview reading-order polish (2026-07-13)

Date: 2026-07-13
Component/page: Student Dashboard Sales Overview.

Observed inconsistency:
The donut rendered Recorded Sales on the left and Potential Earnings on the right while the stacked metrics presented Potential first and Recorded second. The top metric also sat optically close to the panel subtitle.

Correction:
Reversed only the donut segment order so its left-to-right reading matches the metric stack's top-to-bottom order, without changing either semantic color. Added four pixels of optical separation above the metric content.

Rule updated:
Sales Overview keeps Potential Earnings yellow and Recorded Sales blue. Its chart and metric stack share one reading order: Potential first, Recorded second.

Files affected:
`views/student/dashboard.ejs`, `public/css/pages/student-pages.css`, `.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Student unread-messages KPI replacement (2026-07-13)

Date: 2026-07-13
Component/page: Student Dashboard KPI cards.

Observed inconsistency:
The In Review KPI duplicated listing-review information already represented by the Needs Attention workflow and did not surface the student's more immediate communication workload.

Correction:
Replaced the second KPI with Unread Messages. The card reuses the same middleware-provided unread count as the sidebar badge, links directly to Messages, uses the verified Bootstrap speech-bubble icon with the existing attention tile, and intentionally has no secondary text or weekly delta.

Rule updated:
The Student KPI order is Active Listings, Unread Messages, Items Sold, and Saved Items. Unread Messages must use the shared global count rather than a dashboard-specific query or hardcoded value. Its card ends after the primary value.

Files affected:
`views/student/dashboard.ejs`, `.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Seller Activity date-range control simplification (2026-07-13)

Date: 2026-07-13
Component/page: Student Dashboard Seller Activity period control.

Observed inconsistency:
The control displayed the abstract label Since First Listing while repeating the actual range beneath it, making a simple four-day history occupy two labels.

Correction:
Changed every period option to display its concrete uppercase date range and removed the duplicated range line. The range still begins no earlier than the seller's first listing and continues to drive the selected activity totals and accessible chart labels.

Rule updated:
Seller Activity period options show date ranges, including the year, rather than relative labels. The selected range appears once inside the control.

Files affected:
`views/student/dashboard.ejs`, `public/css/pages/student-pages.css`, `.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Student analytics two-column composition (2026-07-13)

Date: 2026-07-13
Component/page: Student Dashboard Sales Overview and Seller Activity.

Observed inconsistency:
Sales Overview and Seller Activity were separated into full-width rows even though they form one comparison workflow. The date select also retained fixed minimum widths that left unnecessary space around a short range.

Correction:
Placed Sales Overview on the left and Seller Activity on the right in one desktop grid, using a 45% / 55% proportional split on standard desktop widths and 44% / 56% at `xl` and above. This gives the label-and-bar activity visualization more horizontal room without over-compressing Sales Overview. Kept the single-column fallback at tablet widths. Moved Needs Attention below the analytics pair and reduced the date control to its intrinsic content width with tighter horizontal padding.

Rule updated:
The two seller analytics panels use a 45% / 55% standard desktop row, shift to 44% / 56% at `xl`, and stack responsively. Their date control should be only as wide as its formatted range permits.

Files affected:
`views/student/dashboard.ejs`, `public/css/pages/student-pages.css`, `.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Compact My Listings locator and primary action (2026-07-13)

Date: 2026-07-13
Component/page: Student My Listings page and portal header.

Observed inconsistency:
My Listings repeated the workspace breadcrumb with a large page title, a `Managing N listings` subtitle, and a local `Sell New Item` action. The listing total already appeared in the All status tab, while the Student Dashboard used the shorter Sell Item label in the portal header.

Correction:
Removed the repeated My Listings title/subtitle block and its local action. Extended the existing student portal-header Sell Item action to My Listings, preserved the status-tab counts as the single count source, and applied the compact `--UC-SPACE-4` top and section rhythm to the route. Dashboard and My Listings alerts continue to occupy the first aligned surface when present.

Rule updated:
Compact student workspace routes use the breadcrumb as their page locator and keep one consistent Sell Item action in the portal header. My Listings totals live only in its status-tab badges.

Files affected:
`views/layouts/main.ejs`, `views/partials/portal-header.ejs`, `views/listings/my-listings.ejs`, `public/css/ux-rebuild.css`, `public/css/pages/student-pages.css`, `.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Compact Saved Items locator, action, and grid boundary (2026-07-13)

Date: 2026-07-13
Component/page: Student Saved Items page, portal header, and compact student shell.

Observed inconsistency:
Saved Items repeated its breadcrumb with a large page title and saved-count subtitle, then placed Browse Marketplace inside that redundant header. Its Bootstrap row also offset the first and last card edges from the dashboard content boundary.

Correction:
Removed the repeated title/subtitle and moved the icon-and-label Browse Marketplace action into the portal header. Consolidated Dashboard, My Listings, and Saved Items on the shared `.portal-main--student-compact` shell with a `--UC-SPACE-4` top inset and alert gap. Replaced the populated Saved Items Bootstrap row with a 1rem-gap CSS grid so card edges align directly with the shared content boundary. The grid uses four equal columns at `xl`, three at `lg`, two at `md`, and one below `md`, matching My Listings density.

Rule updated:
Compact student routes use the breadcrumb as their locator, expose at most one contextual portal-header action, and align their first surface to the same top and horizontal workspace boundaries. Saved Items counts come from the rendered collection and do not require a repeated subtitle. Populated Saved Items grids show four cards per row at `xl` widths and reduce predictably at standard Bootstrap breakpoints.

Files affected:
`views/layouts/main.ejs`, `views/partials/portal-header.ejs`, `views/listings/saved.ejs`, `public/css/ux-rebuild.css`, `public/css/pages/student-pages.css`, `.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Compact Student Messages shell and browse terminology (2026-07-13)

Date: 2026-07-13
Component/page: Student Messages page, portal header, and zero-thread empty state.

Observed inconsistency:
Student Messages repeated its breadcrumb with a large title/subtitle and a local secondary Browse Listings action. The empty state used Find Listings for the same `/listings` destination, while Saved Items had established Browse Marketplace as the authenticated student-panel label.

Correction:
Removed the repeated Messages header block, added Messages to the compact student shell, and placed one primary Browse Marketplace action in the portal header. Renamed the zero-thread CTA to Browse Marketplace with the matching shop icon. Replaced the split pane's `46rem` maximum-height clamp with a viewport calculation that fills the desktop main-content height while preserving the existing automatic stacked height below `lg`.

Rule updated:
Authenticated student-panel actions linking to `/listings` use Browse Marketplace; public navigation may retain Browse Listings. Compact Messages uses the breadcrumb as its locator and the split-pane workspace as its first content surface. Its desktop workspace fills the available viewport height after the portal header and compact content gutters rather than stopping at a fixed maximum.

Files affected:
`views/layouts/main.ejs`, `views/partials/portal-header.ejs`, `views/student/messages/index.ejs`, `public/css/pages/messaging.css`, `.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Global portal content ceiling (2026-07-13)

Date: 2026-07-13
Component/page: Authenticated portal shell across student and admin routes.

Observed inconsistency:
The portal shell used a 2.5rem desktop top inset for general pages and a route-specific `--UC-SPACE-4` inset for selected student pages. That created two competing ceilings and encouraged content placement to appear tied to whichever sidebar item was active.

Correction:
Removed the route list and `.portal-main--student-compact` class from the shared layout. `.portal-main-inner` now owns one immutable `--UC-SPACE-6` (2rem) desktop top ceiling with 2.5rem side/bottom gutters across every authenticated route. The measured top gutter aligns the first page surface with the top of the Dashboard text label rather than the Dashboard control wrapper. Direct flash alerts use the same ceiling and one `--UC-SPACE-4` gap before page content. The Messages viewport calculation subtracts the 2rem top and 2.5rem bottom gutters so its expanded pane preserves the bottom boundary.

Rule updated:
Portal content aligns to the top of the Dashboard text label, never to a control wrapper or the active navigation item. Changing routes or active sidebar state must not change the main content's top coordinate.

Files affected:
`views/layouts/main.ejs`, `public/css/ux-rebuild.css`, `public/css/pages/messaging.css`, `.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Portal sidebar navigation density (2026-07-13)

Date: 2026-07-13

Component/page: Student and admin portal sidebars.

Observed inconsistency:
The uniform inter-link spacing left the navigation groups slightly too airy and allowed the link stack to drift farther down the sidebar than necessary.

Correction:
Removed the remaining row gap while preserving every link's 44px control height. This is the tightest safe navigation density without shrinking or overlapping interaction targets. Kept the existing larger margin above section labels such as `SELLING` so whitespace continues to separate navigation groups.

Rule updated:
Tighten spacing between peer links without reducing their touch targets; retain stronger whitespace before category labels to communicate hierarchy.

Files affected:
`public/css/ux-rebuild.css`, `.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Portal sidebar active-link treatment (2026-07-13)

Date: 2026-07-13

Component/page: Student and admin portal sidebars.

Observed inconsistency:
The heavy inverse active-link block visually competed with the main content ceiling and encouraged aligning page surfaces to the active control wrapper rather than the stable Dashboard text axis.

Correction:
Replaced the portal-only inverse block with an inset 3px palette-primary inline-start rail on a transparent row and bold, accessible theme text. The rail is rendered independently with a 1px tip radius so it does not inherit the rounded link silhouette. The full 44px row remains the interaction target. Public/header navigation retains its existing active treatment.

Rule updated:
Portal location state uses a straight, subtly tipped left rail plus highlighted theme text without an active-row fill. Active-link position never controls page layout alignment.

Files affected:
`public/css/ux-rebuild.css`, `.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## My Listings visible-tab ceiling alignment (2026-07-13)

Date: 2026-07-13

Component/page: Student My Listings status toolbar.

Observed inconsistency:
The My Listings page wrapper used the correct global portal content ceiling, but the shared tab frame's `0.2rem` top padding made the visible active tab appear slightly lower than the Dashboard's first card surface.

Correction:
Removed only the inherited top padding from `.nav-tabs.my-listings-status-tabs`. The global portal ceiling, horizontal padding, and shared tab treatment remain unchanged.

Rule updated:
When a component appears visually below the shared content ceiling because of internal framing, correct that component's internal inset instead of introducing a route-specific shell offset.

Files affected:
`public/css/pages/student-pages.css`, `.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Seller listing-card action copy normalization (2026-07-13)

Date: 2026-07-13
Component/page: Student Dashboard Recent Listings and My Listings cards.

Observed inconsistency:
Active listing cards used the concise Edit label while Sold and other non-active cards used Edit Listing for the same compact card action. The Student Dashboard section heading also used sentence-style Recent listings beside title-style portal headings.

Correction:
Capitalized Recent Listings and standardized every compact seller-card edit action to the pencil icon plus Edit. Full listing-detail and edit-page workflow titles retain Edit Listing where the expanded wording provides useful page context.

Rule updated:
Repeated compact seller-card actions use Edit consistently across listing statuses. Use Edit Listing for page-level workflow titles or standalone important actions, not as a status-dependent card-label variation.

Files affected:
`views/student/dashboard.ejs`, `views/listings/my-listings.ejs`, `.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Dashboard drafts filter and transaction-data boundary (2026-07-13)

Date: 2026-07-13
Component/page: Student Dashboard Recent Listings, Drafts, Needs Attention, and Recent Transactions.

Observed inconsistency:
Draft listings were mixed into Recent Listings and duplicated in Needs Attention, while a proposed Buyer or Order column had no trustworthy persisted sale relationship behind it.

Correction:
Added a compact Recent Listings / Drafts count filter that reuses the existing listing grid. Replaced its one-line zero-result placeholders with the shared `.ux-card--empty` structure and one contextual action while preserving the grid's stable height. Removed drafts from Needs Attention so only rejected listings remain there. Kept Recent Transactions limited to the recorded listing, sold date, and actual sale price instead of inferring a buyer from potentially multiple message threads.

Rule updated:
Dashboard drafts use the shared listing grid rather than a separate section, and dashboard listing-tab empty states reuse the global portal empty-state component. Recent Transactions may add Buyer or Order only after the Mark as Sold workflow persists an explicit relationship.

Files affected:
`views/student/dashboard.ejs`, `public/css/pages/student-pages.css`, `.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Compact Student Support locator and request action (2026-07-13)

Date: 2026-07-13
Component/page: Student Support page and portal header.

Observed inconsistency:
Student Support repeated the workspace breadcrumb with a large My Support Requests title, dynamic request-count subtitle, and local New Request button, leaving the ticket board lower than other compact student routes.

Correction:
Renamed the route locator to Support, removed the repeated visible title, subtitle, and local action block, retained a visually hidden page heading, and moved the single icon-and-label New Request action to the portal header. The ticket board or shared zero-request state now begins on the global portal content ceiling. Updated report follow-up copy to point users to Support.

Rule updated:
Compact Student Support uses its breadcrumb as the visible locator and exposes one New Request portal-header action. Ticket content or the shared empty state is the first page surface; empty Support may still retain its contextual Contact Admins action.

Files affected:
`views/student/support.ejs`, `views/partials/portal-header.ejs`, `src/interfaces/web/controllers/messageController.js`, `views/listings/details.ejs`, `.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Student Support request-and-conversation board (2026-07-13)

Date: 2026-07-13
Component/page: Student Support request history and expanded conversation.

Observed inconsistency:
The populated Support page presented requests as plain expandable cards with disconnected Request, Reported Listing, and Conversation blocks. Important identifiers, reply activity, and latest-update context were unavailable until expansion, while replies read like unstructured paragraphs rather than a conversation.

Correction:
Rebuilt the populated state as one bordered request-history surface with Open and Resolved summary counts. Each request row now exposes its subject, semantic status, preview, stable `SUP-####` reference, type, reply count, and latest activity date. Expanded requests use a chronological message layout for the original request and every reply, preserve related-listing context, show a calm waiting state, and keep the accessible icon-and-label reply composer attached to the conversation. The existing backend contract, request routes, status meanings, and zero-request empty state remain unchanged.

Rule updated:
Student support history uses recognizable ticket rows for scanning and message-style conversations for detail. Student messages use the soft Tuscan Sun message treatment, support replies use elevated neutral surfaces, status chips remain borderless, and all colors, spacing, radii, focus, and motion values come from the existing UniCycle tokens.

Files affected:
`views/student/support.ejs`, `public/css/pages/messaging.css`, `.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Student and Admin Support split-pane workspace redesign (2026-07-14)

Date: 2026-07-14
Component/page: Student Support and Admin Support views.

Observed inconsistency:
The support views on both student and admin sides relied on clunky details/summary accordion elements. This resulted in cramped message thread views, jarring layout shifts when toggling accordion rows, and an inconsistent layout compared to the high-quality split-pane design of the Inbox/Messaging workspace.

Correction:
Upgraded both the student support page (`views/student/support.ejs`) and the admin support page (`views/admin/messages/support.ejs`) to a clean, premium split-pane workspace layout. Built a ticket list on the left with search/status filters and a responsive conversation layout on the right with custom message streams and composers. Added client-side state routing using URL hashes for bookmarkable/redirectable active ticket views, session storage to persist active ticket selections across page refreshes, and responsive column toggles for a native mobile application experience.

Rule updated:
Student Support and Admin Support use a split-pane workspace layout. The left column lists support requests under search and status filtering tools, displaying ticket status, subject, reference, type, reply count, and latest activity date. The right column renders the active selected conversation thread, including related-listing context and the reply composer. Student messages utilize the soft Tuscan Sun treatment, while support replies use an elevated neutral surface. The active selection persists across page reloads using session storage, and on mobile, viewports switch dynamically between the list and active details using window location hashes. Keep status chips borderless and preserve the shared student Support empty state when no requests exist.

Files affected:
`public/css/pages/messaging.css`, `views/student/support.ejs`, `views/admin/messages/support.ejs`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Public Help and Safety campus desk index (2026-07-14)

Date: 2026-07-14
Component/page: Public Help Centre, article library/detail, and Safety Centre.

Observed inconsistency:
The product had a single Safety Tips page and a one-way Contact form, but no
public support index, searchable repo-authored guidance, or structured route
from marketplace problem to answer, safety guidance, and escalation.

Correction:
Added a public campus desk index across `/support`, the article library and
detail routes, and `/support/safety`. The pattern uses an editorial route title,
flat border-separated topic and article ledgers, mono index labels, a constrained
article reading column, visible emergency guidance, and token-based light/dark
surfaces. Search works without JavaScript and progressively adds accessible
multi-term suggestions. Signed-in users remain in the public shell, including
its footer and theme control. Existing `/safety` and `/safety-tips` URLs remain
compatibility aliases.

Rule updated:
Public Help and Safety discovery uses the campus desk index pattern, not a
generic card wall or accordion-only FAQ. Preserve one dominant search or
escalation action per section, border-first hierarchy, readable article width,
explicit emergency boundaries, keyboard-visible focus, and mobile stacking by
content priority. Keep content repo-authored until an editorial workflow is
approved.

Files affected:
`data/supportContent.js`, `src/application/home/homeUseCases.js`,
`src/interfaces/web/controllers/homeController.js`,
`src/interfaces/web/routes/homeRoutes.js`, `views/public/support/*`,
`views/layouts/main.ejs`, `views/partials/footer.ejs`,
`views/partials/landing-footer.ejs`, `public/css/pages/support-pages.css`,
`public/js/support-search.js`, `DESIGN.md`, `DESIGN_DRIFT_LOG.md`, and
`docs/TRUST-SUPPORT-ROADMAP.md`.

## Student tracked-case workspace composition (2026-07-14)

Date: 2026-07-14
Component/page: Student `/support/cases` workspace.

Observed inconsistency:
The canonical tracked-case page had inherited a two-pane implementation after
the legacy inquiry view was superseded. Case metadata, evidence, safety help,
status progression, and conversation history competed inside one scrolling
detail column, while type tabs, search, and status controls were split across
different surfaces. The result did not match the newer UC case model or the
requested case-workspace hierarchy.

Correction:
Recomposed the live student page as a coordinated case thread, collapsible Case
Summary, and active case. Combined case-type tabs with search, status, and sort;
added a truthful public-status timeline; kept Conversation and Evidence as the
only detail tabs; moved Last Activity into Case Summary; removed its duplicate
status badge and aligned the Case Details status with its case reference;
identified the Reported participant for report cases; reduced Safety Guidance
to one card linking to the dedicated Safety
Centre; aligned the case conversation with the Student Messages stream pattern,
without its marketplace-only Report message or sent/read controls, and grouped
messages by Today, Yesterday, weekday, and abbreviated full-date separators;
moved the conversation canvas from the grey inset surface to the card surface;
removed Case Summary header, metadata, and action dividers; applied Title Case to its labels
and actions; replaced ambiguous right chevrons with Reply/Review cues; replaced
the full yellow action fill with a square-ended 3px Tuscan Sun bottom rail and no
icon-color change; top-aligned
the action icon/title/cue columns; raised Case Summary subheadings and supporting
copy to the readable support-text size; aligned Safety Guidance, Review Complete,
Issue Still Ongoing?, and Block This User to the same 1.25rem icon track, 1rem
inline inset, and title-line center; compensated plain actions for the callouts'
0.5px border so both left and right content edges align exactly; reserved a matching right disclosure track
for action-row breathing room; standardized the Case List count and Case Summary
heading on a 48px optical row with the Case Reference and an 18px mono line box;
top-anchored the Case Details header so short and
wrapped subjects preserve that alignment; moved the collapsed-rail toggle before its vertical
label and reduced its top inset to 2px so its icon aligns with the case-count label;
removed the extra 12px collapsed-rail gap so the chevron and Summary label read as one control group while retaining the 44px target;
removed the desktop toggle's grey hover fill, limited hover emphasis to the chevron, and moved the vertical Summary label inside the toggle so the full collapsed group is clickable;
removed the first metadata row's 8px top padding so Case ID aligns with the first case card's top line without moving the shared pane headers;
removed the expanded Case Summary layout icon, kept the collapse/expand chevrons as the only spatial controls, and raised the collapsed Summary label to semibold while preserving desktop Collapse/Expand and drawer Open/Close wording;
kept the disclosure chevron for Issue Still Ongoing? but removed it from Block
This User because the latter opens a confirmation modal; remapped the safety link from Tuscan Sun to the Glaucous
information accent and made the download control neutral until hover/focus;
then moved Download Case Summary onto the canonical `btn btn-uc-subtle` role,
removed the safety-link arrow, centered the action chevrons, and moved their
Tuscan Sun hover/focus rail from the side to the bottom; removed the rail and
chevron transitions so the state appears immediately like the other simple
hover lines; removed the resting underline from View Safety Guidelines and kept
it only for hover/focus; reduced the link from semibold to regular body weight;
moved Priority out of the case thread and into the
labelled Case Summary metadata while preserving priority sorting through the
thread row's data attribute;
limited case-thread activity labels to relative time through six days, then an
abbreviated full date, and changed that metadata from widely tracked uppercase
to muted, regular-weight mono sentence case;
aligned Messages thread and Support case item typography around a shared DM Sans
content hierarchy while reserving mono for references and timestamps;
recomposed each student case item so the public status aligns with the UC
reference on the top line, the subject remains primary, and the Title Case type
aligns bottom-left with latest activity bottom-right;
normalized relative times, clock times, dates, and conversation day/date
separators across Messages and Student Support to the shared mono metadata
family with normal tracking and sentence case, while retaining a readable label
size for Case Summary dates;
added the existing appeal outcome to decided appeal summaries; replaced mutable
case update timestamps with filtered action events and the stored closed,
resolved, or withdrawn timestamp for public status milestones;
restored case status badges to the standard 8px soft rectangle instead of the
restricted pill radius;
removed the duplicate resolved/reopen wording;
moved blocking behind the shared
destructive-confirmation modal; attached reply evidence to the existing reply
form; and
kept current routes, field names, access rules, status meanings, blocking,
withdrawal, and reply-driven reopening intact. Case-summary export is generated
as a client-side text file and does not imply a server PDF contract.

Rule updated:
Student tracked cases use three rails only when the viewport can support them.
Intermediate layouts expose Case Summary as an overlay, and mobile stacks the
case thread above the active case with a bounded summary drawer. Preserve
semantic tokens, border/surface-shift depth, 44px controls, keyboard-operable
tabs, truthful dates and outcomes, and zero horizontal page overflow.

Files affected:
`views/student/cases/index.ejs`, `public/css/pages/cases.css`,
`.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Student report withdrawal confirmation (2026-07-16)

Date: 2026-07-16
Component/page: Student Support Case Summary.

Observed inconsistency:
Withdraw Report relied on the browser's native confirmation prompt, which did
not match UniCycle's established destructive-dialog structure or theme-aware
elevated surface.

Correction:
Replaced the native prompt with the shared centered, static Bootstrap modal
pattern. The dialog explains that active review will stop, preserved history
will remain, and withdrawal cannot be reversed. Cancel appears first and the
destructive commit action retains both its icon and visible label. The existing
authenticated POST route, controller redirect, application authorization, unit
of work, and audit event remain unchanged.

Rule updated:
Sensitive Case Summary actions use the established destructive-confirmation
modal before submitting their existing guarded server action; browser-native
confirmation prompts are not part of the authenticated workspace language.

Files affected:
`views/student/cases/index.ejs`, `.interface-design/system.md`, `DESIGN.md`, and
`DESIGN_DRIFT_LOG.md`.

## Case Summary utility action spacing (2026-07-16)

Date: 2026-07-16
Component/page: Student Support Case Summary utilities.

Observed inconsistency:
Download Case Summary and Withdraw Report still read as more separated than one
related utility group after the actions were moved beside each other.

Correction:
Reduced the utility-group gap from `--UC-SPACE-2` to `--UC-SPACE-1` without
changing either control's content, focus outline, or interaction behavior.

Rule updated:
Related Case Summary utility actions use the micro-spacing token while their
outer group spacing and individual interaction states remain unchanged.

Files affected:
`public/css/pages/cases.css`, `.interface-design/system.md`, `DESIGN.md`, and
`DESIGN_DRIFT_LOG.md`.

## Case Summary listing-value containment (2026-07-16)

Date: 2026-07-16
Component/page: Student Support Case Summary listing metadata.

Observed inconsistency:
Long listing titles could make one metadata row disproportionately tall inside
the narrow Summary rail. A hidden horizontal scrollbar would make the remaining
title difficult to discover and operate.

Correction:
The Listing link now clamps visually to two lines and exposes the full title
through its unchanged accessible link text and a hover title. The existing
new-tab destination and accessible new-tab description remain intact.

Rule updated:
Long linked Listing values use a two-line visual clamp. Do not introduce a
horizontal scrolling region inside Case Summary metadata.

Files affected:
`views/student/cases/index.ejs`, `public/css/pages/cases.css`,
`.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Shared operational action-menu density (2026-07-16)

Date: 2026-07-16
Component/page: Project-wide three-dot action menus.

Observed inconsistency:
Notification, Messages, Recent Transactions, moderation, user, and category action
menus each owned different icon gaps, item padding, minimum widths, and font
weights. Global Bootstrap dropdown overrides also made some action menus much
larger than the compact notification treatment, while utility icon margins
created a second competing source of horizontal spacing.

Correction:
Introduced one shared `.uc-action-menu` component for operational icon-and-label
commands. It owns the intrinsic panel width, equal panel inset, 1.25rem icon
track, `--UC-SPACE-1` icon gap, label-size medium-weight copy, compact symmetric
item padding, focus treatment, divider rhythm, and destructive color. Migrated
notification page and bell actions, conversation and message actions, Recent
Transactions, admin moderation, user management, and category management to the
shared component. Removed their duplicated page-level sizing rules and redundant
Bootstrap icon margins. Filter, sort, navigation, and account dropdowns remain
role-specific and were intentionally not migrated.

Rule updated:
New three-dot operational menus reuse `.uc-action-menu`; page styles may position
their panel or trigger but must not redefine action spacing, typography, icon
alignment, or padding. Selection and navigation menus do not inherit this action
density merely because they use Bootstrap dropdown markup.

Files affected:
`public/css/components/action-menus.css`, `public/css/components/index.css`,
operational action-menu templates under `views/`, `public/css/pages/admin.css`,
`public/css/pages/messaging.css`, `public/css/pages/notifications.css`,
`public/css/pages/student-pages.css`, `.interface-design/system.md`, `DESIGN.md`,
and `DESIGN_DRIFT_LOG.md`.

### Global internal scrollbar theme alignment (July 16, 2026)

Drift observed:
Only selected panels opted into `.uc-scrollbar`, while other internal overflow
containers used native browser styling. The root also advertised both light and
dark native schemes simultaneously, allowing a nearly black scrollbar track to
appear inside the light workspace.

Correction:
The active `data-bs-theme` now resolves to one explicit native color scheme.
Semantic scrollbar track, thumb, hover, and size tokens live in `tokens.css`, and
the shared `utilities.css` rule automatically styles every non-document internal
scroll surface on both axes. The document scrollbar remains untouched and
intentional hidden-scrollbar rails retain their local overrides. Removed the
duplicate Admin queue and My Listings scrollbar declarations so the global rule
is the single implementation source.

Rule updated:
Internal scrolling uses a thin transparent track and a theme-aware semantic thumb
through the global utility rule. Do not add page-specific native scrollbar colors
or declare `color-scheme: light dark`.

Files affected:
`public/css/tokens.css`, `public/css/utilities.css`, `public/css/ux-rebuild.css`,
`public/css/pages/admin.css`, `public/css/pages/student-pages.css`,
`.interface-design/system.md`, `DESIGN.md`, `docs/THEME-SYSTEM.md`, and
`DESIGN_DRIFT_LOG.md`.

### Private evidence receipt and ownership controls (July 15, 2026)

Drift observed:
The student Evidence upload returned to the default Conversation tab, repeated an
Add Private Evidence heading, separated the file control with another divider,
and used a default underlined Download link. An active malware-scan status also
looked like staff confirmation even though no receipt action existed. Staff could
view or add attachments but had no explicit receipt or deletion controls.

Correction:
The detail tab is now Private Evidence and owns the section title. Its panel
begins directly with the access explanation at the shared support-text size,
removing both the repeated Private Evidence heading and the visible add heading.
Student uploads return to that tab and use the standard aligned file-control row.
Attachments show Awaiting Confirmation
until staff records an audited receipt event. During that pending state, the
uploader can remove their own file through an icon action and destructive modal.
After confirmation, the action disappears and the attachment shows Received by
Support with a success check. Download follows the quiet Glaucous link pattern
without an underline. Authorized staff retain icon-only confirm and delete actions;
both removal paths follow the existing pending-deletion/deleted storage lifecycle
before the attachment leaves active views. Attachment rows reuse the same
`--UC-SPACE-3` outer inset on every edge; the full 44px remove target sits in a
reserved trailing rail so it no longer makes the visible top and bottom padding
look larger than the left inset.

Rule updated:
Evidence receipt is an audited staff action, not an inference from file scanning.
Students may remove only their own unconfirmed uploads; confirmation atomically
locks that action against concurrent removal. Staff deletion must remove the private
file, update its lifecycle status, and record the audit event without adding a new
database column or table.

Follow-up rule:
The attachment filename inset, Download-to-trash gap, and trash-to-right inset
all use `--UC-SPACE-3`. Upload and student removal exist only while the case is
open; resolved, closed, and withdrawn cases require reopening first. Resolution
and appeal decisions are blocked until every current attachment has the audited
staff approval event. The application layer enforces every rule independently of
the visible controls.

Files affected:
`src/application/cases/caseUseCases.js`,
`src/infrastructure/database/mysql/repositories/caseRepository.js`,
`src/interfaces/web/controllers/caseController.js`,
`src/interfaces/web/routes/caseRoutes.js`, `views/student/cases/index.ejs`,
`views/admin/cases/queue.ejs`, `public/css/pages/cases.css`,
`test/application/caseUseCases.test.js`, `.interface-design/system.md`,
`DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

### Student Case Detail linked context placement (July 15, 2026)

Drift observed:
The linked conversation or listing occupied a separate bordered context-action
rail, adding another horizontal section between the case title and status history.

Correction:
Linked context now appears as a quiet icon-and-link control directly below the
case subject. Eligible Withdraw Report remains available in the same title
metadata line, and the standalone context-action rail has been removed.

Rule updated:
Treat linked case context as supporting title metadata rather than a separate
toolbar. Preserve 44px targets and keep destructive withdrawal visually distinct.

Files affected:
`views/student/cases/index.ejs`, `public/css/pages/cases.css`,
`.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Student case status and evidence context (2026-07-16)

Date: 2026-07-16
Component/page: Student Support case detail workspace.

Observed inconsistency:
The Case Details badge could show a different public-status label from the active
timeline milestone. Conversation and Private Evidence were separate tabs, which
forced students to leave the message context while reviewing or uploading files.
Evidence rows spread filename, receipt state, download, and removal across the
full width. Withdraw Report also sat beside linked conversation context in the
title block, increasing the chance of selecting a destructive action by mistake.

Correction:
Derived the Case Details status badge from the same active milestone used by the
timeline. Kept the conversation stream permanently visible and replaced the
evidence tab with an inline native disclosure between the stream and reply
composer. Evidence rows now give the file icon and shrink-safe filename a left
track, the file-specific status a true centered track, and Download plus a 16px
red X inside its 44px target a right track. Long filenames truncate with an
ellipsis against the actual Case Details width while retaining the full name in
the title attribute. Narrow Case Details panes stack the file, centered status,
and right-aligned actions through the existing container context. Awaiting
confirmation, Scanning, and Received by Support remain file-specific. Student
removal now progressively enhances the existing
POST route with a JSON response so the modal closes, the row and related counts
update in place, and success or failure remains local to Private Evidence without
a full-page reload; the redirect remains the no-JavaScript fallback. The visible
file icon, Download, and X now share 12px outer and 8px inner spacing while the
16px X retains a separate 44px hit target. Moved the guarded Withdraw Report
form to the Case Summary utility group beside Download Case Summary. Existing
routes, form fields, authorization, storage lifecycle, and confirmation behavior
remain unchanged. Private Evidence is collapsed on each initial case render and
opens only when the student chooses its summary; the obsolete evidence-tab query
state no longer opens it.
The collection route now leaves the detail pane intentionally unselected instead
of opening the newest case. In that state, Case Summary is omitted, the detail
pane consumes the remaining workspace width, and a centered icon, heading, and
supporting sentence directs the student back to the case list without a redundant
button. Direct case routes continue to open their requested case.
Private Evidence upload now uses the same JSON-first progressive enhancement,
including file-size and file-type failures from the Multer boundary. Successful
uploads insert reusable server-rendered row and removal-modal fragments, reset the
file input, and update counts and limits in place. Success and error alerts live
inside the disclosure with optical 8px vertical and 12px outer horizontal
padding. The 16px close control is absolutely centered at the 12px right inset,
with message clearance reserved separately so its 44px hit target cannot inflate
the alert height. Both tones have a close control; success fades after six seconds, and errors remain until
dismissed. The desktop Case Summary collapsed preference is stored per browser
session so fallback refreshes do not reopen it; the mobile drawer remains transient.
Removed the remaining tab-oriented markup and CSS names, added one semantic
divider between Case Status and the continuous Case Details body, and made an
opened case begin at the bottom of that body without forcing textarea focus.
Reduced the shared Messages and Support date-divider margin to `--UC-SPACE-2`.
Compact evidence rows remain a single operational row through the 36rem
container range: file at left, status at the exact center, and Download/X at
right, with an 8px column gap and filename truncation absorbing width pressure.
Only at 22rem and below do filename and actions share the first row while status
stays centered across the second, preventing overlap on genuinely narrow panes.

Rule updated:
Case Details must present one lifecycle truth, keep the message stream as the
master context, treat evidence as a supporting disclosure, group attachment
metadata and actions into two zones, and isolate the destructive withdrawal
action from linked context. Continuous detail regions must not retain obsolete
tab semantics, and initial case entry should expose the latest actionable area.

Files affected:
`src/interfaces/web/controllers/caseController.js`,
`src/interfaces/web/routes/caseRoutes.js`, `src/interfaces/web/requestPreferences.js`,
`views/student/cases/index.ejs`, `views/student/cases/_evidence-row.ejs`,
`views/student/cases/_evidence-remove-modal.ejs`, `public/css/pages/cases.css`,
`public/css/pages/messaging.css`,
`.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

### Student Case Status label and connector correction (July 15, 2026)

Drift observed:
At full detail-pane width, the horizontal status connector passed behind the
milestone text and appeared as an underline. Milestone names also used the
caption scale instead of the canonical label scale.

Correction:
Milestone names now use `--UC-TYPE-LABEL` and the marker's 1.5rem alignment box.
Horizontal connectors are explicit segments beginning after each label, so no
line sits beneath translucent text. Each segment also stops 8px before the next
marker instead of extending beneath the circle. The vertical state uses a separate
left rail, and the compact breakpoint holds through 36rem to prevent wrapping.

Rule updated:
Status milestone names use the label token, and lifecycle connectors must remain
geometrically separate from readable text while sharing one vertical center at
every pane width.

Files affected:
`public/css/pages/cases.css`, `.interface-design/system.md`, `DESIGN.md`, and
`DESIGN_DRIFT_LOG.md`.

### Student Case Status label and terminal marker semantics (July 15, 2026)

Drift observed:
The lifecycle rail had no visible section label, and its terminal Closed,
Resolved, or Withdrawn stage used the same hollow marker as an active unfinished
stage. The ring could make a completed case appear pending.

Correction:
The rail now has the concise Case Status label. Completed stages, including every
terminal state, use filled green checks. Active unfinished stages use a green ring
with a center dot and `aria-current="step"`; future stages remain grey rings.
Milestone names use Title Case consistently. Marker checks remove the Bootstrap
Icons baseline offset so the glyph centers inside its circular flex track.

Rule updated:
Marker shape communicates lifecycle semantics consistently, while visible copy
names the section without describing its UI implementation.

Files affected:
`views/student/cases/index.ejs`, `public/css/pages/cases.css`,
`.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

### Student Case tab-indicator spacing and alignment (July 15, 2026)

Drift observed:
Case Type and Case Detail tab labels were vertically centered inside their 44px
targets, leaving an oversized visual gap above the active Tuscan Sun indicator.

Correction:
Both tab groups remain left-aligned. Their labels now bottom-align with an 8px
gap above the 2px active indicator while preserving the full interaction target.
The indicator stays on the row boundary with no decorative space beneath it. The
Case Type rail also hides its native scrollbar while retaining overflow scrolling.

Rule updated:
Tab spacing distinguishes the visible label rhythm from the accessible target
size without detaching the active indicator from its content boundary.

Files affected:
`public/css/pages/cases.css`, `.interface-design/system.md`, `DESIGN.md`, and
`DESIGN_DRIFT_LOG.md`.

### Student Case Detail title-metadata density (July 15, 2026)

Drift observed:
The linked-context row used the full 44px control height plus an additional top
margin, creating noticeably larger spacing above and below the metadata than
between the case identity and subject.

Correction:
The title metadata now uses the same plain, unpadded alignment as the case
identity, with the same 4px relationship used between identity and subject.

Rule updated:
Secondary title metadata follows the compact identity-and-subject rhythm without
adding a separate control-style padding treatment.

Files affected:
`public/css/pages/cases.css`, `.interface-design/system.md`, `DESIGN.md`, and
`DESIGN_DRIFT_LOG.md`.

### Student Case Detail withdrawal emphasis (July 15, 2026)

Drift observed:
Withdraw Report introduced a soft danger background on hover even though the
inline action already communicated its destructive role through color.

Correction:
The action now remains transparent in every interaction state. Its danger-colored
icon and label match the linked-context sizing and use the same regular weight as
Download Case Summary instead of a filled hover.

Rule updated:
Inline destructive title actions use semantic color and typography for emphasis;
they do not introduce a separate hover surface or heavier font weight.

Files affected:
`public/css/pages/cases.css`, `.interface-design/system.md`, `DESIGN.md`, and
`DESIGN_DRIFT_LOG.md`.

### Student Case Reply composer copy and evidence ownership (July 15, 2026)

Drift observed:
The case composer used “Add a reply” and “Type your reply here...” while the
Messages composer already used the clearer Reply / “Write your reply.” language.
It also duplicated private-evidence upload inside Conversation even though the
Evidence tab owns that workflow.

Correction:
The composer now uses Reply and “Write your reply.” Resolved cases keep Reply but
state that sending reopens the case. The inline private-evidence control and its
unused styles were removed; evidence upload remains available in Evidence.

Rule updated:
Use one reply vocabulary across Messages and Support, and keep private-evidence
management in the dedicated Evidence tab.

Files affected:
`views/student/cases/index.ejs`, `public/css/pages/cases.css`,
`.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

### Student Case Reply remaining-character counter (July 15, 2026)

Drift observed:
Case Reply enforced a 2,000-character maximum but provided no visible indication
of the remaining allowance while the student typed.

Correction:
The textarea now reserves space for an inset red monospace counter initialized as
`2000 LEFT`. Client-side input handling updates it live through `0 LEFT`, and the
textarea references the counter as descriptive text.

Rule updated:
Case Reply mirrors the established Messages remaining-count pattern while keeping
its existing 2,000-character contract.

Files affected:
`views/student/cases/index.ejs`, `public/css/pages/cases.css`,
`.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

### Generated report-prefix cleanup in Case Details (July 15, 2026)

Drift observed:
Case Details repeated generated prefixes such as `Report:` and
`Reported conversation:` even though the identity row already displayed the
Report case type. The prefix competed with the meaningful subject and consumed
limited title space.

Correction:
The same presentation helper now removes only known generated report prefixes in
both the case list and Case Details. Custom report subjects remain unchanged, and
the stored database subject is not rewritten.

Rule updated:
When the nearby case identity already communicates the Report type, show the
meaningful subject without repeating a generated type prefix.

Files affected:
`views/student/cases/index.ejs`, `.interface-design/system.md`, `DESIGN.md`, and
`DESIGN_DRIFT_LOG.md`.

### Student Case Detail Pane cleanup (July 15, 2026)

Drift observed:
The Case Detail header repeated Evidence, Safety Guidance, and Download Summary
controls that already existed in their canonical locations. The overflow menu
often contained only one action, the four-stage timeline became unreadable when
the Summary pane was open, and the Evidence panel repeated three section labels.

Correction:
The context rail now keeps only linked case context and a direct Withdraw Report
action when withdrawal is allowed. Redundant Evidence, Safety Guidance, and
download controls plus the one-item ellipsis menu and its dead JavaScript/CSS were
removed. Context controls now meet the 44px touch target. A container query turns
the timeline vertical below a 34rem detail-pane width and preserves the horizontal
rail when space returns. The Evidence panel now uses one heading, one access note,
and consistent private-evidence wording.

Rule updated:
Keep Case Detail focused on case-specific context, lifecycle, conversation, and
evidence. Do not duplicate controls from Case Summary or hide a single action in
an overflow menu; responsive status history follows the pane width, not only the
viewport width.

Files affected:
`views/student/cases/index.ejs`, `public/css/pages/cases.css`,
`.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

### Case Summary download-action consistency (July 15, 2026)

Drift observed:
Download Case Summary used a full-width subtle button while the adjacent safety
utility used a quiet text action, giving two secondary Case Summary utilities
different visual weight.

Correction:
The download remains a semantic button and keeps its existing client-side text
export, but now matches View Safety Guidelines' quiet text styling: regular-weight
Glaucous text at rest, a stronger blue on hover/focus, and no underline in any
state. Its meaningful download icon remains, and the complete icon-and-label
control is centered in the Case Summary pane.

Rule updated:
Use the shared quiet text-action treatment for these Case Summary utilities while
preserving link semantics for navigation and button semantics for commands. When
underlines are intentionally omitted, use the theme-aware strong accent token for
hover/focus feedback.

Files affected:
`views/student/cases/index.ejs`, `public/css/pages/cases.css`,
`.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

### Case Summary definition-row alignment (July 15, 2026)

Drift observed:
Case Summary icons relied on individual glyph width and a small top margin, while
labels and values shared the same small type size. Multi-line labels and values made
the row axes feel inconsistent and reduced the value hierarchy.

Correction:
Each metadata row now uses a fixed 6.75rem label group and a flexible value column.
The label group contains a 1.25rem icon track that centers the glyph against the
first label line. Labels remain muted at the label scale; ordinary `dd` values use
the 0.9rem support scale and consistent 1.4 line-height. Case ID and timestamps
remain monospaced at the 0.78rem label scale with zero tracking so operational
metadata does not visually compete with descriptive values. Summary timestamps
render the abbreviated date and non-leading-zero clock as separate non-breaking
units, preventing the meridiem from wrapping away from its time.

Rule updated:
Keep Case Summary icons and labels on stable axes. Values own wrapping and visual
priority; glyph-specific dimensions must not move the text column.

Files affected:
`views/student/cases/index.ejs`, `public/css/pages/cases.css`,
`.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Project-wide temporal typography ownership (2026-07-15)

Date: 2026-07-15
Component/page: Public, student, and admin temporal metadata.

Observed inconsistency:
Dates and times were rendered through several unrelated patterns. Some templates
used semantic `time` elements, while others emitted ordinary text; page styles
then mixed DM Sans, inherited display styles, monospace, uppercase transforms,
and different tracking for the same data role. Weekday dividers, notification
ages, profile dates, listing dates, support read times, seller date ranges, and
admin lifecycle timestamps could therefore look unrelated.

Correction:
Added one base temporal primitive. Semantic `time` and `.uc-temporal` now own the
shared mono family, tabular numerals, normal tracking, and sentence case;
`.uc-temporal-meta` owns compact regular timestamps and `.uc-temporal-group`
owns medium-weight conversation date separators. Migrated visible public,
student, admin, Messages, Support, listing, profile, notification, category,
dashboard, approval, and case timestamps to semantic `time` elements where a
machine-readable source value exists. Formatted strings and durations use the
temporal utility. Removed page-level copies of the same family rules and stopped
uppercasing Seller Activity date ranges.
Added `npm run check:temporal-typography` to guard semantic `datetime`
attributes, common temporal render helpers, the base primitive, and the
sentence-case Seller Activity range rule.

Rule updated:
Temporal data is a cross-project typography role, not a page-level decoration.
New dates, clock times, relative times, durations, weekday/date separators, date
ranges, and lifecycle timestamps must use semantic `time` or the documented
temporal utilities. Context may change size, weight, or color for hierarchy, but
must not change the mono family, tabular numerals, normal tracking, or sentence
case.

Files affected:
`public/css/base.css`, `public/css/pages/messaging.css`,
`public/css/pages/cases.css`, temporal templates under `views/`,
`scripts/checkTemporalTypography.js`, `package.json`, `AGENTS.md`,
`BrandGuidelines.md`, `DESIGN.md`, `.interface-design/system.md`, and
`DESIGN_DRIFT_LOG.md`.

## Message bubble secondary actions (2026-07-15)

Date: 2026-07-15
Component/page: Student Messages conversation panel.

Observed inconsistency:
Received messages rendered a persistent Report Message link beneath every bubble,
which added repeated visual noise and left the existing conversation-level Mark
as unread action disconnected from the message stream. Message actions also had
no equivalent keyboard, hover, and touch disclosure pattern.

Correction:
Moved secondary message actions into a horizontal-ellipsis dropdown positioned
above the bubble's inline-end edge. Precision pointers reveal the trigger on row
hover or keyboard focus; touch input keeps it visible; and an open dropdown stays
available. Hover, open, and keyboard-focus backgrounds reuse the associated
message-bubble fill in both themes: soft Tuscan Sun for the current user and the
elevated neutral surface for the other user. The icon also moves from muted to
main text color, while keyboard focus retains the standard focus ring.
The control keeps its 44px hit target, but the visible highlight is limited to a
compact 1.75rem square around the ellipsis so its apparent padding stays quiet.
That background appears immediately with the disclosed trigger, not only after a
second direct icon hover. All bubble triggers use opaque `--UC-BG-ELEVATED`,
providing a frosted off-white surface in light mode and a frosted charcoal
surface in dark mode. No backdrop blur, glass effect, or shadow is introduced.
The action rail now sits outside the bubble instead of covering timestamp text:
current-user actions are left of the bubble, other-user actions are right, and
the compact visible surface is vertically centered with one `--UC-SPACE-1` gap.
The menu's start edge aligns with the visible trigger's padding edge and keeps
one `--UC-SPACE-1` menu gap. It uses Bootstrap dropup placement so Popper prefers
the top, flips to the bottom, and shifts horizontally only when viewport space
requires it.
Received-message menus contain
Mark as unread and Report this message,
while current-user menus contain Mark as unread only. The implementation reuses
the existing message-report URL and conversation-level unread POST route, omits
Mark as unread when no received message is eligible, and uses the semantic
elevated surface, border, focus ring, and sentence-case labels.

All commands in the Messages three-dot menus follow that same sentence-case
rule, including Pin conversation and Unpin conversation.

Rule updated:
Keep destructive or secondary message actions out of the resting stream. Use the
documented ellipsis disclosure pattern without decorative animation, preserve
message-specific reporting, and do not imply that unread state belongs to a
single message when the backend contract applies it to the conversation.

Files affected:
`views/student/messages/index.ejs`,
`views/student/messages/_message-action-menu.ejs`,
`public/css/pages/messaging.css`, `.interface-design/system.md`, `DESIGN.md`,
and `DESIGN_DRIFT_LOG.md`.

### Student case-list subject and metadata balance (July 15, 2026)

Drift observed:
Generated report prefixes consumed the narrow case-list subject field even though
the bottom metadata already identified the row as a Report. The activity timestamp
also used a larger type scale than the case type, giving the right column too much
visual weight.

Correction:
The list presentation removes only the known generated `Report:`, `Reported message:`,
and `Reported conversation:` prefixes while preserving custom and stored subjects.
Subjects remain capped at two lines. Top and bottom metadata use stable
`minmax(0, 1fr) max-content` columns, and latest activity now matches the case type's
caption scale. Case Details continues to show the complete stored subject.

Rule updated:
Do not let generated context labels compete with the meaningful case subject. Keep
fixed metadata natural-width and allow only the primary text column to flex.

Files affected:
`views/student/cases/index.ejs`, `public/css/pages/cases.css`,
`.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Student case-list control ownership (2026-07-16)

Date: 2026-07-16
Component/page: Student Support case workspace.

Observed inconsistency:
Search, case type, status, and sort occupied a toolbar spanning the full
three-rail workspace even though every control affected only the left Case List.
The status menu also used broad Open and Closed buckets that did not match the
public lifecycle labels visible on case cards, while Priority sorting reordered
rows by metadata students could not see in the list.

Correction:
Moved case browsing controls into the Case List header. The list now exposes one
compact row with a full-width search field and a 44px icon-only Filter disclosure
grouping Case Type and Status. The result count remains available as visually
hidden live feedback, while an active-filter dot and accessible count preserve
filter state awareness without consuming a separate header row. Status options
are derived from the exact public lifecycle labels present in the rendered case
set. Removed the separate type-tab rail and client-side sort menu; repository
order already supplies latest public activity. At tablet and desktop widths,
the Case Summary title and chevron plus the Case Details reference and status
now share the Search and Filter controls' vertical centerline. The case title
remains beneath that identity row so the detail hierarchy stays intact. Removed
the borders between student case rows and added a `--UC-SPACE-1` inter-row gap;
that small spacing increase plus the existing hover, focus, active surface, and
Tuscan Sun active rail now provide list separation.

Rule updated:
Controls belong to the pane they mutate. Student case filters must use the same
public vocabulary as the case rows. Visible counts should earn their space rather
than displacing the primary search task, and hidden metadata must not create an
unexplained list order. Cross-rail header landmarks align to the controls'
centerline rather than receiving unrelated top offsets. Student case rows remain
divider-free with a `--UC-SPACE-1` grouping gap unless a future density change
makes a separator necessary.

Files affected:
`views/student/cases/index.ejs`, `public/css/pages/cases.css`,
`.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Report Concern wizard hierarchy and density (2026-07-16)

Date: 2026-07-16
Component/page: Student Report a Concern workflow.

Observed inconsistency:
The authenticated report form repeated My Support Activity inside an oversized
form header even though the portal already owned route context. The three wizard
states used inconsistent label casing, large bordered choice rows, an oversized
statement field, a sparse three-column review table, floating confirmation copy,
and a danger-red submit action that implied automatic punitive impact despite the
workflow explicitly promising human review.

Correction:
Moved the Title Case My Support Activity link into the portal header for both
student support forms and removed its local duplicate. Their Cancel actions now
return to the authenticated `/support/cases` workspace rather than the public
support landing page. Authenticated student requests to `/support` now resolve
to that same workspace, and authenticated public-support reading routes use the
portal shell instead of reviving the retired top navbar. Tightened the report card,
step spacing, helper copy, statement field, optional-context controls, safety
guidance, and action rows. Completed steps now use Tuscan Sun checks; all report
reasons have intentional sentence-case labels; radio, checkbox, and confirmation
choices share one control-surface selected state. Review now uses compact stacked
label/value rows. Submit Report uses the primary Tuscan Sun action, while semantic
red remains reserved for emergency guidance and destructive actions. Existing
routes, names, validation, authorization, and submission behavior remain intact.

Rule updated:
Authenticated support forms place cross-route navigation in the portal header
and return Cancel actions to `/support/cases`. The public `/support` hub is for
signed-out visitors; authenticated students enter through `/support/cases`.
Report wizards remain calm operational intake surfaces: compact hierarchy, one
choice-state language, factual safety emphasis, and no punitive styling for an
action that only begins staff review.

Files affected:
`views/student/cases/report.ejs`, `views/student/cases/contact.ejs`,
`views/partials/portal-header.ejs`, `views/public/support/index.ejs`,
`public/css/pages/cases.css`, `src/interfaces/web/controllers/homeController.js`,
`.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Public wordmark emblem and footer period cleanup (2026-07-16)

Date: 2026-07-16
Component/page: Public navigation and landing footer branding.

Observed inconsistency:
The public navbar paired the UniCycle wordmark with a separate circular emblem,
while the landing footer period could be visually reset by a broader footer text
rule instead of remaining proportional to the wordmark.

Correction:
Removed the public navbar emblem and its unused CSS so the brand is represented
by the text-only UniCycle wordmark. Added an explicit footer period class whose
Tuscan Sun color uses the semantic primary token and whose size inherits the
wordmark at `1em`. Restored the centered public links to the same medium weight
as `Log In` after the later shared portal-navigation rule had made them semibold.

Rule updated:
Public navigation and landing-footer branding use the text-only UniCycle
wordmark. The accent period is proportional to the wordmark and does not use an
independent oversized or caption-sized treatment. Centered public links and
`Log In` share the medium body weight.

Files affected:
`views/partials/nav.ejs`, `views/partials/landing-footer.ejs`,
`public/css/layout/nav.css`, `public/css/pages/landing-footer.css`,
`public/css/ux-rebuild.css`, `.interface-design/system.md`, `DESIGN.md`, and
`DESIGN_DRIFT_LOG.md`.

## Public hero text-link hover spacing (2026-07-17)

Date: 2026-07-17
Component/page: Landing-page List an item and public hero text actions.

Observed inconsistency:
The Tuscan Sun hover line was attached to the bottom of the full 44px anchor
target, leaving a visibly larger vertical gap beneath the List an item label than
the established compact directional-link treatment.

Correction:
Kept the accessible 44px anchor target and moved the visible hover/focus line to
a shrink-wrapped inner label. The label retains the established 0.2rem optical
spacing and 2px semantic-primary indicator.

Rule updated:
Public hero text actions separate interaction geometry from visible geometry:
the anchor owns the touch target, while `.hero-text-link-label` owns the compact
Tuscan Sun bottom rule.

Files affected:
`views/partials/hero.ejs`, `views/public/how-it-works.ejs`,
`public/css/pages/landing.css`, `.interface-design/system.md`, `DESIGN.md`, and
`DESIGN_DRIFT_LOG.md`.

## Landing category records and counts (2026-07-17)

Date: 2026-07-17
Component/page: Public landing-page category board.

Observed inconsistency:
The home use case loaded active categories, but the EJS template replaced an
empty result with six hardcoded category records and assigned fabricated listing
totals even when real category records were present.

Correction:
Removed the template-owned category fixtures and count substitutions. The
marketplace read repository now returns each active category's real active-listing
count and orders the six landing records by that activity, then name. The landing
board renders those IDs, names, icons, and totals directly, with singular count
copy and a quiet empty state when no records are available.

Rule updated:
Public marketplace activity must come from the existing read model. Landing
templates may shape real records for presentation but must not invent category
identity or marketplace totals.

Files affected:
`src/infrastructure/database/mysql/repositories/marketplaceReadRepository.js`,
`views/index.ejs`, `public/css/pages/landing.css`,
`test/application/homeUseCases.test.js`, `.interface-design/system.md`,
`DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Landing listing records and metadata (2026-07-17)

Date: 2026-07-17
Component/page: Public landing-page Fresh on the board section.

Observed inconsistency:
The landing template replaced an empty listing read with eight demo records and
filled real records with fictional school, seller-rating, age, status, condition,
and category values. Real listing images were also ignored in favour of pattern
blocks.

Correction:
The home use case now requests the eight newest active listings required by the
landing composition. The view renders their real URL, title, image, category,
views, prices, condition, and owner through the shared Marketplace listing card.
The shared missing-image treatment is used when a record has no media, and an
empty read renders a quiet listing empty state. The unsupported Listed this week
claim was replaced with Recently listed to match the actual newest-first query.

Rule updated:
Landing marketplace cards may transform repository values for presentation but
must never manufacture listing identity or marketplace metadata. Real records
without media use the documented visual fallback; missing records use an empty
state rather than demo activity.

Files affected:
`src/application/home/homeUseCases.js`, `views/index.ejs`,
`public/css/pages/landing.css`, `test/application/homeUseCases.test.js`,
`.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Landing and Marketplace listing-card parity (2026-07-17)

Date: 2026-07-17
Component/page: Public landing-page Recently listed board.

Observed inconsistency:
The landing board had improved placement but still used its own paper-polaroid
listing component. Marketplace browsing already had the approved flat `.ux-card`
composition, so the same listing changed shape, hierarchy, fallback treatment,
and metadata presentation between two public discovery surfaces.

Correction:
Replaced the landing-only polaroid markup with the established Marketplace card
structure, media sizing, auto-fill columns, compact gutter, and shared thumbnail
utilities. Landing cards now use the same image fallback, category and view chips,
truncated title, price comparison, savings badge, condition, and seller hierarchy.
Tablet uses two columns, and mobile uses one.

Rule updated:
Public listing discovery surfaces reuse one listing-card language. The landing
category board may remain expressive and paper-led, while real item cards stay
flat, softly rectangular, theme-aware, and consistent with Marketplace browsing.

Files affected:
`views/index.ejs`, `public/css/pages/landing.css`,
`public/css/pages/responsive.css`, `public/css/ux-rebuild.css`,
`.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Admin Reports and Appeals moderation workspace (2026-07-18)

Date: 2026-07-18
Component/page: Admin Trust & Support Reports and Appeals queues.

Observed inconsistency:
Admin Support had moved to the compact operational workspace, while Reports and
Appeals retained a repeated page heading, six-card KPI treatment, crowded flat
filter row, generic case-list hierarchy, and Bootstrap surface utilities that
did not reliably follow the project theme.

Correction:
Kept the existing admin routes, permissions, forms, and case contracts while
rebuilding the shared Reports and Appeals queue presentation. Both now use the
portal breadcrumb with a visually hidden page heading, a compact four-segment
attention ledger, queue-aware filtering, a bordered case workspace, and
token-driven evidence and decision surfaces. Reports retain taxonomy,
Moderation History, and enforcement controls; Appeals use independent-review
language and direct reviewers to the appeal-decision workflow.

Rule updated:
Admin moderation queues share layout rhythm and surface treatment, not identical
workflows. Reports expose investigation and enforcement context, Appeals expose
independent decision context, and all moderation selectors remain admin-scoped
so student case and Support screens do not inherit these rules.

Files affected:
`views/admin/cases/queue.ejs`, `public/css/pages/cases.css`,
`.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Listing Approvals route and queue hierarchy cleanup (2026-07-18)

Date: 2026-07-18
Component/page: Admin Listing Approvals.

Observed inconsistency:
The page repeated its route with a visible `Pending Approvals` heading, retained
listing-tab query strings after category proposals were removed, and placed its
queue inside generic Bootstrap grid/card wrappers without a compact operational
summary. The active gallery thumbnail also used a shadow despite the portal's
border-first depth contract.

Correction:
Made Listing Approvals the breadcrumb and accessible page name, replaced the
redundant pending total with a compact search field and a single filter disclosure
containing All/New/Edits and their queue counts, aligned the queue and detail card
headers, and fixed New/Edit chips to their far-right tracks. Student Support and
Listing Approvals now reuse one compact search, clear action, filter trigger,
active indicator, elevated dropdown surface, and option-weight contract while
preserving their workflow-specific groups and counts. Removed the filter's
redundant internal heading, extra panel padding,
active rail, and forced 44px option rows so it follows the compact shared dropdown
rhythm. Unselected filter labels use medium weight and reserve semibold for the
selected option; the search input removes block padding to center its text optically.
Listing Approvals also adopts Student Support's remaining-viewport desktop height,
internal queue scrolling, and bottom-anchored decision bar. Edit requests now
default to a focused Previous/Updated table containing
only changed fields, with a labelled switch that reveals the established full comparison.
Preserved the split-pane moderation workflow, removed stale tab query strings,
and returned thumbnail selection to a border/outline treatment. Removed
approval-specific CSS that no longer had any rendered consumer.

Rule updated:
Listing Approvals begins directly with its split-pane workspace. The queue's
search and filter use the same shared compact controls as Student Support while
retaining role-specific groups and count rows. The filter disclosure owns its counts;
the route does not add a duplicate Pending badge, visible queue heading, tab rail,
or decorative KPI cards. Desktop uses the remaining portal viewport with a 42rem
minimum; tablet and mobile return to automatic page height. Queue and detail headers
align, type chips stay at the far right, and edit review starts with changed fields only while
preserving the full-detail comparison behind a switch. Listing-review destinations use
`/admin/approvals` without retired tab parameters.

Files affected:
`views/admin/approvals.ejs`, `public/css/pages/admin.css`,
`src/interfaces/web/controllers/adminController.js`,
`src/application/notifications/notificationUseCases.js`, `DESIGN.md`, and
`docs/CHANGELOG-UX.md`.

## Admin Dashboard route hierarchy and moderation surface (2026-07-18)

Date: 2026-07-18
Component/page: Admin Dashboard.

Observed inconsistency:
The portal breadcrumb said Admin Panel while a second visible Admin Dashboard
heading and generic subtitle repeated the route. The fourth health KPI was
labelled Reports even though it displayed Support-only counts and linked to
Support. Moderation Queue then split its heading, rows, and 30-day outcomes into
three detached visual layers.

Correction:
Changed the route title to Admin Dashboard and retained only a visually hidden
page `h1`. Restored the documented marketplace-health KPI set with Total
Listings as the fourth unique metric. Consolidated moderation into one
border-defined surface containing a compact header, aligned listing rows, and
an integrated historical-outcome footer. Removed the queue copy's inline height
and reused pending edit imagery when it exists.

Rule updated:
The Admin Dashboard uses its breadcrumb as the visible page locator, keeps
actionable Support and moderation counts in their real queues, and presents one
coherent moderation surface beneath a shrink-safe health KPI row.

Files affected:
`views/admin/dashboard.ejs`, `public/css/pages/admin.css`,
`src/application/dashboard/dashboardUseCases.js`,
`test/application/dashboardUseCases.test.js`, `.interface-design/system.md`,
`DESIGN.md`, `DESIGN_DRIFT_LOG.md`, and `docs/CHANGELOG-UX.md`.

## Listing Approvals typography and full-review disclosure cleanup (2026-07-18)

Date: 2026-07-18
Component/page: Admin Listing Approvals queue and review detail.

Observed inconsistency:
Approval titles mixed bold Bootstrap utility styling with the shared Student
Messages and Support item hierarchy. The full Current Version and Requested
Changes panels were constrained to narrow side-by-side columns even though the
review workspace already had a fixed height and internal pane structure.

Correction:
Applied the 1rem DM Sans semibold primary title role and the 0.9rem regular muted
supporting role to the queue and detail header. Kept both header borders on one
68px band using the shared 44px content track and workspace insets. Replaced the
two-column full comparison with separate stacked, full-width native details
disclosures at one consistent section gap. Both start open, retain keyboard
behavior, and expose a trailing chevron. Removed the incorrect media-column
indent from both summary headings, redundant subtitles, unchanged-state labels,
and the large warning wash. Each expanded body now mirrors the New-review
composition with large contained media, prominent price/retail/discount context,
an icon-backed two-by-two fact grid, and a labelled Description without a
separator. Changed values alone receive accent emphasis. Current media is reused
silently when no replacement exists. Seller/Member is omitted from edit reviews
because it is invariant across Current Version and Requested Changes. The
New-submission Seller/Member now reuses the listing-detail `ux-card p-3` Seller
Info composition and default shared avatar; the Approval-specific seller partial,
container, avatar, name, and campus-email styles were removed. Version images now follow the established Admin
review rule instead of a fixed-height thumbnail frame. The desktop workspace,
queue/detail children, tab content, and active review surface now preserve the
zero-minimum shrink chain required for independent left/right internal scrolling.

Rule updated:
Listing Approvals uses token-backed typography instead of Bootstrap font-size and
weight utilities for its item hierarchy. Full Current Version and Requested
Changes context uses separate stacked, open-by-default native sections with
identical unindented summaries and the established New-review anatomy. Redundant
summary subtitles, unchanged-state labels, Description separators, full warning
washes, custom collapse JavaScript, page-specific scrollbars, and side-by-side
full-version panels are not used.

Files affected:
`views/admin/approvals.ejs`, `public/css/pages/admin.css`,
`.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Administrator Categories review-workflow removal (2026-07-18)

Date: 2026-07-18
Component/page: Administrator Categories register.

Observed inconsistency:
Category creation and editing had already become Administrator-only direct
management, but the register still exposed New/Edit review flags, legacy
Approve/Reject commands, a rejection modal, and a Proposed KPI. Those controls
described a proposal workflow that no current user could initiate.

Correction:
Removed the category review presentation and its unreachable route, controller,
application, and repository commands. Reduced the register to Active and Hidden
visibility with direct View, Edit, Show/Hide, and Delete actions. Historical
Proposed records present as Hidden and can be normalized through those same
controls without a database migration. Replaced the Proposed statistic with an
operational Hidden total that includes historical non-active records.

Rule updated:
Categories is a direct Administrator-managed taxonomy, not a moderation queue.
Do not restore proposal counts, review badges, or category approval/rejection
actions unless students or another authorized role gains a real proposal
submission workflow.

Files affected:
`views/categories/index.ejs`, `views/categories/details.ejs`,
`views/categories/_form.ejs`, category routes/controller/use cases/repository,
Admin Statistics, `DESIGN.md`, and category documentation.

## Administrator Categories collection-header and state-language correction (2026-07-18)

Date: 2026-07-18
Component/page: Administrator Categories collection and detail.

Observed inconsistency:
The first cleanup left a repeated Categories heading, management subtitle, and
Add Category button inside the route even though the portal breadcrumb already
owned location. The shared category empty state offered Sell Item to an
Administrator viewing a non-active category. Hidden also overstated the current
behavior because existing approved listings remain visible.

Correction:
Removed the repeated collection header and moved Add Category to the portal
header. Replaced user-facing Hidden with Inactive and Show/Hide with
Activate/Deactivate while
preserving the legacy stored value. Split the empty state by audience so
Administrators receive taxonomy guidance and activation, never Sell Item.

Rule updated:
Administrator collection pages use the portal breadcrumb and header action when
that pattern is already established. Categories uses row-to-detail navigation
with an explicit category link and an isolated action cell, Active/Inactive
product language, and role-aware empty states. Shared public
templates must not leak student marketplace actions into Administrator states.

Files affected:
`views/partials/portal-header.ejs`, `views/categories/index.ejs`,
`views/categories/_form.ejs`, `views/categories/details.ejs`, Admin Statistics,
category use-case copy, and the design-system documentation.

## Category lifecycle persistence correction (2026-07-18)

Date: 2026-07-18
Component/page: Category domain, persistence, and Administrator UI.

Observed inconsistency:
The interface used Active/Inactive while persistence still exposed Proposed and
Hidden plus four unused pending-review columns. That left obsolete states in the
domain, inflated statistics logic, and required product wording to translate a
database value instead of expressing one lifecycle consistently.

Correction:
Added and executed idempotent migration 009 to normalize Proposed and Hidden
records to Inactive, reduce the enum to Active/Inactive, and remove the retired
category pending-review columns. Updated domain constants, repositories, forms,
statistics, tests, and documentation to use the same two states. A read-only
audit confirmed the local database had no pending category edits, so approved
category values remained intact while six Proposed rows became Inactive.

Rule updated:
Active and Inactive are the complete category lifecycle across UI, application,
and persistence. Proposed, Hidden, category pending-review fields, review queues,
and translation layers must not be restored without a newly approved submission
workflow and schema design.

Files affected:
`database/schema.sql`, `database/migrate.js`, migration 009, category domain and
repository files, Admin Statistics, category views/tests, and design-system docs.

## Authenticated portal cleanup workflow documentation (2026-07-18)

Date: 2026-07-18
Component/page: Cross-project authenticated Student and Administrator portals.

Observed inconsistency:
Repeated cleanup requests had to restate the same boundaries for route headings,
reference-panel spacing, shared search controls, dropdown typography, hairline
borders, small radii, internal scrolling, no-change submission, and Student versus
Administrator scope.

Root cause:
The durable component rules existed across the design system and individual drift
entries, but there was no single operational sequence an agent could follow or a
portable prompt the user could reuse on another platform.

Correction:
Added `docs/PORTAL-UI-CLEANUP.md` as the canonical inspect-first cleanup playbook
and linked it from `AGENTS.md`, `DESIGN.md`, `.interface-design/system.md`, and the
documentation index. The playbook defines scope, implementation order, shared
contracts, behavior protections, documentation requirements, targeted
verification, and a copy-paste prompt.

Permanent rule:
Authenticated cleanup work follows the playbook. Inspect the actual target and
reference before editing, keep Student and Administrator mutations explicitly
scoped, reuse shared contracts instead of numeric approximations, preserve
behavior, and record only durable patterns.

Files affected:
`docs/PORTAL-UI-CLEANUP.md`, `docs/README.md`, `AGENTS.md`, `DESIGN.md`,
`.interface-design/system.md`, and `DESIGN_DRIFT_LOG.md`.

## Administrator Categories minimal live-search toolbar (2026-07-18)

Date: 2026-07-18
Component/page: Administrator Categories register.

Observed inconsistency:
The direct-management register needed faster category lookup, but copying the
complete Manage Users toolbar would add filters, sorting, and submission
controls that the category route does not need.

Correction:
Added one background-free control rail above the register. Shared compact search
filters the rendered Administrator rows immediately by name, creator, or status.
Status narrows to All statuses, Active, or Inactive, while Sort by offers Name
A–Z, Most Listings, and Newest. The controls combine with a quiet no-match state
and assistive result count. There is no Search, Apply, or Reset button and no
backend query change.

Rule updated:
Categories uses the smallest useful toolbar: live search plus Status and Sort by.
Do not add controls without a real category-management need.

Files affected:
`views/categories/index.ejs`, `public/css/pages/admin.css`, `DESIGN.md`, and
category design documentation.

## Category status confirmation and form cleanup (2026-07-18)

Date: 2026-07-18
Component/page: Administrator Categories register, detail, Add, and Edit.

Observed inconsistency:
Activate and Deactivate submitted immediately from the register, while an
inactive detail action and Edit Category could change the same marketplace state
without a consistent impact warning. Add/Edit still used a repeated route
heading, loose card, generic divider, shadowed icon treatment, and inline sticky
offsets despite the flat portal rules.

Correction:
Added one reusable, impact-specific status confirmation modal to register and
detail actions and applied the same confirmation when Edit saves a real status
transition. Consolidated Add/Edit into one centered Category Details surface
with a responsive icon-and-fields row, semantic status fieldset, bordered action
footer, bounded inputs, and no-change disabled Edit submission. Moved the icon
picker modal outside the form and removed its shadow, arbitrary inline offsets,
and decorative motion.

Rule updated:
Every category status transition requires confirmation. Category forms use the
portal breadcrumb for route context, one flat border-defined surface, 0.5px
semantic separators, `--UC-RADIUS-SM`, token spacing, and no shadows.

Files affected:
Category views and controller, `public/css/components/forms.css`,
`public/css/pages/admin.css`, `public/css/ux-rebuild.css`,
`public/js/icon-picker.js`, and category design documentation.

## Admin Dashboard task-led operational KPIs update (2026-07-18)

Date: 2026-07-18
Component/page: Admin Dashboard KPIs.

Observed inconsistency:
The Admin Dashboard displayed macro marketplace-health KPIs (Total Users, Active Listings, Items Sold, and Total Listings) which did not provide actionable real-time workload indicator values for administrators. Work queue totals like approvals, reports, appeals, and unresolved support were separate.

Correction:
Updated the Admin Dashboard KPI row to display task-led operational queues (Pending Approvals, Open Reports, Open Appeals, and Unresolved Support). This ensures the dashboard serves as a real-time workstation for admins. Macro-health reference metrics now live exclusively on the Analytics page.

Rule updated:
The Admin Dashboard KPI row displays real-time operational queues rather than static marketplace-health metrics, which are reserved for the Analytics page.

Files affected:
`views/admin/dashboard.ejs`, `src/application/dashboard/dashboardUseCases.js`, `test/application/dashboardUseCases.test.js`, `.interface-design/system.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Student marketplace action renamed to List an Item (2026-07-21)

Date: 2026-07-21
Component/page: Student portal header action, navigation, create listing title, dashboard empty state, and category details empty state.

Observed inconsistency:
The primary student creation CTA used `Sell Item`, which could be confused with finalizing a sale or off-platform transactions.

Correction:
Updated all primary creation CTA references, page titles, navigation links, and empty states from `Sell Item` to `List an Item`.

Rule updated:
Student marketplace action button and creation page title use `List an Item`.

Files affected:
`views/partials/portal-header.ejs`, `views/partials/nav.ejs`, `src/interfaces/web/controllers/listingController.js`, `views/listings/create.ejs`, `views/student/dashboard.ejs`, `views/categories/details.ejs`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.

## Student listing form and validation rebuild (2026-07-21)

Date: 2026-07-21
Component/page: Student List an Item and Edit Listing.

Observed inconsistency:
The listing forms borrowed Administrator form classes, relied on inline and
undefined surface styles, mixed required price rules, inferred Free from zero or
malformed input, and allowed client and server validation to disagree. Category
selection also auto-advanced despite a visible Next action, while Edit did not
reliably preserve invalid input or prevent no-op submissions.

Correction:
Created one shared Student listing-form surface. List an Item now uses three
intentional steps with explicit progression and a Marketplace-card preview;
Edit Listing uses scannable settings sections with a standard delete dialog and
normalized dirty-state action. Centralized limits in the listing domain, made
Free explicit, kept retail optional, required a positive paid asking price,
verified active categories, and preserved submitted values on validation errors.

Rule updated:
Student listing creation and editing share flat tokenized form structure but not
interaction shape: creation is guided, editing is direct. Client validation
mirrors `listingRules.js`; the server remains authoritative and refuses no-op
edits before they can enter Administrator review.

Files affected:
Listing domain, command mapper, use case, repository/controller flow, Student
listing views and CSS, focused tests, and design documentation.

## Unfinished listing recovery and draft ownership (2026-07-21)

Date: 2026-07-21
Component/page: Student List an Item, Dashboard, and My Listings.

Observed inconsistency:
An unfinished creation form used an unscoped same-tab session record and restored
without a clear return decision. Persisted Draft listings were also duplicated in
the Dashboard card filter, which blurred the difference between a local form and
a real database listing waiting for photos.

Correction:
Moved meaningful form recovery to a user-scoped local browser record with a
visible Continue/Discard decision and delayed cleanup until successful listing
creation reaches photo upload. Replaced the Dashboard Drafts grid with one quiet
reminder and made My Listings the canonical persisted-draft register with
Continue and confirmation-backed Delete actions.

Rule updated:
Local recovery is one unfinished form per user and browser/device; it is not a
listing, notification, or cross-device draft. Database Draft listings may be
multiple, remain independently manageable, and never appear in Needs Attention.

Files affected:
`views/listings/create.ejs`, `views/listings/upload.ejs`,
`views/listings/my-listings.ejs`, `views/student/dashboard.ejs`, listing
controller redirect handling, Student page CSS, and design documentation.

## Student listing price-group validation border (2026-07-21)

Date: 2026-07-21
Component/page: Student List an Item and Edit Listing pricing fields.

Observed inconsistency:
The invalid input and currency addon each drew their own validation edge while
their shared join removed both borders. The result was a heavy outer edge and a
missing currency-to-input separator.

Correction:
Made the price group wrapper own one 0.5px outline and small radius. Its inner
addon and input are borderless, with one 0.5px separator retained after the
currency addon. Normal, focus, Free, and invalid states now change the unified
control boundary instead of stacking borders.

Rule updated:
Composite listing price controls have one owner for the outer boundary. Invalid
state colors that boundary and its internal separator; it never removes the
separator or gives the addon and input independent outlines.

Files affected:
`views/listings/create.ejs`, `views/listings/edit.ejs`,
`public/css/pages/student-pages.css`, `DESIGN.md`, and
`.interface-design/system.md`.

## Edit Listing readiness copy and existing-photo source (2026-07-21)

Date: 2026-07-21
Component/page: Student Edit Listing.

Observed inconsistency:
The footer repeated a visible positive readiness sentence beside an already
enabled primary action. Existing photos also read the unsupported `url` property
instead of the repository's persisted `path`, producing broken thumbnails even
when the listing had an image.

Correction:
The unchanged instruction remains visible only while Save changes is disabled.
Once a real change exists, the button becomes the sole visible readiness signal
and the live update is assistive-only. Existing photo thumbnails now use the
repository image path contract.

Rule updated:
Do not duplicate an enabled primary action with visible readiness copy. Listing
image views consume `image.path`, matching the repository and other listing
templates.

Files affected:
`views/listings/edit.ejs`, `DESIGN.md`, and `.interface-design/system.md`.

## Student photo-management workspace rebuild (2026-07-21)

Date: 2026-07-21
Component/page: Student Upload Images / Manage Photos.

Observed inconsistency:
The page remained a generic Bootstrap upload form with Administrator classes,
inline styles, duplicate Back actions, a very large dashed drop target, a yellow
tips wash, weak capacity hierarchy, and oversized destructive controls. Its
photo-removal request also targeted a route that does not exist, while upload
success copy claimed every listing entered review.

Correction:
Rebuilt the route as a shared Student listing settings surface. A responsive
five-slot rail now makes current photos, primary position, and capacity visible;
the compact solid-border picker, selected previews, checklist, and single footer
carry the upload workflow. Removal uses the established DELETE endpoint and a
primary-aware confirmation. File selection mirrors server constraints, Drafts
can submit existing photos, and lifecycle-specific actions and flash copy remain
truthful for Draft and non-Draft listings.

Rule updated:
Photo management is a listing workflow, not a generic uploader. Reuse the flat
listing-form shell, one 0.5px boundary system, small radius, real image paths,
standard confirmation, and lifecycle-aware action labels. The server remains
authoritative for permissions, file signatures, storage, limits, and status.

Files affected:
`views/listings/upload.ejs`, `public/css/pages/student-pages.css`,
`public/css/components/feedback.css`, listing upload use case/controller,
focused tests, and design documentation.

## Free listing review presentation drift (2026-07-21)

Date: 2026-07-21
Component/page: Student listing cards and Administrator Listing Approvals.

Observed inconsistency:
Asking-price zero and optional retail-price zero were presented as the same `$0`
value in some review contexts, obscuring the difference between a Free listing
and an omitted comparison price.

Correction:
Asking zero now displays as Free, while missing optional retail comparison data
reads Not provided.

Rule updated:
Never treat an absent retail comparison as a Free asking price. Asking price and
optional retail price are separate semantic roles.

Files affected:
`views/admin/approvals.ejs` and design documentation.

## Extreme-portrait listing image overflow (2026-07-22)

Date: 2026-07-22
Component/page: Shared listing cards, listing detail gallery, and Administrator Listing Approvals.

Observed inconsistency:
Very tall uploads expanded card media far beyond the normal grid rhythm. Applying
fixed sizing directly to the shared image selectors then cropped ordinary cards
or exposed a full-width letterbox canvas in inspection previews.

Correction:
Added one opt-in aspect guard that classifies only intrinsic portrait ratios of
at least 2:1. Extreme-portrait cards use a centered cover crop inside the
existing square card-media footprint, eliminating background rails while keeping
neighboring card bodies and actions aligned. Detail and approval previews remain
the complete-photo inspection surfaces under the 500px height ceiling. Every
normal photo continues through the existing rules unchanged.

Rule updated:
Handle pathological image ratios through the shared additive guard, never by
rewriting the base card, gallery, or moderation selectors. Card stability and
inspection fidelity remain separate image roles.

Files affected:
`public/css/components/image-aspect-guard.css`,
`public/js/image-aspect-guard.js`, supported listing templates, and design
documentation.

## Intrinsic listing-card height drift (2026-07-22)

Date: 2026-07-22
Component/page: Shared listing cards across public and authenticated surfaces.

Observed inconsistency:
Ordinary portrait uploads below the extreme-portrait threshold still rendered at
their intrinsic aspect ratio. A 1086 x 1448 image therefore expanded one card's
media and displaced its title, price, and actions relative to neighboring cards.

Correction:
Established one square media window for every supported listing card through
`data-uc-image-guard="card"`. Card photos use a centered cover crop and missing
images retain the same footprint. The client-side ratio classifier now serves
only extreme-portrait inspection previews, where the full image remains visible
under the 500px ceiling.

Rule updated:
Card thumbnails are fixed scanning surfaces; detail and moderation previews are
inspection surfaces. Do not let intrinsic image dimensions set card height, add
ratio bands, or patch individual pages with min/max heights.

Files affected:
`public/css/components/image-aspect-guard.css`,
`public/js/image-aspect-guard.js`, and design documentation.

## Published listing photo moderation bypass (2026-07-22)

Date: 2026-07-22
Component/page: Student Manage Photos, public listing imagery, and Administrator Listing Approvals.

Observed inconsistency:
Photos added after a listing became public were inserted without a pending-review
transition. Shared Marketplace, Saved Items, Messages, and case-context queries
selected the first image without checking approval flags, so an unreviewed photo
could replace the public thumbnail immediately. Listing Approvals contained
pending-photo presentation code, but the repository never supplied that state.

Correction:
Separated approved photos from pending additions in the listing repository and
staged every Active or Sold upload as an image review request. Public read paths
now select approved, non-pending photos only. Manage Photos exposes Awaiting
review state without changing the buyer-facing gallery. Listing Approvals shows
the complete pending set; approval promotes it atomically, while rejection
deletes pending records and removes their files only after commit. The final
approved public photo is protected until a replacement has been approved.

Rule updated:
Published listing photos are moderated content. Pending additions count toward
the five-photo limit but never enter a public card, detail, message, saved-item,
or support-context image before Administrator approval. Rejection preserves the
current approved gallery.

Files affected:
listing application/admin use cases, listing and read repositories, Manage
Photos and Listing Approvals templates/styles, focused tests, and design and
architecture documentation.

## Public listing discovery duplication and filter friction (2026-07-22)

Date: 2026-07-22
Component/page: Public Campus Board listing index.

Observed inconsistency:
The page repeated the same Browse, Latest, Budget, and Like New destinations
already present in the public navbar. The editorial Campus Board label, page
title and description, live-count card, search introduction, and result kicker
then restated the same route and inventory context before users reached the
listings. Its filter row also required a visible Search action even though
keyword input and select changes already refreshed the results live.

Correction:
Removed the duplicate in-page view rail, editorial hero, count card, search
introduction, and result kicker. The route identity remains available through
the document title and a visually hidden `h1`, while the visible page begins
with one bordered, softly rectangular search-and-filter card. Search now has a
clear icon-led field; Category, Condition, Price, and Sort by retain immediate
application; and Enter remains the non-JavaScript submit path. Price presets
map to the existing minimum/maximum-price filtering path. Mobile keeps Search
visible and moves the remaining controls into an inline Filters disclosure with
an active count. Live filtering cancels stale requests, marks results busy, and
uses a quiet progress line inside the filter boundary. Populated results use
one direct count with removable active facets. Zero results omit the count and
let the empty state carry the message with one relevant recovery action.
Result refreshes remain available through a polite live region. The public
header now carries stable site destinations—Browse Listings, How It Works,
Safety, and Support—while the footer Board group owns Latest Listings, Up to
$25, Like New, and Start Selling as secondary discovery shortcuts.
The four filter selects reuse the shared Bootstrap `form-select` chevron at the
standard trailing inset; marketplace page CSS no longer replaces that icon with
an immovable browser-native arrow. Removed the page's light-only Graphite text,
Graphite-mixed borders, and translucent-white surfaces in favour of the semantic
dark-theme surface, text, control, and border tokens. Dark public chrome now
uses the documented darkest header surface and footer links retain muted
hierarchy instead of turning every link into primary text.

Rule updated:
The public header owns stable site-level navigation; the footer Board group owns
secondary listing-view presets. The listing index starts with one live
search-and-filter surface and avoids explanatory or inventory layers that repeat
what the controls and results already communicate. Keep one direct count for
populated results and one empty-state message for zero results. Keep Search
exposed on mobile, collapse only the secondary filters inline, and use quiet
cancellable refresh feedback while preserving the existing GET routes, legacy
price queries, presets, and pagination. Native selects inherit the shared
form-control chevron instead of recreating or suppressing it locally. Every
public dark-theme surface and text role must resolve through the semantic token
ladder rather than light-only fixed palette values.

Files affected:
`views/listings/index.ejs`, `views/partials/pagination.ejs`,
`src/interfaces/web/view-models/listingBrowseViewModel.js`,
`public/css/pages/marketplace.css`, `public/css/pages/responsive.css`,
`public/css/tokens.css`, `public/css/layout/nav.css`,
`public/css/ux-rebuild.css`, `docs/THEME-SYSTEM.md`,
`views/partials/nav.ejs`, `views/partials/landing-footer.ejs`,
`test/interfaces/listingBrowseViewModel.test.js`, `DESIGN.md`,
`.interface-design/system.md`, and `DESIGN_DRIFT_LOG.md`.
