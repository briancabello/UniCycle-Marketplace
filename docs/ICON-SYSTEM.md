# UniCycle Icon and SVG System

Last audited: 2026-07-12

This document is the implementation contract for icons and SVG assets. `AGENTS.md` contains the mandatory agent rules, `BrandGuidelines.md` owns the visual identity, and `DESIGN.md` owns component behavior. This document explains how to apply and verify those rules without creating another competing icon system.

## Approved architecture

### Bootstrap Icons: operational interface

Use the installed `bootstrap-icons` package for familiar application controls:

- Portal navigation, headers, menus, notifications, and status indicators.
- Buttons, form actions, search/filter controls, save/bookmark actions, and listing actions.
- Messaging and moderation actions, portal empty states, and ordinary public CTA arrows.

Do not replace these icons with Lucide merely to make every line weight identical. Familiarity and consistency inside operational workflows are the priority.

```ejs
<button type="submit" class="btn btn-uc-main">
    <i class="bi bi-plus-lg" aria-hidden="true"></i>
    <span>Create Listing</span>
</button>
```

Bootstrap Icon font assets are self-hosted from the installed package through `/vendor/bootstrap-icons`.

### Lucide Static: category and public-board illustration

Use the installed `lucide-static` package only through the server-side `lucideIcon()` helper for:

- Category illustrations and category-selection interfaces.
- The category icon picker.
- Homepage trust indicators and public marketplace category visuals.
- Established public-board or expressive object-type illustration.

Do not write Lucide SVG markup directly into EJS and do not use Lucide as a second portal-control library.

```ejs
<span class="uc-cat-icon">
    <%- lucideIcon(category.icon || 'tag', '', 20) %>
</span>
```

`src/interfaces/web/view-helpers/lucideIcons.js` normalizes stored names, verifies exports, falls back to `tag`, escapes classes, and makes generated SVG decorative with `aria-hidden="true"` and `focusable="false"`.

### Custom UniCycle SVG

Custom inline SVG or dedicated SVG assets are allowed only when the artwork is specific to UniCycle or is not appropriately represented by the installed systems.

Approved inline SVG locations:

| File | Role |
|---|---|
| `views/partials/nav.ejs` | UniCycle brand/unicycle symbol |
| `views/partials/theme-toggle.ejs` | Shared theme sun/moon artwork |

Approved dedicated SVG assets:

| File | Role |
|---|---|
| `public/favicon.svg` | UniCycle favicon |
| `public/img/placeholder.svg` | Listing-image fallback artwork |

Do not create custom SVG for search, edit, delete, close, bookmark, menu, arrows, or another ordinary interface control.

### Inline SVG data visualizations

An SVG that renders project data is a visualization, not an icon. It may be used without adding a chart package when a small, static chart is sufficient, but it must be registered separately so the icon check does not become a general inline-SVG loophole.

Approved data visualizations:

| File | Marker | Role |
|---|---|---|
| `views/student/dashboard.ejs` | `data-uc-visualization="sales-overview"` | Student Potential Earnings versus Recorded Sales donut |

Keep chart meaning on an accessible wrapper with a text alternative. The inner SVG is decorative and must remain hidden from assistive technology. Do not place custom control icons inside a visualization exception.

## Accessibility contract

- Treat icon glyphs and generated Lucide SVG as decorative implementation details.
- Add `aria-hidden="true"` to every Bootstrap Icon element.
- Give icon-only buttons and links an `aria-label` that describes the action and, when relevant, the affected object.
- Pair primary, destructive, important, and uncommon actions with visible text.
- When an icon communicates status, add equivalent visible or `.visually-hidden` text. Do not rely on `title`, color, or shape alone.
- Keep focus styling on the interactive parent; the icon itself is never the focus target.

```ejs
<span class="message-status-icon">
    <i class="bi bi-eye-fill" aria-hidden="true"></i>
    <span class="visually-hidden">Seen</span>
</span>
```

## Asset and naming rules

- Verify names against the installed packages, not the latest online catalogue.
- Category icon data belongs in `data/iconLibrary.js`; stored names pass through the existing normalizer.
- File extensions must match the actual asset format. SVG markup must use a `.svg` filename and SVG MIME type.
- Standalone SVG assets may use fixed UniCycle palette values because CSS custom properties are not reliable in external image documents. Inline SVG should prefer `currentColor` so the containing component owns theme color.
- Add a custom SVG to the approved register above before introducing it to a template.

## Automated enforcement

Run:

```bash
npm run check:icons
```

The check verifies:

- No unapproved icon dependency is installed.
- Referenced Bootstrap Icon classes exist in the installed CSS.
- Every Bootstrap Icon element is hidden from assistive technology.
- Every category icon exists in the installed Lucide exports.
- Lucide stays within approved category/public-board templates.
- Custom inline SVG, registered data visualizations, and dedicated SVG assets stay within their approved registers.
- Raster file extensions do not contain SVG markup.
- The Lucide helper preserves its accessibility attributes.
- Message sent/seen states keep text equivalents.

When a legitimate new brand-specific SVG is introduced, update this document and the check allowlist in the same focused change. Do not weaken the check globally to bypass one failure.

## Audit snapshot

The 2026-07-12 audit verified:

- `bootstrap-icons` 1.13.1 and `lucide-static` 1.23.0 are the only icon dependencies.
- All rendered Bootstrap Icon class references exist in the installed package.
- All 96 category-picker entries exist in the installed Lucide exports.
- The theme sun/moon markup now has one shared partial instead of two copies.
- The listing placeholder now uses the correct `.svg` extension.
- Bootstrap Icon markup consistently delegates accessible meaning to text or the interactive parent.
