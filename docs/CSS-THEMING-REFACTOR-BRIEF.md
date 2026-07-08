# CSS Theming Refactor — Decision Brief

Last updated: 2026-07-08 (Session 9h, Opus). Status: **decision pending — not started.**

## The question

Can we get rid of the `!important` "mess" in `ux-rebuild.css` (105 `!important`
declarations, 787 lines)?

## The honest finding

`ux-rebuild.css` is **not junk** — it is a functional layer doing two jobs:

1. **Theming Bootstrap.** Rules like `.bg-primary`, `.btn-danger`, `.text-warning`,
   `.form-control`, `.table`, `.badge` override Bootstrap's own utility/component
   classes. Bootstrap utilities are hard to beat without `!important`, so the
   `!important` here is *required*, not sloppy. Delete it → the site reverts to
   stock Bootstrap blue.
2. **Portal layout** (lines ~586–765) — the sidebar grid, header, and footer.
   This is structural, not override. Deleting it collapses the dashboard.

So there is **no safe bulk removal**. The only way to legitimately shed the
`!important` layer is to change *how* we theme Bootstrap.

## CORRECTION (Session 9h, after reading tokens.css)

A SASS/Vite build — my original Option B — is the **wrong tool** here. This app's
dark mode is *runtime*: it overrides CSS custom properties under
`[data-bs-theme="dark"]`. SASS `$variables` resolve at **compile time** and can't
switch at runtime, so a SCSS build would fight the dark-mode system. Do not add
Vite/SASS.

The right mechanism is **Bootstrap 5.3's CSS-variable API (`--bs-*`)** — no build,
runtime-friendly, already partially in use (tokens.css lines 131–138).

## Two real options

### Option A — Keep the current override layer (no change).
- Works, verified, committed. File stays heavy but functional.

### Option B (CORRECTED) — Theme via Bootstrap `--bs-*` CSS variables (no build).
- Extend the `--bs-*` overrides in `tokens.css` (light + dark) to map the full
  palette: `--bs-primary`/`--bs-primary-rgb`, secondary/success/danger/warning/
  info (+ their `-rgb` triplets), `--bs-body-bg`, `--bs-body-color`,
  `--bs-border-color`, `--bs-border-radius`, `--bs-font-sans-serif`, etc.
- Bootstrap 5.3 utilities (`.bg-*`, `.text-*`, `.border`, `.table`, `.form-control`
  via `--bs-*`) then read your palette natively → their `!important` overrides in
  `ux-rebuild.css` can be deleted per component.
- Limits: button *variants* (`.btn-primary`) bake literal colors at Bootstrap
  compile time, so those specific overrides may need to stay (or move to
  `.btn-uc-*` custom classes). Not everything disappears — but the bulk of the
  utility/color `!important`s do.

## Landmine found (must handle per-utility)

The override layer **remapped Bootstrap semantics**: `.bg-primary` currently
renders `--UC-ACCENT` (blue glaucous), NOT the gold `--bs-primary`. So mapping
`--bs-primary-rgb` to gold and removing the override would flip `.bg-primary`
blue→gold across the app. Each utility must be checked against real usage and
QA'd visually before its override is removed. Product decision needed where
semantics were remapped (keep blue? adopt gold?).

## Why this can't be one-shot

- Removing `!important` before the matching `--bs-*` var is set = stock-Bootstrap regression.
- Dashboard/admin/auth pages are behind login → QA requires being signed in.
- Safe path: per component group, browser-verified, reviewable steps.

## Execution outline (Option B, corrected)

1. Add the missing `--bs-*` (+ `-rgb`) variables to `tokens.css` light + dark,
   reproducing CURRENT colors exactly (no visual change yet). Verify identical.
2. One component group at a time (utilities/badges → alerts → tables → forms →
   nav → cards): delete the now-redundant `!important` override, reload the
   relevant page (logged in where needed), diff light + dark, keep/revert.
3. Re-verify all four gates + full light/dark/mobile pass after each group.

## Recommendation

Proceed with **Option B (corrected — CSS variables, no build)**. It meets the
goal (shed the `!important` layer) without the wrong-tool build pipeline, and it
respects the runtime dark-mode architecture. It is still multi-session and needs
portal login for QA. If appetite is low, Option A is a legitimate place to stay —
the audit found the codebase is otherwise clean (1 orphan + 2 dupes, all removed).
