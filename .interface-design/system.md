# UniCycle Interface Design Notes

## Canonical Design Documents

Before changing interface code, read the root `BrandGuidelines.md` and `DESIGN.md`. Use `DESIGN_AUDIT.md` for the current implementation findings and `DESIGN_DRIFT_LOG.md` when correcting recurring mistakes. This file remains a compact working note for Codex interface sessions; it is not the complete design contract.

## Direction

UniCycle v2 uses a flat campus-market workspace language: practical, student-focused, and structured like a campus bulletin board moving into a clean admin tool. Screens should feel grounded, quiet, and useful rather than decorative.

## Typography Roles

- DM Sans is the product/UI face: body copy, controls, buttons, card headings, panel headings, dialogs, messages, and profile sections.
- Space Grotesk is the display face: the wordmark, navigation emphasis, public heroes, route-level page titles, page-level section headings, and large metrics.
- System monospace is reserved for operational metadata such as timestamps, identifiers, compact uppercase labels, and table headers.
- Default element mapping is deliberate: `h1`/`h2` use Space Grotesk; `h3`–`h6` use DM Sans. Public/editorial components opt into display type in their page stylesheet.
- Space Grotesk stops at 700. DM Sans stops at 800. Do not introduce synthetic 750/850 weights or a new font stack in page CSS.
- `public/css/tokens.css` is the family/weight source of truth; Bootstrap font variables must remain aliases of those tokens.

## Depth Strategy

- Use borders and subtle surface shifts only.
- Do not introduce new box shadows, text shadows, glow rings, or floating card treatments.
- Use `--UC-BG-BODY` for page base, `--UC-BG-CARD` for panels, `--UC-BG-ELEVATED` for inset controls or message surfaces, and `--UC-BORDER` / `--UC-BORDER-STRONG` for hierarchy.

## Messaging Patterns

- Student messages use a listing-tied split pane: thread list on the left, active conversation on the right.
- Thread rows include listing thumbnail, peer name, listing title, last-message preview, and an unread count badge.
- Conversation headers keep listing context visible with thumbnail, title, condition, price, and a link back to the listing. Show a borderless Sold chip beside the title only when the listing is Sold; Active, Pending, Draft, Rejected, and other states stay unlabelled in this pane.
- Message bubbles stay rectangular and flat. Current-user bubbles use a soft Tuscan Sun border/fill; other-user bubbles use elevated neutral surfaces.
- Message metadata uses monospace styling for timestamps, listing tags, counts, and system labels.
- Mobile messaging stacks thread list above the active conversation.
- Student Messages uses the workspace breadcrumb instead of a repeated page title/subtitle and places its icon-and-label Browse Marketplace action in the portal header. The split-pane workspace is the first route surface on the global portal content ceiling. On desktop, it fills the remaining viewport height after subtracting the 64px portal header, `--UC-SPACE-6` top gutter, and 2.5rem bottom gutter; do not restore an arbitrary maximum-height cap. Tablet and mobile retain automatic stacked height. Within authenticated student pages, use Browse Marketplace for links to `/listings`; reserve Browse Listings for public navigation and editorial discovery copy.

## Support Patterns

- Admin support uses expandable ticket rows instead of modals for phase 1 triage.
- Public inquiry text and internal admin resolution notes should be visually separated.
- Support actions are internal-only unless an email provider is intentionally added later.
- Status chips use existing badge/status styles: unresolved as urgent, in-progress as pending, resolved as active.
- Student Support uses `/support/cases` as the canonical tracked workspace; `/dashboard/support` is only a compatibility redirect. The breadcrumb is the visible page locator, while New Request and Report Concern remain portal-header actions.
- The populated student case workspace uses three coordinated rails on wide screens: the filterable case thread on the left, a collapsible Case Summary rail in the middle, and the active case on the right. Intermediate widths turn the summary into an overlay; mobile stacks the case thread above the active case and opens the summary as a bounded drawer. Never force all three columns into a narrow viewport.
- Case browsing controls sit in one top rail: All / Support Requests / Reports / Appeals, search, status, and sort. Case rows expose the UC reference, subject, public status, priority, and latest activity before selection.
- The active case orders information as identity header, linked/evidence/safety actions, truthful public-status progress, Conversation / Evidence tabs, the Student Messages stream pattern, then the attached reply composer. Group the conversation with Today, Yesterday, weekday, then abbreviated full-date separators, and keep its canvas on `--UC-BG-CARD` rather than the grey inset surface. Student messages align right with the soft Tuscan Sun bubble; UniCycle Support aligns left with its neutral bubble and support avatar. Do not show Report message or sent/read controls in case conversations because those contracts belong to marketplace threads. Case metadata, including Last Activity, belongs in the Case Summary rather than a duplicate Details tab; Safety Guidance links to the dedicated Safety Centre rather than duplicating it as a tab.
- Case Summary contains stable metadata without a duplicate status badge, one safety-guidance card, status-aware next steps, actions that already exist in the case contract, and a client-side text summary download. In Case Details, align the public status with the case reference above the subject. Label the other party as Reported participant for report cases. Do not invent participants, status dates, moderation outcomes, or downloadable PDF behavior that the current student case model does not provide.

## Public Contact Patterns

- Public contact stays in the landing/public visual system, not the portal shell.
- Contact pages use a simple two-column layout: context note panel plus direct form panel.
- Inputs use existing `.form-control` behavior with flat border focus states.
- Keep public help routing through `/contact`; email links can remain only as secondary footer contact details.

## Spacing And Components

- Use the existing Bootstrap utility rhythm and project components before adding new primitives.
- New page-specific styles should be scoped under `public/css/pages/`.
- Prefer existing `.btn-uc-main`, `.btn-uc-subtle`, `.status-chip`, `.ux-card`, `.form-control`, and `.form-select` classes.
- Keep cards/panels at existing project radii through `--UC-RADIUS-SM` and `--UC-RADIUS-MD`. Shared portal empty-state cards use `--UC-RADIUS-MD`; `--UC-RADIUS-LG` is reserved for rare large composed panels, not ordinary empty surfaces.
- Portal sidebar links use the standard 44px control height with `--UC-SPACE-2` vertical padding and no additional row gap. This is the tightest supported density without reducing touch targets. Category labels such as `SELLING` retain their larger top margin as the structural divider between navigation groups. The active link remains transparent and uses an inset 3px palette-primary inline-start rail with a 1px tip radius plus bold `--UC-TEXT-MAIN`; the rail is independent of the link's rounded container so it stays visually straight. Yellow is an indicator, not navigation text. Do not restore the heavy inverse block, add an active-row fill, or use the active control as a page-alignment boundary. `.portal-main` has no padding of its own; `.portal-main-inner` is the only page-gutter owner. On desktop, every authenticated portal route uses the same `--UC-SPACE-6` (2rem) top ceiling with 2.5rem left, right, and bottom gutters. The measured top ceiling aligns the first page surface with the top of the Dashboard text label, not the Dashboard control wrapper and never the currently active link. When a flash alert is present, it becomes that first surface and keeps one `--UC-SPACE-4` gap before route content.

## Admin Register Tables

- Collection pages rely on the portal sidebar; reserve Back for detail, create, and edit flows.
- Use a semantic `h1` in the Space Grotesk page-title role. Identity, controls, statuses, and menu labels use DM Sans. Uppercase headers, counts, and dates use the `--UC-FONT-MONO` system monospace stack with tabular figures.
- The table is one border-defined surface. Search/filter/sort, when backed by real query behavior, sit in a separate background-free rail above it.
- Keep provenance dates in their own column and show Listings as one centered total count; center the header and numeric cells, and do not add a second label that repeats the header.
- Use compact 0.9rem row padding and 0.75rem identity gaps. A vertical-dot action trigger is 44px, has a row-specific accessible name, opens worded items, and uses fixed Popper positioning inside responsive tables.
- Categories is the lightweight five-column reference; Manage Users is the searchable six-column reference. The detailed contract is `docs/ADMIN-TABLE-PATTERN.md`.

## Student Seller Analytics

- The Student Dashboard uses the portal breadcrumb as its page locator instead of repeating a large page title and subtitle. Its primary Sell Item action lives in the portal header and is omitted from the nearby student sidebar. Keep the action's icon and visible label at every breakpoint. The KPI row and every full-width dashboard section share one outer content boundary; use shrink-safe `minmax(0, 1fr)` KPI tracks so long content cannot widen that row beyond the sections below it. `.student-dashboard-flow` owns one `--UC-SPACE-4` gap between KPIs, analytics, Needs Attention, Recent Transactions, and Recent Listings; those sections must not add competing bottom margins. A direct dashboard flash alert sits before the flow and uses that same gap before the KPI row. Listing cards use the matching Bootstrap `g-3` gutter.
- Seller performance metrics belong on the Student Dashboard, not Profile Settings. Preserve the established KPI order and labels: Active Listings, Unread Messages, Items Sold, and Saved Items. Student KPI cards contain the label, primary value, icon, and at most one event-backed `+N this week`; do not add a second metadata line. Unread Messages reuses the global unread count shown in the sidebar, links to Messages, uses the attention icon tile, and has no delta or metadata line.
- Never put charts or sparklines inside KPI cards. Potential Earnings and Recorded Sales belong in the separate Sales Overview panel, where a token-colored SVG donut describes their share of tracked marketplace value without claiming progress toward a target. Potential value is Tuscan Sun; finalized recorded value is Glaucous blue in both the chart and its legend. The chart reads left-to-right in the same order as the stacked legend reads top-to-bottom: Potential first, Recorded second. On standard desktop widths, Sales Overview receives 45% of the two-column seller analytics row; at `xl` and above it receives 44%.
- Seller Activity is the right panel of the desktop seller analytics row, receives 55% of the available grid width on standard desktop widths and 56% at `xl` and above, and uses four compact proportional horizontal bars: listing views, saves, inquiries, and completed sales. Both analytics panels stack at tablet widths and below. Every bar uses Glaucous blue and the same selected-period maximum so equal values have exactly equal widths. Inline labels/totals sit within 0.75rem of a shared track capped at 28rem. Its intrinsic-width period control uses concrete uppercase date ranges for windows of up to 7, 14, and 28 days, cropped so no date precedes the seller's first listing. Do not repeat the selected range beneath the control.
- Weekly deltas and charts must come from durable event timestamps. Do not infer seller activity from aggregate totals or `updated_at`.
- Individual sales never appear inside Sales Overview. Up to three accurately tracked sales appear in a separate Recent Transactions list with the listing's primary image thumbnail, sale identity/date, explicitly selected buyer and payment metadata, and the recorded payout. Reuse the Moderation Queue's shared `listing-thumb--queue-wrap` and `listing-thumb--queue` treatment: 3rem square, cover crop, semantic hairline border, small radius, and its image-icon fallback when no valid image loads. Do not substitute a generic completed-state check icon or duplicate the thumbnail CSS. Legacy sales with unknown details say Buyer not recorded and Payment not recorded. Buyer names and custom payment labels must shrink within their center column and truncate with an ellipsis; they never push the payout or action menu out of alignment.
- Recent Transactions must remain truthful to persisted sale data. The Mark as Sold workflow may offer message-thread participants as buyer candidates, but the seller must explicitly select the buyer; never infer one from the most recent thread. Do not label a listing identifier as an order number or present a listing page as a receipt/invoice. Row actions may Message Buyer, View Listing, and open the existing Report Conversation flow when a buyer thread is linked.
- The Student Dashboard listing grid uses a compact Recent Listings / Drafts count filter. Recent Listings excludes drafts, Drafts reuses the same card grid, and either tab's zero-result state stays inline rather than becoming a separate section. Reuse `.ux-card--empty` with the shared icon tile, title, explanatory copy, and one contextual icon-and-text action; Drafts links to Sell Item, while an empty Recent Listings tab links to the seller's drafts. The grid keeps a stable rendered height while switching tabs so a short/empty result does not move the user up the page, but the visible empty card aligns to the start of that reserved space and remains content-height; its dashed border never stretches around the entire invisible height reservation. Drafts do not also appear in Needs Attention; rejected listings remain there because they require corrective action.
- My Listings uses the workspace breadcrumb as its page locator and must not repeat a large page title, listing-count subtitle, or local Sell Item action. Its single icon-and-label Sell Item action lives in the portal header, matching the Student Dashboard. Listing totals remain in the status-tab badges. The toolbar and listing grid use one `--UC-SPACE-4` vertical gap. Remove only the status-tab frame's inherited top inset so the visible active tab begins on the global portal content ceiling; do not create a route-specific page offset.
- Compact seller listing cards use the pencil icon plus the visible label Edit for every editable status. Active cards may pair Edit with Mark as Sold. Full detail and form page titles may retain Edit Listing because they name the workflow rather than a compact repeated action. The shared sale modal follows the standard operational dialog structure: meaningful Bootstrap icon tile, visible title and listing name, dividers, Cancel first, and icon plus visible text on the commit action. New completed sales require an actual price, Paid/Pending status, and approved payment method; Other requires a short custom method. Buyer remains optional for off-platform sales.
- Sold listing cards keep the retail comparison and discount when those values exist. A tracked actual sale price is primary, a different asking price is secondary context, and the visible Sold badge is the only sold-state label.
- Status chips over listing media use opaque, borderless, theme-aware fills with readable foreground contrast. Quiet translucent status treatments are reserved for non-image surfaces.
- The visible feature name is Saved Items. Use the Bootstrap bookmark as its control metaphor and "Save for later" for the listing action; do not introduce Favorites as a second user-facing term. Saved Items uses the workspace breadcrumb instead of a repeated title/count subtitle, places its icon-and-label Browse Marketplace action in the portal header, and starts its card or empty-state surface on the global workspace ceiling. Its CSS grid owns the 1rem gutter without Bootstrap row offsets so its first and last card edges match the shared dashboard boundary. Use four equal columns at `xl`, three at `lg`, two at `md`, and one below `md`, matching the My Listings card rhythm.
