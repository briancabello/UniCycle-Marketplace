# UniCycle V2 Design Audit

Date: 2026-07-07

## Current Product

UniCycle Marketplace V2 is a campus marketplace for students to buy, sell, reuse, and coordinate handoffs for school items. The public experience introduces the marketplace and browsing paths. The authenticated workspace supports student listing management, messages, profile settings, and admin moderation.

## Detected Technical Stack

- Runtime: Node.js with Express 5 and EJS templates.
- Data: MySQL repositories behind a clean architecture structure.
- Styling: Bootstrap 5 plus project CSS in `public/css/`.
- CSS source files: `tokens.css`, `base.css`, component CSS, layout CSS, page CSS, and the current `ux-rebuild.css` compatibility layer.
- Icons: Bootstrap Icons and `lucide-static` helper output.
- Client behavior: small vanilla JS modules plus Vue only on the listing creation form.

## Current Visual Direction

The project already has a distinct campus-market identity. Public pages use a posted bulletin-board language: paper cards, tape strips, numbered sections, large Space Grotesk headlines, and practical student marketplace copy. Authenticated pages use a quieter operations workspace: bordered panels, compact cards, status chips, tables, forms, and sidebar navigation.

## Current Strengths

- The palette is recognizable: Tuscan Sun, Graphite, Charcoal, Glaucous, and Ash Grey.
- The public pages have a specific product metaphor instead of a generic SaaS hero.
- Dark mode is token-driven enough to preserve the same product identity.
- The skip link, semantic landmarks, labels, and many form validation messages are already present.
- Shadows have mostly been reduced in favor of borders and surface shifts.
- `Space Grotesk` gives headings and brand marks a consistent voice.
- Messaging and support patterns are already documented in `.interface-design/system.md`.
- Primary public CTAs and board links have an established interaction language.

## Current Inconsistencies

### High

- `ux-rebuild.css` is loaded after the modular CSS and overrides many component decisions with `!important`. This makes the actual system harder for future agents to reason about.
- Many page CSS files still use raw `rgba(...)`, hex values, and one-off borders instead of semantic tokens.
- Portal dashboards use repeated inline styles for metric icons, thumbnails, and price color.
- Bootstrap utility classes like `rounded-pill`, `shadow-sm`, `bg-light`, and `text-warning` still appear in templates and need project-level overrides to prevent visual drift.

### Medium

- Public pages and portal pages share some component class names even though they intentionally use different visual density.
- Pills are common because of Bootstrap habits, but the design direction prefers medium-radius controls except for tags, badges, and compact theme/icon controls.
- Paper-card shadows and rotated cards are meaningful in public board contexts, but should not migrate into admin/student workflow screens.
- Icon usage mixes Bootstrap Icons and Lucide. This is acceptable during the current build, but new icon use needs a rule.
- Some large heading scales are appropriate for public pages but would be wasteful in workflow pages.

### Low

- Some headings include decorative icons that do not add meaning.
- Several empty states have useful CTAs but still use generic wording or extra decoration.
- Some status colors depend on Bootstrap class names rather than project status tokens.

## AI-Generic Patterns

| Pattern | Where it appears | Why it weakens the interface | Decision | Rule for `DESIGN.md` |
|---|---|---|---|---|
| Default dashboard stat cards | `views/student/dashboard.ejs`, `views/admin/dashboard.ejs` | Four equal icon-number-label cards are common generated dashboard output. | Standardize, then gradually make metrics more task-led. | Metric cards must show actionable context, not decorative icons only. |
| Pill-shaped buttons from Bootstrap habits | Category/admin/listing templates, several `rounded-pill` classes | Pills make the app feel inconsistent with the flatter bulletin-board system. | Restrict. | Pill shapes are allowed only for badges, tags, compact round icon buttons, and documented public CTAs. |
| Every workflow item inside a card | Admin queue, student listings, empty states | Over-carded layouts reduce scan speed in operational screens. | Reduce over time. | Use cards only when grouping has a clear boundary; prefer lists/tables for repeated operational data. |
| Decorative heading icons | Admin dashboard, sections, empty cards | Icons add noise when text already communicates the section. | Reduce. | Icons must clarify action, status, object type, or navigation. |
| Raw accent backgrounds | CSS page files and badges | Makes color usage hard to audit. | Convert to tokens. | Components must use semantic tokens for all repeated color values. |
| Generic shadow/lift language | Older CSS and Bootstrap utility classes | Conflicts with the flat, border-first direction. | Standardize. | Shadows are prohibited in portal screens and restricted to named public paper effects. |
| Override layer as hidden system | `public/css/ux-rebuild.css` | Future agents may edit the wrong file or create duplicate solutions. | Keep temporarily, but make tokens the source of truth. | `tokens.css` is the source of truth; override CSS must not define competing tokens. |

## Technical Styling Problems

- Repeated inline dimensions: metric icons, avatars, thumbnails, listing images.
- Repeated raw colors: Graphite alpha borders, Tuscan alpha fills, off-white paper, dark section text.
- Multiple surface systems: modular component CSS plus `ux-rebuild.css`.
- Bootstrap classes are still used as visual tokens instead of semantic project classes.
- `style.css` and the layout have historically loaded separate style layers, increasing cascade ambiguity.
- Some component CSS imports are organized, but the override layer is not yet treated as a temporary compatibility file.

## Accessibility Risks

- Good baseline: labels exist for major forms, skip link exists, `:focus-visible` exists, and modals use Bootstrap behavior.
- Risk: some focus styles rely only on outline color and need tokenized focus treatment.
- Risk: icons in buttons need consistent accessible names when text is visually absent.
- Risk: clickable table rows use `onclick`, which can be weak for keyboard users unless an actual link is also present.
- Risk: color-only status chips need text labels and not just color; many do, but the rule must be explicit.
- Risk: public decorative cards with rotated layouts must remain linear and readable on mobile.
- Risk: placeholder examples must not replace labels; current listing form has visually hidden labels, which is acceptable only when the context remains clear.

## Recommended Direction

Preserve the split identity:

- Public and browsing pages should feel like a campus bulletin board that has been made reliable: posted cards, tape/pin cues, large editorial type, compact filters, and clear paths to browse or list.
- Authenticated workspace pages should feel like a calm campus operations desk: flat panels, clear task queues, compact forms, visible status, no decorative shadows, and no marketing hero patterns.

The product should be friendly, practical, and accountable, not playful for its own sake. Decoration is allowed only when it supports the campus-board metaphor or helps users understand marketplace status.

## Priority Levels

### Critical

- Keep routes, form names, data shapes, auth behavior, and CRUD actions unchanged while refactoring styles.
- Keep `tokens.css` as the styling source of truth.
- Preserve visible focus, form labels, and validation feedback.

### High

- Add complete `BrandGuidelines.md`, `DESIGN.md`, and `DESIGN_DRIFT_LOG.md`.
- Move token-like values out of override CSS.
- Reduce repeated inline styles in shared portal surfaces and priority dashboards.
- Document the public-versus-portal design split.

### Medium

- Gradually replace raw CSS alpha values with semantic tokens.
- Standardize metric cards, thumbnails, and status chips.
- Reduce decorative heading icons and generic dashboard patterns.

### Low

- Refine empty-state copy.
- Continue consolidating `ux-rebuild.css` into organized component and page files.
- Audit remaining templates for inline styles after the shared refactor.

## Incremental Implementation Plan

### 1. Establish documentation

- Files affected: `DESIGN_AUDIT.md`, `BrandGuidelines.md`, `DESIGN.md`, `DESIGN_DRIFT_LOG.md`.
- Components affected: all future UI work.
- Expected result: future agents have one product-specific contract.
- Functional risks: none.
- Accessibility considerations: design rules must require focus, labels, and non-color status.
- Acceptance criteria: docs mention product intent, tokens, components, anti-patterns, responsive behavior, and drift log.

### 2. Establish semantic design tokens

- Files affected: `public/css/tokens.css`, `public/css/ux-rebuild.css`.
- Components affected: all shared CSS.
- Expected result: colors, type, spacing, radius, controls, focus, motion, and status colors have named tokens.
- Functional risks: low cascade risk.
- Accessibility considerations: focus ring and disabled states must remain visible.
- Acceptance criteria: override CSS no longer owns token definitions.

### 3. Update global foundations

- Files affected: `public/css/style.css`, `views/layouts/main.ejs`, `public/css/base.css`.
- Components affected: global CSS loading and focus behavior.
- Expected result: one stylesheet entry point with predictable import order.
- Functional risks: low; CSS load order must remain equivalent.
- Accessibility considerations: skip link and focus states stay intact.
- Acceptance criteria: `ux-rebuild.css` is loaded through `style.css`, not as a hidden second layer.

### 4. Standardize typography

- Audit evidence (2026-07-10): rendered public and authenticated admin pages used the intended DM Sans / Space Grotesk pairing, but the portal footer computed to Bootstrap's system stack, Bootstrap's `.font-monospace` bypassed `--UC-FONT-MONO`, global `h1–h3` mapping turned operational `h3` component headings into display text, and several display elements requested unsupported 800–850 weights.
- Root causes: Bootstrap font aliases were not mapped to UniCycle tokens; `.font-monospace` specificity was stronger than the local utility; the heading rule used semantic tag depth as a visual role; documentation allowed either family for section/component headings.
- Refactor: `tokens.css` now owns family and supported-weight tokens plus Bootstrap aliases; `base.css` maps `h1/h2` to display, `h3–h6` to body, and forces `.font-monospace` through the UniCycle token; footer and unsupported weight exceptions were removed.
- Expected result: DM Sans for body/UI/component headings, Space Grotesk for brand/page/section display, and one mono stack for metadata across public, student, and admin surfaces.
- Functional risks: low; component `h3` headings become DM Sans intentionally, while public editorial `h3` selectors already opt into Space Grotesk in their page stylesheets.
- Accessibility considerations: no viewport-only font scaling; existing readable sizes and line heights remain unchanged.
- Acceptance criteria: computed portal footer and body text resolve to `--UC-FONT-BODY`; `.font-monospace` resolves to `--UC-FONT-MONO`; no CSS declares weight 750/850; Space Grotesk never exceeds 700.

### 5. Standardize buttons and form controls

- Files affected: `public/css/components/buttons.css`, `public/css/components/forms.css`.
- Components affected: CTAs, secondary buttons, inputs, validation, category pickers.
- Expected result: medium-radius controls, tokenized focus, clear disabled/invalid states.
- Functional risks: low.
- Accessibility considerations: labels and invalid feedback remain associated.
- Acceptance criteria: buttons and controls use token values.

### 6. Standardize layout primitives

- Files affected: `public/css/utilities.css`, `public/css/components/cards.css`, `public/css/ux-rebuild.css`.
- Components affected: page containers, metric cards, media thumbs, icon tiles.
- Expected result: repeated portal visual values become reusable classes.
- Functional risks: low.
- Accessibility considerations: no semantic changes.
- Acceptance criteria: priority inline dimensions are removed from portal dashboard templates.

### 7. Standardize navigation

- Files affected: `views/partials/sidebar.ejs`, `views/partials/portal-header.ejs`, `public/css/layout/nav.css`, `public/css/ux-rebuild.css`.
- Components affected: sidebar, mobile menu button, active nav states.
- Expected result: portal navigation stays compact and flat.
- Functional risks: low; offcanvas attributes must remain unchanged.
- Accessibility considerations: toggler labels and focus states remain.
- Acceptance criteria: sidebar user avatar and header icon no longer rely on inline visual styles.

### 8. Standardize cards, tables, and lists

- Files affected: `public/css/components/cards.css`, `public/css/components/tables.css`, dashboard/list templates.
- Components affected: metric cards, listing cards, admin queue, support tickets.
- Expected result: repeated data displays follow flat border-first rules.
- Functional risks: low.
- Accessibility considerations: tables remain semantic.
- Acceptance criteria: no new shadow/elevation variants are introduced.

### 9. Add loading, empty, error, and success states

- Files affected: page templates as needed.
- Components affected: dashboard empty states, marketplace empty state, forms.
- Expected result: every major workflow has a documented state pattern.
- Functional risks: medium if adding conditional branches; do this page by page.
- Accessibility considerations: status messages use `role="alert"` or clear inline messaging.
- Acceptance criteria: existing states are documented and future missing states are tracked.

### 10. Correct responsive behavior

- Files affected: `public/css/pages/responsive.css`, affected page CSS.
- Components affected: marketplace grid, hero, forms, messaging.
- Expected result: mobile is structured, not just scaled down.
- Functional risks: visual only.
- Accessibility considerations: touch targets stay at least 44px.
- Acceptance criteria: documented breakpoints match CSS behavior.

### 11. Correct accessibility issues

- Files affected: templates and component CSS.
- Components affected: table rows, icon-only buttons, modals, status chips.
- Expected result: keyboard and screen-reader behavior is explicit.
- Functional risks: low to medium depending on markup changes.
- Accessibility considerations: WCAG 2.2 AA target.
- Acceptance criteria: visible focus and non-color status communication remain.

### 12. Refactor individual pages

- Files affected: individual views under `views/`.
- Components affected: student dashboard first, admin dashboard second, listings and categories later.
- Expected result: cleaner, less generic operational screens.
- Functional risks: moderate if page forms/actions are touched.
- Accessibility considerations: preserve labels, button types, and form methods.
- Acceptance criteria: route and form behavior unchanged.

### 13. Remove obsolete styles

- Files affected: `public/css/ux-rebuild.css` and older duplicate rules.
- Components affected: cascade-wide.
- Expected result: compatibility layer shrinks over time.
- Functional risks: medium; requires visual verification.
- Accessibility considerations: ensure no focus or dark-mode rules are lost.
- Acceptance criteria: removed rules are proven redundant.

### 14. Perform visual and functional regression review

- Files affected: none unless fixes are needed.
- Components affected: public home, listings, auth, dashboard, admin.
- Expected result: no broken route, layout, or form regressions.
- Functional risks: none.
- Accessibility considerations: check keyboard focus and responsive touch targets.
- Acceptance criteria: targeted syntax/compile checks pass; manual checks listed.

### 15. Update drift log

- Files affected: `DESIGN_DRIFT_LOG.md`.
- Components affected: design process.
- Expected result: recurring mistakes are recorded with permanent rules.
- Functional risks: none.
- Accessibility considerations: drift entries include accessibility corrections where relevant.
- Acceptance criteria: every corrected recurring issue has a log entry.
