# UniCycle Design Drift Log

Date: 2026-07-07

This log records recurring visual inconsistencies and the permanent rules added to prevent them from returning.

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
