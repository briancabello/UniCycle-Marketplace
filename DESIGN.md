# UniCycle Design System

Date: 2026-07-07

## 1. Product and Design Intent

UniCycle helps students list unused campus items, browse affordable finds, message sellers, and complete local handoffs. Admins use the same product to moderate listings, categories, users, and support requests.

The design must prioritize:

- Trust and accountability in student-to-student exchanges.
- Fast browsing and clear item comparison.
- Low-friction listing creation.
- Visible moderation status.
- Accessible forms, navigation, and feedback.

The design must avoid:

- Generic SaaS dashboard styling.
- Decorative gradients, glows, and glassmorphism.
- Marketplace screens that hide item details behind visual polish.
- Admin screens that feel like marketing pages.
- New visual patterns that are not documented.

## 2. Brand Personality

- Friendly, not childish.
- Campus-rooted, not generic ecommerce.
- Practical, not plain.
- Accountable, not intimidating.
- Expressive in public pages, not chaotic.
- Efficient in portal pages, not visually dense.
- Refined through restraint, not decorative effects.

## 3. Visual Direction

Alignment:

- Public pages may use large editorial compositions, but section content remains structured and readable.
- Portal pages use left-aligned content, compact headers, and clear row/card grouping.

Interface density:

- Public discovery pages can be spacious.
- Authenticated workflow pages should be denser and task-led.

Surface treatment:

- Use flat borders and subtle surface shifts.
- Portal screens use no shadows.
- Public board cards may use posted-paper cues only when the metaphor is explicit.

Content hierarchy:

- One clear page title per screen.
- One dominant action per page section.
- Status, price, listing title, and next action outrank decoration.

Accent strategy:

- Tuscan Sun is the primary brand/action accent.
- Glaucous is secondary information.
- Danger, warning, success, and info colors are semantic, not decorative.

Borders and corners:

- Borders separate surfaces.
- Every rectangular control, card, panel, modal, menu, badge, and composed surface uses `--UC-RADIUS-SM`.
- `0` is reserved for intentional square resets. `50%` and `--UC-RADIUS-PILL` are restricted to genuine circles, dots, avatars, scrollbar thumbs, and slider geometry.

## 4. Core Design Principles

1. Clarity before decoration.
   Every visual treatment must help a student browse, sell, message, or moderate.

2. Workflow before novelty.
   Portal screens should optimize decisions and actions, not visual drama.

3. Public board, portal desk.
   Public pages may use paper, tape, pins, and oversized type. Portal pages stay flat, compact, and operational.

4. Semantic color before decorative color.
   Colors must map to action, status, hierarchy, or brand identity.

5. Borders before shadows.
   Use borders and surface shifts for hierarchy. Shadows are prohibited in portal screens.

6. Reuse before variation.
   Use existing tokens and components before adding another class, style, or variant.

7. Accessible by default.
   Focus, labels, contrast, keyboard paths, and non-color indicators are required.

8. Mobile behavior is designed.
   Mobile layouts must reorder and stack by content priority, not merely shrink desktop grids.

## 5. Explicit Anti-Patterns

- Do not add gradients unless approved for a named public pattern block.
- Do not add glow effects.
- Do not use glassmorphism or blurred floating cards.
- Do not use pill-shaped buttons by default.
- Do not place every workflow section inside a card.
- Do not use shadows as the default separation method.
- Do not introduce arbitrary colors.
- Do not create a new component variant when an existing variant works.
- Do not use decorative icons that communicate no meaning.
- Do not center large amounts of workflow content.
- Do not hide important actions only on hover.
- Do not add animation without a functional purpose.
- Do not use placeholder marketing language in product screens.
- Do not create oversized heroes in authenticated workflow pages.
- Do not edit routes, form names, auth behavior, or data shapes for visual cleanup.

## 6. Colour Tokens

Use tokens from `public/css/tokens.css`.

Core semantic tokens:

- `--UC-BG-BODY`: page background.
- `--UC-BG-CARD`: standard panel/card surface.
- `--UC-BG-ELEVATED`: input, modal, dropdown, and inset surface.
- `--UC-SURFACE`: quiet grouped surface.
- `--UC-SURFACE-2`: stronger grouped surface or hover surface.
- `--UC-TEXT-MAIN`: primary text.
- `--UC-TEXT-MUTED`: supporting text.
- `--UC-TEXT-SOFT`: metadata, placeholders, disabled hints.
- `--UC-BORDER`: standard border.
- `--UC-BORDER-STRONG`: selected, hover, or emphasized border.
- `--UC-PRIMARY`: primary action and brand accent.
- `--UC-PRIMARY-DARK`: primary accent text.
- `--UC-ACCENT`: secondary information accent.
- `--UC-ACCENT-STRONG`: higher-contrast hover/focus accent for quiet blue text actions without underlines.
- `--UC-SUCCESS`: success/approved/active state.
- `--UC-WARNING`: pending/caution state.
- `--UC-DANGER`: error/reject/destructive state.
- `--UC-INFO`: informational state.
- `--UC-FOCUS-RING`: keyboard focus outline.
- `--UC-BAND-BG`: dark band surfaces (trust rail, steps band, note cards); flips to a deeper graphite in dark theme.
- `--UC-NAV-ACTIVE-BG` / `--UC-NAV-ACTIVE-TEXT`: active navigation item pair; inverts between themes.

Interactive states:

- Default: use component background and border tokens.
- Hover: use `--UC-SURFACE-2` or `--UC-BORDER-STRONG`.
- Active: preserve readable text and avoid scale jumps in workflow screens.
- Focus: use `--UC-FOCUS-RING`; do not remove outlines.
- Disabled: use `--UC-CONTROL-DISABLED-BG`, `--UC-CONTROL-DISABLED-TEXT`, and reduced opacity.
- Selected: use `--UC-PRIMARY` only when selection needs brand emphasis.
- Destructive: use `--UC-DANGER`.
- Success: use `--UC-SUCCESS`.
- Warning: use `--UC-WARNING`.
- Error: use `--UC-DANGER` plus text explanation.
- Informational: use `--UC-INFO`.

Developers and agents must not introduce arbitrary color values inside components.

## 7. Typography Tokens

- Display: `--UC-TYPE-DISPLAY`, Space Grotesk 700, public heroes only.
- Page title: `--UC-TYPE-PAGE`, Space Grotesk 600–700, route-level titles on public, student, and admin pages.
- Section heading: `--UC-TYPE-SECTION`, Space Grotesk 600–700 for page-level content groups.
- Component heading: `--UC-TYPE-COMPONENT`, DM Sans 600–700 inside cards, panels, dialogs, message threads, and profile sections.
- Body text: `--UC-TYPE-BODY`, DM Sans 400–500.
- Supporting text: `--UC-TYPE-SUPPORT`, DM Sans 400–500.
- Label text: `--UC-TYPE-LABEL`, DM Sans 600–700; uppercase only for compact labels.
- Navigation links: `--UC-TYPE-BUTTON` / 0.95rem, DM Sans 600.
- Metadata: `--UC-TYPE-META`, `--UC-FONT-MONO` 400–700 for temporal data, identifiers, table headers, and operational labels.
- Captions: `--UC-TYPE-CAPTION`.
- Button text: `--UC-TYPE-BUTTON`, 700 weight.
- Input text: normal body scale with 500 weight.
- Error messages: small, 700, danger color.
- Code/monospaced: `--UC-FONT-MONO`.

Temporal typography:

- Dates, clock times, relative times, durations, weekday/date separators, date ranges, and lifecycle timestamps are one cross-project role. They use `--UC-FONT-MONO`, tabular numerals, normal tracking, sentence case, and no forced uppercase on public, student, and admin surfaces.
- Use semantic `<time datetime="…">` whenever the underlying value can provide a valid machine-readable date or time. Use `.uc-temporal` for formatted date strings or durations that cannot carry a valid `datetime` value.
- Use `.uc-temporal-meta` for compact 12px timestamps and `.uc-temporal-group` for 12px medium-weight Today / Yesterday / weekday / full-date group labels. Detail views may retain a larger contextual size, but they do not change family, tracking, or case.
- Do not combine a date or time with a parent’s uppercase operational-label treatment. Wrap the temporal value separately so only the non-temporal label may remain uppercase.
- Run `npm run check:temporal-typography` after changing visible dates, times, durations, relative-time labels, date ranges, temporal utilities, or their templates.

Family ownership:

- `tokens.css` owns `--UC-FONT-BODY`, `--UC-FONT-DISPLAY`, `--UC-FONT-MONO`, the supported weight tokens, and the matching Bootstrap aliases.
- `base.css` owns the default element mapping: `h1`/`h2` use display; `h3`–`h6` use body; `.uc-font-mono` (and legacy `.font-monospace`) maps to the UniCycle mono token; semantic `time`, `.uc-temporal`, `.uc-temporal-meta`, and `.uc-temporal-group` enforce the temporal role.
- Portal navigation links use `var(--UC-FONT-BODY)` to match other workspace elements; only the brand wordmark uses `var(--UC-FONT-DISPLAY)`. Public navigation and the landing footer use the text-only `UniCycle` wordmark with no separate emblem, and the Tuscan Sun period remains proportional at the wordmark's natural `1em` size. Centered public-navigation links and `Log In` share `--UC-FONT-WEIGHT-MEDIUM`; portal semibold navigation rules do not apply to that public group.
- Space Grotesk is loaded at 500, 600, and 700 only. Never request 800, 850, or another synthetic display weight.
- DM Sans is loaded at 400, 500, 600, 700, and 800. Use only those declared values; do not invent 750 or 850.

## 8. Spacing and Sizing

Base unit: `--UC-SPACE-2` equals `0.5rem`.

Use the documented scale:

- `--UC-SPACE-1`: 0.25rem.
- `--UC-SPACE-2`: 0.5rem.
- `--UC-SPACE-3`: 0.75rem.
- `--UC-SPACE-4`: 1rem.
- `--UC-SPACE-5`: 1.5rem.
- `--UC-SPACE-6`: 2rem.
- `--UC-SPACE-7`: 3rem.
- `--UC-SPACE-8`: 4rem.

Rules:

- Page padding: portal pages use 1.5rem mobile and 2.5rem desktop.
- Section spacing: portal sections use 1rem to 1.5rem; public sections use clamp tokens.
- Component gaps: use Bootstrap spacing utilities only when they map to the same scale.
- Form spacing: field groups use 0.75rem to 1rem gaps.
- Button height: standard `--UC-CONTROL-HEIGHT` of 2.75rem.
- Input height: standard `--UC-CONTROL-HEIGHT-LG` of 2.9rem for forms.
- Table density: 0.75rem to 1.15rem cell padding.
- Navigation: portal header 64px, sidebar width 260px desktop.
- Portal sidebar links retain the 44px control-height target while using 0.5rem vertical padding and a token-derived 0.1875rem row gap for compact operational density.
- Modal width: Bootstrap defaults are acceptable unless a specific workflow requires more.
- Touch targets: minimum 44px.
- Main content width: portal non-home content maxes near 1180px; public landing shell maxes 1360px.
- Readable text width: body text near 60 to 70 characters.

Do not add arbitrary spacing values without documenting why.

## 9. Shapes, Borders, and Elevation

Radius — one "softly rounded rectangle" language (updated 2026-07-18):

- `--UC-RADIUS-SM`: 8px — the only rectangular interface radius. Use it for
  buttons, inputs, icon tiles, chips, badges, tags, cards, modals, dropdowns,
  panels, review containers, and composed surfaces.
- `--UC-RADIUS-MD` and `--UC-RADIUS-LG` remain compatibility tokens only. Do not
  use them in `border-radius` declarations.
- `--UC-RADIUS-PILL` (999px): RESTRICTED. Only the theme toggle switch and
  genuinely circular numeric/graphic primitives — notification & message count
  bubbles, avatars, status dots, and circular icon-only action buttons (e.g.
  the card save/bookmark button). NEVER on chips, badges, tags, or CTAs.

  Rationale: chips/badges/tags/CTAs used to be full pills, which read
  inconsistently against the rectangle-based buttons and cards. Unifying them to
  8px gives one shape language. Circular primitives stay round (squaring a count
  bubble or avatar looks broken); the theme toggle stays a pill by explicit
  product decision.

Borders — hairline (updated 2026-07-10):

- Standard width is **0.5px** (hairline) with `--UC-BORDER`, on cards, bordered
  buttons (`btn-uc-subtle` / `btn-uc-outline`), inputs, and container dividers.
- Filled / coloured buttons (`btn-uc-main` approve, `btn-danger` reject) carry
  NO visible border — the fill is the affordance.
- Use `--UC-BORDER-STRONG` for selected or hover states.
- Migration status (2026-07-10): **complete** — every `1px solid` border across
  all 16 `public/css` files is now `0.5px`. Only intentional `1px dashed`
  decoratives remain (polaroid torn-edges, empty-state dashed cards).

Elevation:

- Portal elevation is border-first and mostly shadow-free.
- ONE documented shadow exception: a very light `0 1px 2px` (~12% graphite)
  raises the active segmented-tab pill above its track. Do not spread shadows to
  buttons or cards.
- Public paper effects may use documented paper surfaces and optional paper motion.
- Dropdowns and modals use elevated surfaces, not heavy shadows.
- Header notification action menus open beside their three-dot trigger and remain within the notification row’s vertical footprint. They must not expand the scrollable notification body, introduce horizontal scrolling, or render beneath the footer; use the elevated surface and semantic `0.5px` border without a shadow.
- The portal notification header is one compact `--UC-CONTROL-HEIGHT` row. Center its title and read-all action without adding vertical container padding; the action itself retains the full-height touch target.
- Notification read state is carried by the icon tile, not a separate status dot: unread icons use a soft Tuscan Sun tint mixed into the neutral surface with the calibrated `--UC-PRIMARY-DARK` accent-text foreground, while read icons use the neutral surface with theme-aware main text. Reserve the solid primary fill for primary actions. Full-page and bell-dropdown notification rows remain visually neutral on hover, focus, and menu-open states; highlight only the trailing vertical-ellipsis control with `--UC-PRIMARY-DARK`, without adding a row fill or line.
- Selecting an unread notification must mark it read on the server before redirecting to its destination. Keep already-read notifications as direct links and avoid client-side mark-read/navigation races.
- The full Notifications route uses the portal breadcrumb instead of repeating a visible page title and subtitle. Start with one border-defined Recent Activity panel whose compact header shows total and unread counts and exposes Mark All Read only while unread items exist. Keep updates as rows inside that one surface rather than separate cards or count KPIs. Actor context and semantic relative time share one muted metadata line beneath the message.
- Full-page notification rows use a 44px vertical-ellipsis control for secondary Mark Read and Delete actions. Full-page and bell-row disclosures reuse the same intrinsic content-fit elevated panel with equal insets, a compact `--UC-SPACE-1` icon-to-label gap, label typography, 1.25rem icon alignment, icon-and-label actions, hover/focus feedback, and danger-token Delete treatment. Size each panel from its own longest rendered action before stretching its action rows; a Delete-only menu must shrink independently instead of retaining the two-action width. Do not impose a fixed width that creates false right padding; only contextual positioning differs. Bell-row panels open downward when they fit inside the visible internal notification body and automatically flip upward before their lower edge clips; recalculate placement during internal scrolling and viewport resize. All notification action disclosures form one exclusive group: opening one closes every other row menu, opening the notification bell clears any page-row menu left open, clicking outside closes the active menu, and Escape closes it while returning focus to its trigger. On mobile the open page row reserves enough internal space so the menu never covers the following notification. Page-local mutations return to the active pagination page. The zero-notification state uses the shared dashed portal empty state with exactly one Return to Dashboard action.

## 10. Layout System

Application shell:

- Public pages use `navbar--public`, `app-main--home`, `landing-shell`, and public page CSS.
- Authenticated pages use `portal-layout`, `portal-sidebar`, `portal-header`, and `portal-main`.
- Portal sidebar active links retain their full-row control target but remain transparent, using an inset 3px `--UC-PRIMARY` inline-start rail with a 1px tip radius and bold `--UC-TEXT-MAIN` instead of an inverse or neutral-filled block. Render the rail independently from the rounded link container so its ends remain straight rather than following the container curve. Keep palette yellow on the indicator rather than navigation text so light-theme contrast remains accessible. The active marker communicates location; it never defines the main-content alignment axis.
- Portal sidebar links keep the accessible 44px control height with no additional inter-link gap. Section labels keep a visibly larger top margin so whitespace continues to separate general navigation from grouped student or admin tools.
- **Fixed shell (desktop ≥992px, updated 2026-07-10):** `.portal-layout` is
  `height:100vh; overflow:hidden`. The sidebar and `.portal-header` stay fixed;
  **only `.portal-main` scrolls** (`flex:1; min-height:0; overflow-y:auto`). The
  footer lives inside `.portal-main` so it scrolls with content. Mobile keeps
  normal full-page scroll + offcanvas sidebar. Never let the whole page grow long
  behind a fixed header.
- **Width cap:** `.portal-main-inner` AND `.portal-footer` both cap at
  `--UC-PORTAL-MAX` (1440px) centred, so content and footer edges align on wide
  screens. Any full-bleed content sibling must share this cap.
- **Internal scrolling:** Every non-document scroll container uses the global
  thin scrollbar rule in `utilities.css`, including vertical panes, menus,
  textareas, tables, and horizontal rails. Its track stays transparent and its
  thumb uses `--UC-SCROLLBAR-THUMB`, strengthening to
  `--UC-SCROLLBAR-THUMB-HOVER` on hover. The document scrollbar is excluded,
  and intentional hidden-scrollbar rails retain their explicit override. Theme
  metadata resolves to one active scheme (`light` or `dark`) from
  `data-bs-theme`; never declare `color-scheme: light dark` because the browser
  may render dark native controls inside the light interface.
- **Shared pagination:** Every route using `views/partials/pagination.ejs` shares one unframed `uc-pagination` control with separated 44px soft rectangles, arrow-and-label Previous/Next controls on wider screens, monospaced tabular page numbers, first/last context with quiet ellipses, and an elevated semantic-border current-page state. Disabled directions are non-link spans. Mobile hides direction labels while retaining their accessible names and full targets; below 480px, distant numbers and ellipses hide instead of introducing horizontal scrolling. Do not restore page-specific pagination skins.

Header:

- Public header supports browsing and auth entry.
- Portal header shows workspace context and theme toggle.

Sidebar:

- Desktop: sticky left sidebar.
- Mobile: Bootstrap offcanvas.

Main content:

- Portal pages use compact section headers and task-first layouts.
- `.portal-main` is the full-bleed scroll surface and carries no padding. `.portal-main-inner` exclusively owns page gutters so portal pages do not accumulate the base `main` element padding. Mobile uses a 1.5rem inset. Desktop uses one global `--UC-SPACE-6` (2rem) top ceiling with 2.5rem left, right, and bottom gutters.
- Public pages may use full-width bands with constrained inner content.
- Public Help and Safety pages use the campus desk index pattern: an editorial
  route heading, one clear search or escalation action, border-separated topic
  and article ledgers, and a constrained reading column. The pattern uses
  semantic surfaces, flat borders, mono index labels, and no paper-card motion
  or shadows. Signed-in users still see these routes in the public shell.

Grids:

- Public marketplace cards can use board grids and paper card patterns.
- Portal dashboards use Bootstrap rows only until purpose-built list/table components replace generic card grids.

Full-width exceptions:

- Landing hero, trust rail, board sections, and CTA board.

Detail pages:

- Listing detail pages should preserve image inspection, price, seller context, and action visibility.

Form layouts:

- Labels above fields.
- Two-column only when fields are short and related.
- Stack on mobile.
- Abort actions (Cancel) placed next to commit actions in the form card footer, leaving the page header clean of duplicate actions. These actions must have no icon and be consistently labeled "Cancel".
- Descriptive selections and triggers (such as visibility status or category icons) use compact inline flex rows, thin 0.5px borders, and plain background shifts on selection to prevent vertical layout bloat.
- Focused account-security forms use `.profile-form-shell--narrow` at a `40rem` maximum for both students and admins. Role-specific content may change below the form, but the password surface width does not.

Dashboard layouts:

- Metrics first only when they inform immediate work.
- Moderation queues and listings should favor scanable rows/lists.
- On the Student Dashboard, the portal breadcrumb is the page locator; do not repeat it with a large `My Dashboard` title and subtitle. Keep the single icon-and-label List an Item action in the portal header and omit the nearby duplicate from the student sidebar.
- Student Dashboard KPI and content rows share the same outer content boundary. KPI tracks use `minmax(0, 1fr)` so their content cannot force that row wider than Sales Overview, Seller Activity, Recent Transactions, or Recent Listings.
- At desktop widths, every `.portal-main-inner` begins `--UC-SPACE-6` (2rem) below the portal header so every authenticated page follows one fixed content ceiling aligned with the top of the Dashboard text label. The ceiling does not align to the Dashboard control wrapper and never moves to follow the active sidebar link. When a flash alert exists, the alert takes that aligned first-surface position. Left, right, and bottom padding remain 2.5rem.
- Admin Trust & Support navigation reserves sidebar space for actionable queues only: Support, Reports, and Appeals, subject to the existing role permissions. Use the short Support label, keep positive open-count badges, and expose Moderation History from the Reports page as a secondary action instead of a permanent sidebar row. The Admin Support route uses the portal breadcrumb instead of a repeated visible title, subtitle, or queue label. Begin the route with one compact segmented attention ledger for Needs Review, Urgent, and Unassigned, followed by the filter toolbar and request workspace at the shared `--UC-SPACE-4` rhythm. Those attention counts represent active work only and must exclude resolved, closed, and withdrawn cases.
- Admin Reports and Appeals follow the same flat, breadcrumb-led workspace language while preserving their different jobs. Both use a compact four-segment attention ledger for Needs Review, Urgent, Unassigned, and Overdue, then a queue-specific filter layer and bordered master-detail workspace. Reports retain report-type/context navigation, advanced evidence filters, enforcement controls, and the secondary Moderation History link. Appeals remove report taxonomy and use independent-review language plus the dedicated appeal-decision control. Keep this pattern under admin-specific selectors; shared student case views must not inherit it.
- `.student-dashboard-flow` owns a single `--UC-SPACE-4` vertical gap between the KPI row, analytics row, Needs Attention, Recent Transactions, and Recent Listings. A direct dashboard flash alert uses the same `--UC-SPACE-4` gap before that flow. Top-level dashboard sections do not add separate bottom margins. Recent Listings uses Bootstrap `g-3` so its card gutter matches the dashboard section rhythm; component-internal padding remains unchanged.

## 11. Responsive Behaviour

Breakpoints follow Bootstrap conventions:

- Small: below 576px.
- Medium: below 768px.
- Large/tablet: below 992px.
- Desktop: 992px and above.

Rules:

- Mobile-first behavior must stack by content priority.
- Sidebar collapses to offcanvas below 992px.
- Public board grids collapse from multi-column to two-column and then one-column.
- Tables should use responsive wrappers rather than squeezed columns.
- Forms stack on mobile.
- Modals must fit mobile viewport and keep actions reachable.
- Drawers/offcanvas must trap focus through Bootstrap behavior.
- Touch targets stay at least 44px.
- Do not hide primary actions on mobile.
- Decorative public elements may be simplified or removed on mobile if content remains clear.

## 12. Navigation Patterns

Primary navigation:

- Public header: Browse Listings, How It Works, Safety, Support, plus Log In and Start Selling actions.
- Portal sidebar: Dashboard, Marketplace, My Listings, Messages, admin links, Profile Settings.
- Student Dashboard and My Listings header action: List an Item. Saved Items and Student Messages header action: Browse Marketplace. Student Support header action: New Request.

Secondary navigation:

- Footer Board links own the secondary marketplace shortcuts: Browse Listings, Latest Listings, Up to $25, Like New, and Start Selling. Do not repeat that preset set as an in-page listing-view rail.
- Dropdowns are allowed for profile/account and category actions.

Breadcrumbs:

- Portal header uses compact workspace breadcrumb text.

Tabs — segmented control (updated 2026-07-10):

- `.nav-tabs` is styled as a compact segmented control (NOT Bootstrap's blue
  underline tabs): no track background/border; each tab is a softly-rounded
  rectangle (`--UC-RADIUS-SM`); the active tab is a raised white pill
  (`--UC-BG-CARD` + the one sanctioned light shadow `0 1px 2px`); inactive tabs
  are transparent. Label weight is 600.
- The tab may carry a **count badge** (`badge-pill badge-soft-warning`): default
  `.badge-pill` size (do NOT shrink it inside tabs — a shorter badge makes the
  8px radius read as an oval). On the active tab the badge is full colour; on
  inactive tabs it is muted (`--UC-SURFACE-2` fill).
- `.nav-tabs .nav-link` is `display: inline-flex` with a fixed `line-height` so a
  `<button>` (client-side toggle, e.g. Approvals Listings/Categories) and an
  `<a>` (server-side filter link, e.g. My Listings status tabs) render pixel-
  identically. Choose the element by behaviour: **button** when it toggles
  already-loaded panes; **link with a query string** (`?status=…`) when it
  re-queries the server for a filtered subset (bookmarkable, back-button-safe).

Filters and sort controls (My Listings pattern):

- The workspace breadcrumb is the My Listings page locator. Do not repeat it with a large title, a `Managing N listings` subtitle, or a second page-level List an Item button. Show the single icon-and-label List an Item action in the portal header and keep totals in the status-tab badges. The route starts on the global portal content ceiling and keeps one `--UC-SPACE-4` gap between its toolbar and listing grid. Its status-tab frame removes only the inherited top inset so the visible active tab, rather than the invisible frame edge, sits on that ceiling.
- A management list uses a single toolbar row: **filter tabs on the left**
  (status segmented control with count badges) + **sort on the right**. No
  separate filter form, no "Apply" button.
- Sort is an inline dropdown, NOT a native `<select>` (a select sizes to its
  longest option, leaving a gap on short values). Markup: a borderless
  `.uc-sort-toggle` button reading `Sort by <value> ⌄` where the chevron always
  sits next to the value; the menu items are links that preserve the active
  filter. Selected menu item uses the brand tint (`.dropdown-item.active` →
  `--UC-PRIMARY` 16%), never Bootstrap blue.
- Result counts live in the My Listings status-tab badges, including the total
  on All. Do not repeat them in a page-header subtitle or standalone footer.
- Do not add search/filters to lightweight personal lists (e.g. Saved Items) —
  controls are justified by the data model, not by cross-page symmetry.
- Saved Items uses its breadcrumb as the page locator; omit the repeated title and saved-count subtitle. Place Browse Marketplace in the portal header. Render populated results in the 1rem-gap `.saved-listing-grid` so card edges align directly with the shared content boundary rather than inheriting Bootstrap row offsets. The grid follows the My Listings density: four equal columns at `xl`, three at `lg`, two at `md`, and one below `md`.

Admin register variant (Manage Users and Categories pattern, updated 2026-07-11):

- The portal breadcrumb is the visible route locator. Keep one visually hidden
  semantic `h1`, remove repeated title/count headers, and place the collection's
  primary creation action in the portal header.
- Search, filters, and sort form one background-free control rail that uses the
  full content width. The table and pagination share the bordered register
  surface below it; do not wrap the control rail in a second card.
- Manage Users search remains an explicit server-side GET form with a
  focus-preserving live enhancement and no visible Search button. Enter and the
  no-JavaScript fallback still produce a bookmarkable query. Preserve active
  Role, Status, and Sort values as hidden fields and keep the result count in an
  `aria-live` visually hidden status.
- Role, Status, and Sort share the same borderless `.uc-sort-toggle` treatment.
  Their link-based dropdowns apply immediately, preserve the other query values,
  and use the shared compact menu/option contract with medium inactive labels
  and a semibold selected label. There is no shared Apply button.
- Merge only data that answers the same question: Access owns role + account
  status. Contact stays email-only, Joined keeps its own date column, and
  Listings shows one total count. Do not repeat the column meaning beneath the
  number or introduce an `Active / Total` fraction unless an admin workflow
  demonstrably needs both values. Center the Listings header and numeric cells
  so short counts scan as one stable vertical measure.
- Lightweight registers do not inherit controls merely for visual symmetry.
  Categories uses one background-free rail with live search at left and two
  operational controls at right: Status (All statuses, Active, Inactive) and
  Sort by (Name A–Z, Most Listings, Newest). Name A–Z remains the default and
  matches repository order. Search, filter, and sort apply immediately to the
  rendered Administrator rows with no Search, Apply, or Reset button and no
  route-query contract.
- Manage Users quick Role and Status commands require an impact-specific
  confirmation before the existing POST. Create/Edit use one centered surface
  arranged like profile settings: Profile Information, Access &
  Permissions, Address, and Security each pair concise context with their field
  group. Keep one final action footer rather than forcing administrators through
  Next/Previous steps. Edit keeps Save Changes disabled until a serialized
  editable value differs from its rendered state.
- Categories is an Administrator-managed taxonomy, not a moderation queue. The
  portal breadcrumb is its visible page locator; do not repeat a Categories
  heading or management subtitle inside the route. Add Category belongs in the
  portal header. The register exposes Active and Inactive product language plus
  direct View, Edit, Activate/Deactivate, and Delete actions. Active and Inactive
  are the complete persisted lifecycle. The complete row opens category details
  for efficient pointer navigation, while the category identity remains a real
  link and the action cell stops row navigation. Do not restore Proposed records, review
  flags, proposal counts, or Approve/Reject category actions. Administrator
  category empty states never expose List an Item; an inactive category may expose
  Activate Category instead.
- Category activation and deactivation are reversible but marketplace-impacting
  commands, so every explicit status action opens the shared centered static
  confirmation modal before the existing status POST. Edit Category applies the
  same confirmation when Save Changes includes a real status transition.
  Activation uses the primary commit style; deactivation uses the destructive
  commit style and states that existing approved listings remain available.
- Add Category and Edit Category use the portal breadcrumb as their visible
  route locator and one centered border-defined Category Details surface. The
  icon and primary fields share a compact responsive row, status choices use
  semantic radio tiles, and the action footer uses a 0.5px top separator. Do not
  restore repeated route headings, arbitrary inline sticky offsets, shadows, or
  decorative icon-picker motion. Edit disables Save Changes until a field truly
  differs from the rendered form state.
- Four or more row actions use a named `⋮` menu. The button remains 44px,
  carries `aria-label="Actions for <name>"`, and uses fixed Popper positioning
  when the table is inside `.table-responsive`.
- Persistent portal navigation replaces a generic Back button on collection
  pages. Back navigation remains required for detail, create, and edit flows.
- Route titles are semantic `<h1>` elements styled with the compact page-title
  role (`class="h2"` where needed to preserve the existing visual scale).
- Register typography is fixed by role: Space Grotesk (`--UC-FONT-DISPLAY`) for
  the route title; DM Sans (`--UC-FONT-BODY`) for controls, identity, status,
  and menu labels; the system monospace stack (`--UC-FONT-MONO`: ui-monospace,
  SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, monospace) for
  uppercase table headers, counts, and dates. Numeric cells use tabular figures.

Back navigation:

- Detail, create, and edit pages should include a clear return path.
- Portal collection/index pages should not duplicate the sidebar with a generic
  Back button.

Active states:

- Use background or underline plus text color, not color alone.

Mobile navigation:

- Public nav collapses into Bootstrap collapse.
- Portal nav uses offcanvas sidebar.

## 13. Component Specifications

Buttons:

- Purpose: trigger actions or navigate to clear destinations.
- Variants: `.btn-uc-main`, `.btn-uc-subtle`, `.btn-uc-outline`, `.btn-danger`.
- Height: standard `--UC-CONTROL-HEIGHT` of 2.75rem.
- Radius: `--UC-RADIUS-SM`.
- Typography: unified font size (`var(--UC-TYPE-BUTTON)` / 0.95rem) and font weight (`var(--UC-FONT-WEIGHT-BOLD)` / 700) for standard and small (`.btn-sm`) buttons.
- States: default, hover, focus, active, disabled.
- `.btn` is `inline-flex` centred with a fixed line-height so a `<button>` and an
  `<a>` render identically. Choose the element by behaviour (button = action /
  client-side toggle; link = navigation / server-filtered subset).
- Prohibited: arbitrary gradient buttons, generic shadow buttons, pill buttons except documented exceptions.

Moderation / queue lists (added 2026-07-10):

- One card per section (`.ux-card.admin-queue` + `.list-group-flush`), NOT a
  separate card per item. Dividers are TOP borders (no bottom borders) so a
  trailing hidden modal can't orphan a border on the last row.
- Row = title + New/Edit badge · "owner • $price" · timestamp
  ("Listed <date>" / "Edit requested <date>"). No photo count, no category
  (category lives in the detail pane). Same anatomy in the dashboard queue and
  the Approvals side-queue.
- Capped height + internal scroll (`max-height:60vh; overflow-y:auto`) with a
  thin, transparent-track scrollbar. Row ⋮ menus use a `fixed` Popper strategy to
  escape the scroll clip.
- Section-head count badge: "N items" in the `status-pending` chip (consistent
  wording + colour across sections).

Seller identity card (added 2026-07-10):

- Shared by the New-submission Approvals review and the public listing detail. Layout:
  avatar (left) · name · "Member since <date>" · optional neutral "Campus email"
  metadata · SELLER tag (right). The full email address remains private.
- In Admin Listing Approvals, render this identity only for New submissions and
  never repeat it beneath Current Version or Requested Changes. Reuse the listing-
  detail Seller Info composition directly: `ux-card p-3`, the shared user-avatar
  partial, bold truncated name, full-month member date, and trailing SELLER label.
  Do not maintain an Approval-specific seller container or avatar variant.
- "Campus email" means only that the stored address is well formed and ends in
  `.edu`; it is not an ownership-verification claim. `@campus.local`, arbitrary
  company domains, and other non-`.edu` addresses receive no label. Never render
  a verified check or use "verified" wording until a persisted email-ownership
  verification workflow exists.
- The public detail shows the real name by deliberate product decision.

Price display (added 2026-07-10):

- Asking price gold (`--UC-TEXT-PRIMARY`); retail muted + strikethrough; discount
  a green `badge-soft-success` pill reading **"X% off"** — one wording everywhere.
- Sold cards keep the original retail comparison and discount. When an actual
  sale price is tracked, it becomes the primary amount and a different asking
  price appears as quiet `Asked $X` context. Legacy sold records keep their
  asking price without inventing an actual sale value. The Sold status chip is
  the only sold-state label on the card.
- Status chips placed over listing media use the opaque `status-chip--media`
  treatment so Active, Sold, Pending, Draft, and Rejected remain legible over
  photos in both themes. Media status chips are borderless; their solid fill and
  text supply the complete boundary and state contrast.

Dashboard stat cards / KPIs (added 2026-07-10):

- Reusable partial `views/partials/admin-stat-card.ejs` + `.stat-card*` CSS. Used
  by the admin dashboard and all four Student Dashboard KPI cards.
- Layout is horizontal: text block (left) — label on top, value + change/action
  beneath — and a **solid colour icon tile on the right**. NO gradients/neon
  (solid brand colours only: gold `--UC-PRIMARY` for `attention`, glaucous
  `--UC-GLAUCOUS` for `positive`, muted for `neutral`).
- Flat + compact: `--UC-RADIUS-SM`, 0.5px border, NO shadows, NO card motion
  (hover = border-colour change only), content-driven height, tabular numerals,
  value ≈1.65rem. Grid is 4/2/1 responsive (`.stat-card-grid`).
- Variants: `attention` (warm — action required, uses a "Review →" text action),
  `positive` (growth — cool tile + a "+N This Week" change), `neutral`. Status is
  never colour-only (the text carries it).
- **KPIs carry unique numbers only.** Pending/actionable work belongs in the
  queues + the notification bell, NOT duplicated as KPI cards; the KPI row is the
  operational backlog snapshot (Pending Approvals, Open Reports, Open Appeals, and
  Unresolved Support on admin; Active Listings, Unread Messages, Items Sold, and Saved
  Items on the Student Dashboard). The Unread Messages card deliberately mirrors
  the sidebar badge because both are navigation surfaces backed by one global
  unread count; it links to Messages and has no delta or metadata line.
- **No charts/sparklines on KPI cards.** A KPI card answers "how many"; trends
  live on the Analytics page (`/admin/stats`, which has the `.trend-bars`
  pattern). Keep the cards to number + delta.
- The Admin Dashboard uses `Admin Dashboard` in the portal breadcrumb and keeps
  only a visually hidden `h1`; do not restore a second title/subtitle block.
  `.admin-dashboard-flow` owns one `--UC-SPACE-4` gap between the shrink-safe KPI
  row and the moderation surface. The KPI row consists of task-led queues:
  Pending Approvals, Open Reports, Open Appeals, and Unresolved Support.
  Marketplace-health reference metrics (Total Users, Active Listings, Items Sold,
  and Total Listings) live exclusively on the Analytics page rather than being
  duplicated as dashboard KPIs.
- Admin Dashboard moderation uses one border-defined panel. Its compact header
  owns the queue title, supporting copy, and text-only View all link matching the
  Student Dashboard section pattern; queue rows keep the
  3rem thumbnail/copy rhythm with the New/Edit chip on the far-right copy track;
  and the 30-day approved/rejected outcome summary is the panel footer. Do not
  separate those three regions into detached cards or strips.
- Student KPI deltas come from durable listing status/activity events, never
  `updated_at` approximations. Student cards stop after the value and optional
  event-backed delta; they do not include a second metadata line.
- Potential Earnings and Recorded Sales live in a separate Sales Overview panel.
  Its SVG donut compares the two truthful values as tracked marketplace value;
  it is not progress toward a goal and requires no chart dependency. Potential
  value uses Tuscan Sun and finalized recorded value uses Glaucous blue in both
  the donut and its matching legend indicator. The left-to-right donut order
  matches the top-to-bottom metric order: Potential first, Recorded second.
- Student seller trends use one dedicated **Seller Activity** panel beneath the
  KPI row. On standard desktop widths, Sales Overview and Seller Activity use a
  45% / 55% grid; at `xl` and above the split becomes 44% / 56%. The panels
  stack at tablet widths and below. Seller Activity shows compact proportional
  horizontal bars for listing views, saves, inquiries, and completed sales. All
  four use Glaucous blue and one selected-period maximum, so identical totals
  produce identical widths. Each inline label/total sits 0.75rem from a shared
  track capped at 28rem. The intrinsic-width period dropdown shows concrete
  sentence-case mono date ranges for windows of up to 7, 14, and 28 days. Available
  history begins at the seller's first listing and date ranges include the year;
  do not repeat the range below the control. Do not move these charts into cards.
- A completed sale records the actual agreed price, Paid/Pending state, and
  approved payment method through the shared Mark as Sold modal. `Other`
  requires a short seller-entered method. Message-thread participants may be
  offered as buyer candidates, but buyer selection remains explicit and
  optional for off-platform sales. Sales Overview remains macro-only. Up to
  three accurately tracked records appear in **Recent Transactions** with the
  listing's primary-image thumbnail, sale identity/date, buyer/payment metadata,
  and payout. Reuse the Moderation Queue's shared 3rem queue-thumbnail wrapper,
  cover crop, semantic hairline border, small radius, and image-icon fallback.
  Legacy unknowns are labelled
  as not recorded. Never infer the buyer, present a listing ID as an order ID, or
  call the listing page a receipt/invoice.
- The Student Dashboard listing area shows **Recent listings** only and excludes
  Drafts. A quiet unfinished-listing reminder above analytics handles both a
  locally saved form and persisted listing drafts without duplicating the My
  Listings register. A zero-result Recent listings state stays inline using the
  shared `.ux-card--empty` structure and may link to the seller's drafts. Drafts
  do not appear in Needs Attention or the notification bell; rejected listings
  remain in Needs Attention because they require corrective action.
- Seller performance belongs on the Student Dashboard. Profile Settings stays
  focused on identity, contact information, photo management, and account
  controls; do not duplicate dashboard KPI cards there.
- Use **Saved Items** as the visible feature name and **Save for later** as the
  listing action. The familiar Bootstrap bookmark is the control metaphor; do
  not rename the feature Favorites or expose repository-oriented terminology.
- Compact seller listing cards use **Edit** for every editable status; do not mix
  Edit and Edit Listing across repeated card footers. Active cards may pair Edit
  with the important **Mark as Sold** action. The paired card actions use
  `.seller-listing-card-actions`: preserve the standard 44px control height and
  button typography, but use `--UC-SPACE-1` inline padding and icon gap so both
  visible labels remain on one line in the four-column seller grid. Do not reduce
  the global button scale to solve this compact-card constraint. Detail and form
  page titles may use Edit Listing because they name the full workflow.
  The shared modal uses the standard icon + title + supporting name header,
  dividers, Cancel-first footer, and an icon + visible-text commit button.

Links:

- Purpose: navigation or low-emphasis action.
- Use visible underline or bottom rule on hover/focus for public board links.
- Hero text links retain a 44px anchor target while applying that bottom rule to a shrink-wrapped `.hero-text-link-label`; never anchor the visible rule to the bottom of the full hit target, which creates an oversized vertical gap below the text.
- Do not use vague link labels.

Inputs and textareas:

- Purpose: collect explicit user data.
- Labels are required.
- Placeholder text is an example only.
- Background: `--UC-BG-ELEVATED`.
- Focus: border plus visible focus ring.

Select controls:

- Use native selects unless a workflow truly needs custom behavior.
- Keep labels visible.

Checkboxes/radios:

- Use clear label text and minimum touch target.
- Category radio cards may use `category-select-btn`.

Switches:

- Only use for binary settings where on/off is obvious.

Search fields:

- Every authenticated portal search uses the shared `uc-search-control uc-compact-search` component from `public/css/components/forms.css`: 44px height, zero block input padding, `1.2` line-height, unboxed leading icon, semantic control surface and border, and `--UC-RADIUS-SM`. Page CSS may size the wrapper in its layout but must not recreate or override the inner control geometry.
- Label as search and keep a clear/reset action visible when a client-side filter is active. Public marketplace and Help Centre discovery forms may retain their documented public composition, but their rectangular corners still use `--UC-RADIUS-SM`.

Cards:

- Purpose: group related content.
- Portal cards are flat panels.
- Public paper cards are allowed only in board contexts.
- Do not nest cards inside cards.

Tables:

- Purpose: dense operational data.
- Header labels use metadata style.
- Hover row background uses surface token.

Lists:

- Use lists for repeated operational items when cards add too much visual weight.

Tabs:

- Use for sibling views within the same workflow.
- Active state must be clear without color alone.

Badges and status indicators:

- Radius may be pill.
- Text label is required.
- Use semantic status tokens.

Alerts and toasts:

- Alerts must state what happened and what to do next.
- Success messages should be calm, no exclamation marks.

Modals and dialogs:

- Use for confirmation, rejection reason, or focused interruptive tasks.
- Keep title, body, close button, and action order clear.
- Listing rejection uses the shared partial `views/partials/reject-modal.ejs`; the reason field is required.

Moderation triage (split-pane):

- Listing Approvals uses the portal breadcrumb as its page locator and keeps only a visually hidden `h1`; do not restore the obsolete `Pending Approvals` heading or category-tab navigation.
- The split-pane workspace is the first route surface. Queue and Detail live inside one shared border-defined workspace with a single internal divider, matching the Support case workspace rather than presenting two detached cards. On desktop, Listing Approvals uses the same remaining-viewport height contract as Student Support: subtract the 64px portal header, `--UC-SPACE-6` top gutter, and 2.5rem bottom gutter, retain a 42rem minimum, and let both panes scroll internally when needed. Preserve `height: 100%` and `min-height: 0` through the workspace grid, queue/detail children, tab content, active pane, and review surface; without this shrink chain the content expands behind the workspace clip instead of activating the pane scrollbar. The decision bar follows the review content with one `--UC-SPACE-4` gap, giving the New-review Seller/Member block and the edit comparison the same predictable distance to Preview, Reject, and Approve instead of a variable flexible void. Tablet and mobile return to automatic page height while keeping a 42rem review-detail minimum. The queue begins with a compact search field and one 44px filter disclosure. Student Support and Listing Approvals share `uc-search-control uc-compact-search`, `uc-compact-filter-toggle`, `uc-compact-filter-menu`, and `uc-compact-filter-option`: one inset search surface with an unboxed icon, no internal seam, zero block input padding, the shared Bootstrap elevated dropdown, and standard compact `.dropdown-item` spacing/active tint. Do not add an internal heading, page-specific panel padding, active rail, or forced 44px option rows. Unselected filter labels use the medium `500` control weight and only the selected option advances to semibold `600`. All/New/Edits retain only the layout required to place the existing `badge-pill badge-soft-warning` live count at the trailing edge; the menu does not opt into the operational `.uc-action-menu` contract. The funnel gains the standard active-filter dot when New or Edits is selected. Do not repeat the same total in a Pending badge, visible queue heading, tab rail, or separate KPI-card row. The queue controls and rows share the Support list pane's `--UC-SPACE-4` horizontal inset; the control header uses `--UC-SPACE-3` vertically.
- Admin listing review uses a vertical queue list (left) plus a review detail pane (right).
- The queue and detail panes share the same top edge and 68px header band: a 44px content track with `--UC-WORKSPACE-HEADER-PADDING-BLOCK` above and below. Queue-item and detail titles use 1rem DM Sans semibold; their supporting lines use the 0.9rem DM Sans regular role with muted text. New/Edit chips occupy a fixed far-right track in both queue rows and the detail header so title length never moves them. Long detail metadata truncates instead of increasing the header height.
- Queue rows are Bootstrap list-tabs (`data-bs-toggle="list"`) so arrow keys and tab/tabpanel ARIA work without custom JS.
- Queue rows are divider-free with a `--UC-SPACE-1` inter-row gap. Active rows use the quiet `--UC-SURFACE-2` shift without an additional decorative rail or shadow.
- The detail pane is the review surface: descriptions are shown in full, never clamped.
- Styles live in `public/css/pages/admin.css` (`.triage-list`, `.triage-detail`).
- Queue listing thumbnails must be sized at `3rem` square (via `.listing-thumb--queue-wrap` and `.listing-thumb--queue`) with fallback icons scaled to `1.1rem` to align perfectly with the two lines of metadata text. Listing moderation queue items use the matching `3rem` locked height and two-line text block. The Administrator Categories register uses its documented compact icon-leading identity cell instead of a proposal-card queue. Listing creation dates are displayed in the review detail pane header.

Moderation diff panels:

- Edit reviews open in a Changes only comparison that lists only changed fields in Previous and Updated columns. The labelled switch reveals the established full `.diff-panel--current` and `.diff-panel--pending` comparison when complete listing context is needed.
- Because the full versions are stacked, switching to full context moves the internal detail pane directly to Requested Changes. Current Version remains immediately above through the same internal scroll, and switching back returns to the compact Previous/Updated comparison.
- Listing moderation decisions are atomic. Changes only is an inspection aid, not a field-selection form: Approve publishes the complete pending request, while Reject discards the complete pending request and preserves the current public listing. Do not add per-field approval or rejection checkboxes without a separately approved partial-moderation workflow across the application, persistence, notification, and seller-resubmission contracts.
- An edit request with no actual field differences opens in full-detail mode with its Changes only switch, Reject action, and Approve submission disabled. The application use case must also refuse direct no-op moderation requests with `NO_PENDING_CHANGES`.
- Full context uses two separate stacked disclosures with one `--UC-SPACE-3` gap: Current Version above Requested Changes. Each native `<details>` section starts open, uses a 44px Title Case summary with the normal `--UC-SPACE-4` panel inset and a trailing chevron; summary headings are not indented to the media or content column. Do not add redundant summary subtitles or unchanged-state labels. Each expanded body mirrors the New-review composition: large proportional media on the left, then title, prominent asking price, struck retail price and discount when applicable, a two-by-two icon fact grid for Category/Condition/Meetup/Retail, and a labelled Description block on the right. Version images follow the Admin-review rule: `width: 100%`, `height: auto`, `object-fit: contain`, and `max-height: 500px`; only the missing-image fallback reserves a fixed frame height. Description has no decorative separator. Bodies stay neutral; only the requested summary receives a restrained Tuscan Sun tint, while actual changed values carry the semantic accent. When no replacement photo was submitted, quietly reuse the current photo. Seller/Member is invariant and must not be repeated beneath the edit comparison. The fixed-height detail pane scrolls internally through the global `utilities.css` scrollbar treatment when expanded content exceeds the available workspace; do not add page-specific scrollbar styling, full warning washes, narrow side-by-side version columns, or custom collapse JavaScript.
- Changed fields inside the pending panel use `.diff-changed` (`--UC-PRIMARY-DARK`, weight 700), never `text-warning`.

Student listing edits:

- A student's Edit Listing form keeps Save Changes disabled until at least one normalized listing field differs from the rendered listing. Whitespace-only text edits and numerically equivalent price formatting do not count as changes.
- Keep one quiet, inline instruction beside the action explaining how to enable Save Changes while the normalized form is unchanged; hide it once changes exist because the enabled primary button is the visible readiness signal. An assistive live announcement may remain visually hidden. Do not use a modal for the unchanged state. The application use case must enforce the same rule with `NO_LISTING_CHANGES`, and the controller returns that fallback to the edit route rather than creating an Admin approval item.
- List an Item and Edit Listing share one centered, flat, border-defined student form surface with a compact header, `--UC-SPACE-5` desktop inset, 0.5px semantic separators, `--UC-RADIUS-SM`, and no shadows or borrowed Administrator form classes.
- List an Item is a deliberate three-step flow: Category, Item details, then Pricing and preview. Choosing a category selects it but never auto-advances; the labelled Next action owns progression. Preserve the Marketplace-card preview in the final step and save the listing as a draft before the existing photo workflow.
- A meaningful, unsubmitted List an Item form is recoverable from one user-scoped local record on that browser/device. Returning to the form requires an explicit Continue or Discard decision; never silently restore another account's data. Keep recovery through validation or network failure and clear it only after the listing is persisted and the photo step opens successfully.
- A persisted `Draft` is a real listing waiting for photos, not the same object as the local unfinished form. My Listings is its management home and provides Continue and confirmation-backed Delete actions. Students may keep multiple persisted drafts and start another item at any time.
- Listing price input groups render as one control: the group owns the 0.5px outer border and small radius, the currency addon and input do not draw competing outer borders, and one 0.5px separator remains between them. Validation moves the danger color to that single outline and separator; it must not create doubled edges or an open join.
- Manage Photos reuses the same Student listing-form surface and settings-section rhythm. Show one five-slot listing-photo rail so capacity, the primary Marketplace thumbnail, and any photos awaiting review are immediately clear; pair it with a compact solid-border drop target, selected-photo previews, and quiet checklist guidance. Do not use a giant dashed drop zone, warning-wash tips card, inline style attributes, or duplicate top and footer Back actions.
- Drafts with existing photos may submit those photos without selecting another file. Selecting new Draft photos changes the primary action to an explicit upload-and-submit label. Photos added to an Active or Sold listing are private pending changes: label them Awaiting review in Manage Photos, count them against the five-photo capacity, and submit them to Listing Approvals while the current approved photos remain public. Administrators must be able to inspect every new photo; approval promotes the complete pending set, while rejection removes the pending records and stored files without changing the approved gallery. Pending photos may be removed immediately, but the final approved public photo cannot be removed until a replacement has been approved. Photo removal uses the existing DELETE route and a standard confirmation that explains the actual impact.
- Edit Listing is a direct settings layout, not a wizard. Keep Listing information, Pricing, and Photos visible as vertically separated sections, explain the active-listing review behavior inline, and keep Delete listing inside the standard confirmation modal. A student's current Active listing remains public until an Administrator approves real submitted changes.
- Free is an explicit switch, never an inference from a blank or malformed price. Original retail price is optional comparison context; a paid asking price must be at least $0.01. The client mirrors the domain limits for title, description, active category, condition, meetup length, and price range, while `src/domain/listings/listingRules.js` remains authoritative server-side.

Drawers:

- Use offcanvas for mobile portal navigation.

Dropdown menus:

- Use elevated surface and border.
- Each item needs a clear label.
- Operational icon-and-label menus opened from three-dot controls use the shared `.uc-action-menu` component. The panel is content-fit with `--UC-SPACE-1` insets; every action uses a 1.25rem icon track, `--UC-SPACE-1` icon-to-label gap, `--UC-TYPE-LABEL` at medium weight, `--UC-SPACE-2` block and `--UC-SPACE-3` inline padding, and a 2.25rem minimum row height. Destructive commands use `--UC-DANGER`; hover and focus use the standard surface and focus ring. Do not add page-specific padding, icon margins, font weights, or fixed menu widths.
- Filter, sort, navigation, and account dropdowns are not operational action menus. Keep their existing role-specific sizing and selection behavior instead of applying `.uc-action-menu` indiscriminately.

Tooltips:

- Use only when an icon-only action cannot carry visible text.

Pagination:

- Use compact controls with accessible labels.

Breadcrumbs:

- Use for workspace context and deep detail flows.

Navigation:

- Keep active states visible and stable.

Empty states:

- State what is empty and provide the next useful action.
- Use a transparent background card (`.ux-card--empty` or `.admin-empty`) with a `1px dashed var(--UC-BORDER)` border, `--UC-RADIUS-SM`, and no box shadow.
- Include a square-rounded `.empty-icon` / `.admin-empty-icon` container (`width: 3.25rem; height: 3.25rem;` and `font-size: 1.45rem;`) styled with the sage-tinted custom background color (`var(--UC-SURFACE)`) and a darkened text color (`var(--UC-TEXT-MAIN)`) with no border, matching the `.uc-cat-icon` style. Nested icons must inherit color and font size.
- Every empty state card must feature exactly one call-to-action button containing both a descriptive icon and text (e.g. `bi-plus-lg` for posting, `bi-x-circle` for clearing filters, `bi-arrow-clockwise` for moderation queues). For the Student Messages workspace layout, the detailed empty state panel (containing the "No Message Threads Yet" title and the "Browse Marketplace" CTA button) is translocated to the wide right-hand conversation panel when the inbox has zero threads to keep the narrow sidebar clean. In this empty state, the left-hand sidebar displays a disabled search box and a simple "Inbox is empty" text block. When active threads exist, the sidebar search box is enabled and filters thread cards dynamically, and the right-hand panel renders a "Select a Listing Conversation" placeholder without any CTA buttons. The sidebar search and Recent/Unread controls share one compact top toolbar: the search uses `uc-search-control uc-compact-search` so its 44px height, zero block input padding, line-height, and optical text centering stay identical to Support and Listing Approvals; each sort control stacks an icon above a small monospace label and uses only a quiet surface shift for its active state. General empty layout styles must target direct child elements (using child combinators like `> i`) to prevent illustration styles from leaking into nested button icons.
- Student Messages uses the global portal content ceiling: the breadcrumb is the page locator, the split-pane workspace is the first content surface, and Browse Marketplace appears once in the portal header as the primary yellow action. On desktop, the split pane fills the remaining viewport height after the portal header, 2rem top ceiling, and 2.5rem bottom gutter; it is not capped to an arbitrary fixed maximum. Tablet and mobile use automatic stacked height. Authenticated student CTAs linking to `/listings` use Browse Marketplace; public header, footer, and full editorial actions use Browse Listings.
- Student message thread rows use a quiet vertical-dot action at the trailing edge. “Remove from inbox” is a per-user visibility action, never a shared-history delete: it hides the thread only for the acting student, marks their current messages read, preserves the other participant’s inbox, and restores the hidden thread when a new message arrives or the buyer intentionally reopens it from the listing. Confirmation uses one shared Bootstrap modal with a centered dialog, static backdrop, standard alert icon/title/subcopy/dividers, Cancel-first action order, and destructive-styled Remove action; native `confirm()` dialogs are not allowed for this flow.
- Messages thread rows and Support case rows share one navigation-item typography hierarchy: the primary participant or case subject uses 16px DM Sans semibold; secondary listing and preview content uses support-size DM Sans; mono is reserved for references and temporal metadata. Relative times, clock times, dates, and Today / Yesterday / weekday / full-date stream separators consistently use `--UC-FONT-MONO` with normal tracking, sentence case, and no forced uppercase. Compact list, bubble, divider, and timeline timestamps use the 12px metadata scale; Case Summary dates retain the readable label scale in the same mono family. Case references remain muted metadata, and listing titles never switch to mono merely because they are secondary content.
- The message composer is contextual: before the first message, use the “Message” label and prefill the editable starter “Hi, is this item still available?”; once the conversation has content, use “Reply” with the “Write your reply.” placeholder and an empty value. The server-rendered initial remaining count must include any prefilled starter so the counter is correct before JavaScript initializes. The 1500-character limit is shown as a live decreasing `LEFT` counter inset at the textarea’s bottom-right, styled with the semantic danger token and monospace metadata typography; reserve textarea bottom padding so content cannot overlap the counter.
- Conversation headers are one unified context block, not two stacked divider rows: thumbnail and listing title lead, supporting listing/conversation context sits beneath, and one bottom divider separates the complete header from the message stream. Do not show routine technical labels such as `LISTING / ACTIVE` when the title and View action already establish listing context. The only listing-status exception is a borderless Sold chip beside the title after the transaction is completed; Active, Pending, Draft, Rejected, and other states remain unlabelled in this pane. The View action opens the listing in a new tab with `target="_blank"`, `rel="noopener"`, an external-link icon, and an accessible new-tab label so the Messages workspace remains intact.
- Split-workspace headers use shared inset tokens across Messages and Student Support. Thread Tools, Conversation Header, and the Case List control header use `--UC-WORKSPACE-HEADER-PADDING-BLOCK` (`--UC-SPACE-3`) above and below plus `--UC-WORKSPACE-HEADER-PADDING-INLINE` (`--UC-SPACE-4`) at both sides; do not add a page-specific minimum height or desktop override that inflates these bands. In Messages, both header content tracks are exactly `--UC-CONTROL-HEIGHT` (44px): the left search and filters already use that control height, while the right listing thumbnail and action controls use the same value and the two-line title/context stack must fit inside it. This produces one 68px header band (`12 + 44 + 12`) and keeps the internal divider aligned. Student Support Case Details uses the same compact inset on mobile but retains its documented `--UC-WORKSPACE-DETAIL-HEADER-PADDING-BLOCK-START` (`--UC-SPACE-5`) desktop top inset to align its reference with the Case Summary and Case List control band. Reuse these tokens instead of copying numeric padding into individual panels.
- Message bubble actions use a compact horizontal action rail outside the bubble: the student's actions sit on the left and the other student's actions sit on the right. Vertically center the 1.75rem visible surface against the bubble, leave one `--UC-SPACE-1` visual gap, and never cover the timestamp. Align the dropdown's start edge with the visible trigger's padding edge and retain one `--UC-SPACE-1` between trigger and menu; Popper may shift that horizontal alignment only when required to prevent viewport clipping. On mouse and trackpad input, disclose the complete trigger immediately on message-row hover or keyboard focus and retain it while the menu is open; on touch input, keep it visible. Its compact background appears with the trigger instead of waiting for a second direct icon hover. Every bubble trigger uses opaque `--UC-BG-ELEVATED`, giving light mode a frosted off-white surface and dark mode a frosted charcoal surface without backdrop blur, glass effects, or shadows. Preserve the 44px interaction target while visually limiting the highlight around the icon. The dropdown uses Bootstrap's dropup direction so Popper prefers opening above the trigger and automatically flips below when the viewport lacks room. Retain the muted-to-main icon-color change and standard visible keyboard focus ring. All commands inside Messages three-dot menus use sentence case, capitalizing only the first word unless a proper noun requires otherwise. Incoming messages may expose Mark as unread and Report this message, while the student's own messages expose only Mark as unread. Report remains scoped to the selected received message; Mark as unread remains a conversation-level action and is omitted when there is no received message to mark unread. Use the standard elevated dropdown surface, semantic border, and no decorative motion.
- The canonical Student Support surface is `/support/cases`; `/dashboard/support` remains a compatibility redirect. Authenticated student requests to `/support` redirect to that workspace, while the public Support Hub remains available to signed-out visitors. Authenticated users who read public support articles or safety guidance retain the portal shell; Support routes must never revive the retired authenticated top navbar. On wide screens it is a three-rail case workspace: filterable case thread, collapsible Case Summary, and active case. The collection route does not automatically select the newest case: it keeps the list visible, omits Case Summary, gives the detail pane all remaining width, and centers a quiet icon-heading-copy prompt with no redundant CTA. Direct case routes still load the requested case. Search and filtering belong inside the left Case List pane because they affect only that list. Keep one compact control row with the same `uc-search-control uc-compact-search`, clear action, 44px `uc-compact-filter-toggle`, active indicator, Bootstrap dropdown surface, compact option spacing, and medium-to-selected-semibold hierarchy used by Listing Approvals; retain the live result count only as visually hidden assistive feedback. Support keeps Case Type and Status as necessary labelled groups inside the shared dropdown and allows both selections before outside-close. Expose only exact public lifecycle status labels present in the current case set. Do not add a workspace-wide toolbar, visible result-count row, or client-side sort menu. Repository order remains latest public activity, while Priority appears only as labelled Case Summary metadata. Each case row aligns its UC reference with the public-status badge on the top line, keeps a two-line-clamped subject as the primary middle field, and uses a two-column bottom line with the Title Case case type at left and latest activity in a natural-width right column. Student case rows are divider-free with a `--UC-SPACE-1` inter-row gap; that restrained spacing plus the existing hover, focus, and active surface shifts and Tuscan Sun active rail provides separation. In the case list and Case Details, remove known generated `Report:`, `Reported message:`, and `Reported conversation:` prefixes because the separate Report label already provides that context; preserve custom subjects and leave the stored subject unchanged. Latest activity stays relative through six days, then switches to an abbreviated month-day-year date, using the same compact caption scale as the case type with monospaced regular-weight text, sentence case, normal tracking, and muted color. The active case orders identity, linked context, truthful public-status progress, date-grouped message history, the inline Private Evidence disclosure, and the attached reply composer. A single `0.5px` semantic border separates Case Status from the continuous Case Details body. The conversation is the permanent master view and reuses the Student Messages stream composition: student bubbles align right in Tuscan Sun, support bubbles align left with the support avatar, and Report message plus sent/read controls stay absent because they are marketplace-thread actions. Do not retain tab-oriented names or behavior for the continuous body. On initial case open, scroll that body to its end so the latest context, evidence area, and composer are immediately available without autofocusing the textarea. Conversation separators progress from Today and Yesterday to weekday names and then abbreviated full dates; both Messages and Support use the compact shared divider with `--UC-SPACE-2` vertical margin. The conversation canvas uses the card surface rather than the grey inset surface. The case composer uses the label Reply and the placeholder `Write your reply.`; resolved cases retain that label but warn that sending will reopen the case. Its 2,000-character limit uses the same inset red monospace remaining counter as Messages, initialized as `2000 LEFT` and updated live to `0 LEFT`. Case metadata, including Priority and Last Activity, stays in Case Summary; Case Summary does not repeat the status badge, while Case Details aligns a timeline-derived status badge with the case reference above the subject. Case-thread and Case Details status badges use the standard `--UC-RADIUS-SM` soft rectangle, never the restricted pill radius. Case Summary uses Title Case for headings, metadata labels, and action names, with a divider-free header, metadata, and action rows. Its metadata definition list uses a fixed 6.75rem label group with a 1.25rem icon track and a flexible value column; icons align to the first label line, labels remain muted at the label scale, and ordinary `dd` values use the 0.9rem support scale with consistent 1.4 line-height. Case ID and summary timestamps remain monospaced at the 0.78rem label scale with zero tracking. Listing link values clamp visually to two lines while retaining their full accessible link text and hover title; they never introduce horizontal scrolling inside the Summary rail. Summary timestamps group the abbreviated date and non-leading-zero clock as separate non-breaking units, wrapping only between those units. Safety Guidance aligns its heading, body, and plain Glaucous link label in one text column beside the shield icon. Download Case Summary and the eligible Withdraw Report action share the Case Summary utility group with a `--UC-SPACE-1` gap; the download remains a semantic button because it starts the client-side text export, while withdrawal retains the existing guarded POST and confirmation. The resolved outcome appears once as Review Complete; Issue Still Ongoing? focuses the reply composer and only reopens after submission, while Block This User opens a destructive confirmation modal before the existing block POST. Intermediate widths expose Case Summary as an overlay; mobile stacks the thread above the active case and opens the summary as a bounded drawer without horizontal overflow. Keep the flat border/surface-shift depth strategy, borderless semantic status chips, existing UC references/routes/form names, and client-side text export rather than inventing a PDF endpoint.

- Authenticated Contact Support and Report a Concern routes keep route context in the portal breadcrumb and place the Title Case `My Support Activity` link in the portal header instead of repeating it inside the form card. The Report a Concern wizard is a compact operational surface: numbered current and future stages, Tuscan Sun checks for completed stages, sentence-case reason labels, control-surface choice rows with one selected-state tint, a bounded resizable statement field, and a stacked label/value Review summary. Keep emergency guidance visually semantic but compact. `Submit Report` uses the primary Tuscan Sun action because it begins human review and does not itself penalize another student; danger red remains reserved for actual destructive actions and urgent safety meaning. Do not change the existing report routes, field names, validation, authorization, or evidence-preservation contract as part of visual cleanup.
- At tablet and desktop widths, align the expanded Case Summary label and chevron plus the Case Details reference and status to the vertical center of the Case List's padded 44px Search and Filter control band. Keep the case title beneath that identity row, and retain compact stacked padding on mobile. The Case List independently owns its controls; do not add a visible count row or unrelated matching blank space to Case Summary or Case Details. Keep the expanded heading text-only; the layout/sidebar icon is redundant with the disclosure chevrons. Remove only the first metadata row's normal 8px top padding so Case ID begins immediately after the summary header; it does not align to the first case card below the list controls. Retain standard spacing between all later metadata rows. The desktop collapse/expand control has no grey hover fill; hover/focus changes only the chevron to the primary text accent while preserving the visible focus outline. When collapsed on desktop, place the semibold vertical Summary label inside the chevron button so the complete group is clickable, remove any additional flex gap, and use a `--UC-SPACE-3` top inset so the collapsed chevron remains on the same control centerline. Preserve the chevron's 44px target; its internal centering supplies the optical spacing before the label. Desktop uses Collapse/Expand Case Summary; the overlay/drawer uses Open/Close Case Summary. Safety Guidance, Review Complete, Issue Still Ongoing?, and Block This User share a 1.25rem leading-icon track, a common text start, and 1rem inline insets. Plain action rows compensate for the callouts' 0.5px border so leading icons, text, disclosure cues, and effective right insets land on identical columns. Center each icon against the 1.35rem title line regardless of whether its row is a bordered callout or a plain action, and preserve the 1.25rem trailing track even when an action has no cue. Plain action hover/focus feedback keeps the row surface transparent and icon colors unchanged while showing one immediate, square-ended 3px Tuscan Sun bottom rail. Issue Still Ongoing? keeps its centered chevron because it discloses the reply workflow; Block This User omits the chevron because it opens a confirmation modal.
- Do not add a separate Case Detail context-action rail. Place only the linked conversation or listing as a quiet icon-and-link control directly below the subject. Keep Withdraw Report in the Case Summary utility group beside Download Case Summary so the destructive action cannot be mistaken for linked context. Withdraw Report remains transparent at rest, hover, and focus; `--UC-DANGER` alone distinguishes its destructive role. It opens the shared centered, static destructive-confirmation modal before submitting the existing guarded POST. The dialog states that active review will stop, the audit history remains, and withdrawal cannot be reversed; Cancel precedes the icon-and-label destructive commit action. Safety Guidance also stays in Case Summary, and a single remaining action is never hidden behind an ellipsis. Title metadata uses the same plain, unpadded alignment as the case identity and repeats its `--UC-SPACE-1` relationship to the subject so it does not inflate the header. The status timeline responds to the detail pane rather than the viewport: at 36rem and below it becomes vertical; wider panes retain the four-stage horizontal rail. The Case Details status badge must derive its label from the same active `statusStages[selectedStatusStage]` milestone as the timeline; never render an independently mapped label that can conflict with the active step. Status milestone names use `--UC-TYPE-LABEL` inside the same 1.5rem alignment box as the marker so text, marker, and connector share one vertical center. Horizontal connectors begin after each label instead of passing beneath translucent text surfaces; the vertical state uses a separate left-side rail.
- Keep the conversation stream as the master Case Details view. Private Evidence is an inline native disclosure between the message history and reply composer, never a competing tab, so students can read the request, inspect or upload files, and reply without changing context. Private Evidence is collapsed on every initial Support case render and opens only when the student chooses its summary; legacy evidence-tab query parameters must not auto-open it. Its summary owns the Private Evidence heading and current file count; the disclosed body begins with one muted `--UC-TYPE-SUPPORT` access explanation. Keep the introduction, evidence state, and upload area continuous without internal dividers. Student upload and pending removal request JSON, update reusable server-rendered row markup, counts, empty state, and the five-file limit without reloading; Multer type and size failures use that same response path. Preserve the original POST/redirect behavior as the no-JavaScript fallback. Keep upload success and error feedback inside Private Evidence with optical `--UC-SPACE-2` vertical and `--UC-SPACE-3` outer horizontal padding. Absolutely center the 16px dismiss control at the `--UC-SPACE-3` right inset and reserve its width plus `--UC-SPACE-2` text clearance so the 44px hit target cannot determine the banner height or overlap a long message. Both tones have that dismiss control; success uses `role="status"` and fades after six seconds, while errors use `role="alert"` and remain until dismissed. A failed removal stays inside its open modal. Keep the file input's explicit label visually hidden, align it with the Upload File button at `--UC-CONTROL-HEIGHT`, and stack those controls on narrow panes. Store only the desktop Case Summary collapsed preference in `sessionStorage` so enhanced uploads and fallback refreshes preserve the student's workspace choice; never persist the mobile drawer-open state.
- Evidence attachment rows use three tracks: file icon and shrink-safe filename on the left, the file-specific status at the exact row center, and Download plus the red X removal control at the far right. Keep this one-row operational layout through the 36rem compact range, reducing only the column gaps to `--UC-SPACE-2`; filename truncation absorbs width pressure instead of prematurely stacking the row. Only at 22rem and below may the shrink-safe filename and actions share the first row while the status stays centered across the second, preventing overlap at genuinely narrow widths. Long filenames truncate with an ellipsis against the available Case Details panel width and expose the complete name through the title attribute. Visible geometry uses `--UC-SPACE-3` on the top, bottom, left, and right edges and `--UC-SPACE-2` from file icon to filename and Download to X. Keep the X glyph and visible box at 16px while providing its non-overlapping 44px pseudo hit target; the target must not add visible right, bottom, or action spacing. Awaiting confirmation, Scanning, and Received by Support remain file-specific row states. Once authorized staff records the audited receipt confirmation, show Received by Support with the success check, hide the student's remove action, and restrict later deletion to authorized staff. Only the uploader may remove their own pending attachment through the destructive confirmation modal. Both removal paths use the existing pending-deletion/deleted storage lifecycle and distinct audit events. Style Download exactly like View Safety Guidelines: regular-weight Glaucous, no underline, and the stronger theme-aware blue on hover/focus.
- Evidence upload is available only in open case states. The uploader can remove unconfirmed evidence only while the case is open; resolved, closed, and withdrawn cases show reopening guidance instead, and reopening restores those actions. Every active or quarantined attachment must have the audited staff approval event before a case can transition to Resolved or an appeal decision can resolve its case. Keep these restrictions server-enforced rather than relying only on hidden or disabled controls.
- Label the lifecycle section Case Status, not Case Status Timeline. Lifecycle milestone names use Title Case, including Under Review, Review Complete, Action Taken, Decision Made, and Response Sent. Horizontal connector segments keep an `--UC-SPACE-2` gap after the label and before the next marker; lines never touch or pass beneath circles. Completed stages use filled green checks whose icon line box is centered without the Bootstrap baseline offset; the active unfinished stage uses a green ring with a center dot and `aria-current="step"`; future stages use grey rings. Terminal Closed, Resolved, and Withdrawn stages count as completed and therefore use the filled check.
- The Case Type filter tabs remain left-aligned with their content column. Preserve the 44px interaction target, bottom-align each label with `--UC-SPACE-2` between the text and its 2px Tuscan Sun active indicator, keep the indicator anchored to the row boundary, and preserve horizontal scrolling with the native scrollbar hidden. Case Details itself does not use tabs.

Loading states and skeletons:

- Match the shape of content where possible.
- Avoid decorative spinners when a skeleton is more informative.

Error states:

- Explain what happened and how to recover.
- On the 404 error page, both the primary "Go Home" and secondary "Browse Listings" buttons must include descriptive icons (`bi-house-door` and `bi-shop` respectively) to maintain visual balance and layout symmetry.

## 14. Forms and Validation

- Labels sit above fields.
- Required fields rely on validation and label context; add visible required indicators if ambiguity appears.
- Helper text sits below the relevant field.
- Placeholders never replace labels.
- Client validation may run on submit or field input depending on workflow.
- Errors appear directly below the relevant field.
- Success feedback appears near the completed action.
- Disabled fields must look disabled and remain readable.
- Read-only fields must be visually distinct from editable fields.
- Group long forms into titled sections.
- Destructive submissions require confirmation or clear context.
- Keyboard interaction must follow natural DOM order.
- Use `aria-describedby` when adding custom helper/error text in future work.

## 15. Application States

Required patterns:

- Initial loading: skeleton or quiet loading message near the content area.
- Background loading: keep existing content visible and disable conflicting actions.
- Empty results: explain the filter/result state and offer clear next action.
- First-use empty state: show how to create the first listing or message.
- Network failure: state the failure and provide retry path.
- Validation failure: inline error near field plus summary when needed.
- Permission failure: explain access limitation without exposing internals.
- Not found: route-specific explanation and navigation back to a safe page.
- Successful completion: calm confirmation, no exclamation marks.
- Disabled actions: clear disabled state and supporting reason when needed.
- Partial data: show what is available and mark missing pieces.
- Offline behavior: not currently implemented; do not imply offline support.
- Destructive confirmations: modal or explicit confirmation with destructive styling.

## 16. Content and Microcopy

Voice:

- Direct, student-centered, and specific.
- Use sentence case for headings and labels.
- Avoid hype words and vague marketing.

Button labels:

- Prefer specific actions: `Save profile`, `Create account`, `List an item`, `Reject listing`.
- Avoid `Submit`, `Continue`, `Click here`, and `Yes` unless context is completely clear.

Error messages:

- Say what failed and how to correct it.
- Avoid `Oops`.

Empty-state wording:

- Explain the state and next action in one short paragraph.

Terminology:

- Use `listing`, `seller`, `buyer`, `campus`, `meetup`, `status`, `category`, and `moderation` consistently.

## 17. Icons and Imagery

Approved icon sources:

- Bootstrap Icons for familiar operational controls and status indicators.
- Lucide through `lucideIcon()` for established category and public-board illustrations.
- Purpose-built UniCycle SVG for branding, theme artwork, favicon, and documented brand-specific assets only.

Icon rules:

- Default icon size: 18px to 24px.
- Use one visual style within a component group.
- Standalone icons should use an icon tile when repeated.
- Icons placed over a grey background wrapper (`var(--UC-SURFACE)`) must use a dark, high-contrast foreground color (`var(--UC-TEXT-MAIN)`) rather than muted tones and have no borders, matching the `.uc-cat-icon` style.
- Decorative icons must be removed if they add no meaning.
- Bootstrap Icon elements use `aria-hidden="true"`; visible text, an accessible control name, or visually hidden status text owns the meaning.
- Primary, destructive, important, and uncommon actions use an icon plus a visible label. Icon-only controls are limited to familiar compact actions and require an explicit accessible name.
- Do not replace Bootstrap Icons with Lucide in portal flows, use Lucide as a general-purpose interface set, or create custom SVG for ordinary controls.
- Verify names against the installed `bootstrap-icons` and `lucide-static` packages before committing.
- `docs/ICON-SYSTEM.md` owns the detailed usage matrix, approved custom-SVG register, authoring examples, and automated checks.

Imagery:

- Listing cards use one fixed square thumbnail window with `object-fit: cover`; source-image dimensions never determine card height. Apply the contract through `data-uc-image-guard="card"` so Marketplace, Dashboard, My Listings, Saved, Categories, Similar Items, and missing-image fallbacks retain aligned card bodies and actions. Active listings shown in rows on the public seller profile stack use `3rem` square thumbnails with `object-fit: cover` to match moderation queue rows. Public, saved, messaging, and support-context thumbnails for Active or Sold listings must select only `is_approved = TRUE` and `is_pending = FALSE` images; an owner-uploaded pending photo never replaces a public thumbnail before Administrator approval.
- Listing-detail and Administrator approval previews remain inspection surfaces. The shared `data-uc-image-guard="preview"` classifier applies only when the intrinsic height-to-width ratio is at least 2:1, preserving the complete extreme-portrait image under the 500px inspection ceiling and shrinking its border/background boundary to the rendered image. Implement these roles through `public/css/components/image-aspect-guard.css` and `public/js/image-aspect-guard.js`; do not add page-specific image-height patches or ratio bands.
- User-uploaded profile photos use the shared `views/partials/user-avatar.ejs` renderer, a circular frame, and `object-fit: cover`. When no usable photo exists, render up to two uppercase initials with a deterministic user-ID/name-derived background from the approved UniCycle palette. Use the Bootstrap person icon only when no valid name is available.
- Profile photo uploads accept one JPG, JPEG, PNG, or WebP file up to 2MB. Validate extension, MIME type, and file signature; reject SVG and never retain the original filename.
- Profile Settings keeps photo selection/upload separate from personal-information submission. Use visible Choose Photo, Upload Photo, and conditional Remove Photo actions with preview and error feedback.
- Detail pages should preserve item inspection.
- Admin approval review images scale proportionally to fill container width with `height: auto` and `object-fit: contain` (max-height: 500px) to prevent letterbox backgrounds or cut-offs/zooms during moderation.
- Placeholder image: `/img/placeholder.svg`.
- Public pattern blocks are acceptable only where they support the board metaphor.
- Landing category cards preserve the public board composition while using real active category records and real active-listing totals from the marketplace read model. Display up to six categories ordered by listing activity then name; never fabricate fallback categories or counts. Use the quiet landing category empty state when no records are available.
- Landing listing cards use the newest eight real active listing records and reuse the exact Marketplace `.ux-card` plus `listing-thumb--card` composition. Use real listing URLs, titles, images, category, views, prices, condition, and owner; do not fabricate ratings, schools, age labels, fallback listings, or a fixed time-window claim unsupported by the query. The section says Recently listed. Missing images use the shared image-icon fallback, and an empty read uses the quiet landing listing empty state. Reuse the Marketplace media sizing, auto-fill columns, and compact 0.65rem gutter, with two columns on tablet and one on mobile. Cards stay unrotated. Do not restore a landing-only listing component; the category board retains the stronger posted-paper expression while real item cards remain identical to Marketplace browsing.
- Public listing discovery uses the global public navigation as the only Browse/Latest/Budget/Like New view selector. Do not duplicate those destinations in the page body. Begin the listing index directly with one flat bordered search-and-filter card using `--UC-RADIUS-SM`, a leading search icon, and native Category, Condition, Price, and Sort by selects. Price presents meaningful presets and maps them to the existing `minPrice`/`maxPrice` repository path without removing legacy query support. Keep route identity accessible through the document title and a visually hidden `h1`; do not place an editorial hero, count card, search introduction, or result kicker above the controls. On mobile, Search remains visible while the other controls use an inline Filters disclosure with an active count; do not use a modal. Search updates after the existing debounce, select filters apply immediately, and Enter preserves form submission without JavaScript; a visible Search button is redundant. Cancel stale live requests, set `aria-busy` on the result region, and show one quiet token-based progress line inside the filter card. Populated results show one direct count with removable active facets nearby. Zero results omit that count and use the empty state as the sole message, with one relevant recovery action. Announce result refreshes politely and preserve the existing GET paths, presets, pagination, and shared listing cards.

## 18. Motion and Interaction

Durations:

- Standard transition: `--UC-MOTION-FAST` at 0.18s.
- Public paper motion: `--UC-MOTION-SLOW` at 0.35s where already established.

Easing:

- Use `--UC-EASE-STANDARD` for most controls.
- Use `--UC-EASE-OUT` for public paper-card movement.

Approved animated properties:

- Transform, opacity, background-color, border-color, color.

Hover feedback:

- Border or surface shift in portal.
- Underline/bottom-rule or subtle paper movement in public board contexts.

Focus feedback:

- Always visible through `--UC-FOCUS-RING`.

Reduced motion:

- `prefers-reduced-motion: reduce` must disable transitions and animations.

Prohibited:

- Bounce effects, continuous loops, animated glows, layout-jumping transitions.

## 19. Accessibility Requirements

Target WCAG 2.2 AA where applicable.

- Text contrast must meet AA.
- Keyboard focus must be visible.
- Focus order must follow the visual workflow.
- Use semantic HTML: nav, main, section, article, table, form, button.
- Interactive controls need accessible names.
- Inputs need associated labels.
- Errors should be associated with fields in future form improvements.
- Navigation must be keyboard usable.
- Touch targets minimum 44px.
- Respect reduced-motion preferences.
- Use screen-reader announcements for future async success/error messages.
- Maintain logical heading hierarchy.
- Use landmark regions.
- Bootstrap modal behavior must retain focus management.
- Do not use color as the only status indicator.

## 20. Do and Don't Rules

### Do

- Use Tuscan Sun for meaningful action and selected states.
- Use neutral surfaces for most containers.
- Use one clear page title.
- Reuse layout and component classes.
- Use borders and spacing to communicate grouping.
- Keep important actions visible.
- Use semantic tokens.
- Preserve keyboard focus.
- Keep public board motifs on public pages.
- Keep portal screens compact and operational.

### Don't

- Do not add arbitrary gradients.
- Do not add new shadows without assigning an approved role.
- Do not place every section inside a card.
- Do not use more than one primary action in the same action group.
- Do not use decorative icons without meaning.
- Do not introduce one-off spacing or color values.
- Do not hide essential information on mobile.
- Do not remove labels in favor of placeholders.
- Do not make admin/student pages look like marketing landing pages.

## 21. Agent Implementation Rules

- Read `BrandGuidelines.md` and `DESIGN.md` before modifying interface code.
- Reuse existing components and tokens before creating new ones.
- Do not add arbitrary colors, spacing, shadows, radii, or typography values.
- Do not introduce new visual patterns without documenting them.
- Preserve accessibility requirements.
- Preserve responsive behavior.
- Preserve existing functionality.
- Use semantic component and token names.
- Update documentation when a legitimate new pattern is introduced.
- Add a design-drift entry when correcting a recurring design mistake.
- Do not interpret "make it modern" as permission to add gradients, oversized cards, glows, glassmorphism, or excessive rounding.
- Do not change routes, form field names, auth behavior, database schema, or API contracts for styling work.
- For authenticated page cleanup, follow `docs/PORTAL-UI-CLEANUP.md` and inspect the exact named reference implementation before editing. Do not approximate shared measurements in page CSS.

## 22. Design Review Checklist

- Brand consistency: Pass when palette, typography, and campus-board/portal split are preserved.
- Colour-token usage: Pass when repeated colors use tokens.
- Typography: Pass when display, page, section, body, label, and metadata styles match tokens.
- Spacing: Pass when values use the project scale or Bootstrap equivalents.
- Layout: Pass when sections use documented shells and content widths.
- Responsiveness: Pass when mobile order and touch targets are intentional.
- Component reuse: Pass when new visuals reuse existing classes.
- Interaction states: Pass when hover, focus, active, disabled, selected, and error states exist where relevant.
- Accessibility: Pass when labels, focus, contrast, and semantics are preserved.
- Forms: Pass when labels are visible or intentionally visually hidden with clear context.
- Loading states: Pass when major async areas have a pattern.
- Empty states: Pass when empty content explains next action.
- Error states: Pass when recovery is clear.
- Content quality: Pass when labels are specific and jargon is avoided.
- Mobile usability: Pass when controls remain reachable and readable.
- Visual hierarchy: Pass when important status/actions are identifiable without color alone.
- AI-generic anti-patterns: Pass when gradients, glows, generic cards, and arbitrary icons are absent or justified.
- Functional regression: Pass when routes, forms, and business logic are unchanged.

## 23. Design Drift Log

Use `DESIGN_DRIFT_LOG.md`.

Each entry must include:

- Date.
- Component or page.
- Observed inconsistency.
- Root cause.
- Correction.
- Rule added or updated.
- Files affected.

## 24. Agent Quick Reference

- Primary color: `--UC-PRIMARY` Tuscan Sun.
- Background colors: `--UC-BG-BODY`, `--UC-BG-CARD`, `--UC-BG-ELEVATED`.
- Text colors: `--UC-TEXT-MAIN`, `--UC-TEXT-MUTED`, `--UC-TEXT-SOFT`.
- Font families: DM Sans body, Space Grotesk display/brand, system monospace metadata.
- Main spacing unit: 0.5rem.
- Standard button height: `--UC-CONTROL-HEIGHT`, 2.75rem.
- Standard input height: `--UC-CONTROL-HEIGHT-LG`, 2.9rem.
- Standard component radius: `--UC-RADIUS-SM` for every rectangular interface element.
- Standard card treatment: border, card surface, no shadow in portal.
- Standard border: 0.5px solid `--UC-BORDER`; retain 1px only for documented dashed decorative boundaries.
- Shadow policy: none in portal; public paper effects only when documented.
- Focus ring: `--UC-FOCUS-RING`, visible outline.
- Main layout width: 1180px portal, 1360px public landing shell.
- Key accessibility requirements: visible focus, labels, non-color statuses, 44px touch targets, reduced motion.
- Most important prohibitions: arbitrary colors, default pills, decorative gradients, glows, glassmorphism, untracked new variants.

## 25. Framework and CSS Tokens

The technical source of truth is `public/css/tokens.css`.

Current CSS architecture:

- `public/css/style.css`: single entry point.
- `public/css/tokens.css`: source of truth for colors, type, spacing, motion, focus, controls, status, radius, and compatibility tokens.
- `public/css/base.css`: base HTML/body/focus rules.
- `public/css/components/`: reusable buttons, cards, badges, forms, feedback, and tables.
- `public/css/layout/`: nav and footer.
- `public/css/pages/`: page-specific public, marketplace, info, legal, messaging, and responsive rules.
- `public/css/ux-rebuild.css`: temporary compatibility layer that consumes tokens and should shrink over time.

Do not maintain separate competing token systems. If a new token is needed, add it to `tokens.css`, document it here, and update `DESIGN_DRIFT_LOG.md` if it corrects a drift issue.

Palette transparency rule:

- Semi-transparent palette colors use `color-mix(in srgb, var(--UC-<PALETTE>) N%, transparent)` with the constant palette tokens (`--UC-GRAPHITE`, `--UC-TUSCAN-SUN`, `--UC-GLAUCOUS`, `--UC-ASH-GREY`).
- Raw `rgba(...)` palette values are permitted only inside `tokens.css` (token definitions).
- Do not use theme-flipping semantic tokens inside `color-mix` unless the flip is intended.
