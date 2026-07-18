# UniCycle AI Agent Instructions

This is the single shared instruction file for AI coding assistants working in this repository.

Tool-specific notes may live in `docs/ai/`, but shared conventions must stay here. Do not create duplicate root files such as `CLAUDE.md`, `GEMINI.md`, lowercase `agents.md`, `.cursorrules`, or copied prompt dumps unless a tool strictly requires a pointer file. If a tool requires its own file, keep it short and point back to this file.

## Project Context

UniCycle Marketplace V2 is a campus-only marketplace built with Express, EJS, MySQL, Bootstrap, and a Clean Architecture structure.

Core layers:

- `src/domain/`: business rules and constants.
- `src/application/`: use cases and workflow orchestration.
- `src/infrastructure/`: MySQL, transactions, sessions, bcrypt, Multer, and file storage.
- `src/interfaces/web/`: Express controllers, routes, middleware, command mappers, DTOs, view models, and EJS adapters.
- `src/composition/`: dependency wiring.
- `src/shared/`: result, validation, and shared error helpers.

Read these documents before related work:

- Architecture: `docs/architecture/clean-architecture.md`
- Design system: `DESIGN.md`
- Brand foundation: `BrandGuidelines.md`
- Current design audit: `DESIGN_AUDIT.md`
- Design drift log: `DESIGN_DRIFT_LOG.md`
- Authenticated portal cleanup workflow: `docs/PORTAL-UI-CLEANUP.md`
- Theme overview: `docs/THEME-SYSTEM.md`
- Icon and SVG system: `docs/ICON-SYSTEM.md`
- Trust, Support, Reports, and Appeals roadmap: `docs/TRUST-SUPPORT-ROADMAP.md`

## Working Rules

- Inspect the real files before changing code.
- Keep changes small, focused, and reviewable.
- Preserve existing routes, form field names, controller behavior, auth behavior, database contracts, and EJS render contracts unless the task explicitly asks for a behavior change.
- Do not rewrite architecture for a small fix.
- Do not introduce new libraries, services, schema changes, migrations, or major patterns without explaining the impact first.
- Do not touch unrelated dirty-worktree changes.
- Do not paste raw prompts, private notes, credentials, private URLs, environment variables, or personal data into project documentation.

## Architecture Rules

- Controllers do not import repositories directly.
- Routes do not contain business logic.
- Domain and application layers do not import Express, EJS, MySQL, bcrypt, Multer, sessions, flash, `fs`, or `path`.
- Multi-write workflows use the MySQL unit-of-work adapter.
- HTTP form parsing and command mapping stay in `src/interfaces/web/commands`.
- Database-specific mapping stays in infrastructure repositories.
- Keep server/client boundaries clear. EJS templates should not absorb application logic that belongs in controllers, use cases, command mappers, DTOs, or view models.

## Category Governance

- The marketplace taxonomy is Administrator-managed. `STAFF_PERMISSIONS.MANAGE_CATEGORIES` belongs only to the Administrator staff role.
- Public and student users may browse Active categories and their listings, but they cannot create categories or submit category edits.
- Authorized category creation and edits are applied directly as Active or Inactive; do not create Proposed categories or Pending Review category changes.
- The separate category-proposals queue and its pending-review fields are retired. Migration 009 normalized the historical backlog to Inactive and reduced persistence to the Active/Inactive lifecycle.
- Do not restore Proposed, Hidden, category pending-review fields, or category approval/rejection actions without an approved submission workflow and schema design.

## UI and Design Rules

- Follow `DESIGN.md` and `BrandGuidelines.md` before editing interface code.
- `public/css/tokens.css` is the source of truth for design tokens.
- `public/css/style.css` is the main stylesheet entry point.
- Keep public pages in the campus bulletin-board direction and authenticated workspace pages in the flat operational direction.
- Use semantic tokens for colors, spacing, radius, motion, focus, controls, and status states.
- When a redesign names another project panel as the visual reference, inspect both implementations and encode the shared measurements as reusable tokens or component rules. Do not approximate the reference with page-specific numeric values.
- Treat temporal data as one cross-project typography role. Dates, clock times, relative times, durations, weekday/date separators, date ranges, and lifecycle timestamps use `--UC-FONT-MONO` with tabular numerals, normal tracking, sentence case, and no forced uppercase. Prefer semantic `<time datetime="…">`; use `.uc-temporal`, `.uc-temporal-meta`, or `.uc-temporal-group` when the documented role requires it.
- Do not introduce arbitrary colors, gradients, glows, glassmorphism, decorative shadows, or default pill buttons.
- Portal screens should use borders and surface shifts, not shadows.
- Every authenticated portal search uses the shared `uc-search-control uc-compact-search` contract from `public/css/components/forms.css`; do not recreate its height, padding, icon cell, focus, or placeholder treatment in page CSS.
- Rectangular interface elements use `--UC-RADIUS-SM`. `0` is reserved for intentional square resets, while `50%` and `--UC-RADIUS-PILL` are reserved for genuine circles, dots, avatars, scrollbar thumbs, and slider geometry.
- When asked to clean up or redesign an authenticated page, follow `docs/PORTAL-UI-CLEANUP.md`: audit the real route and its named reference first, keep student/admin implementation boundaries explicit, reuse shared contracts, preserve behavior, and document durable patterns instead of adding one-off page rules.
- Preserve visible focus states, labels, validation feedback, touch targets, and responsive behavior.
- Update `DESIGN.md` and `DESIGN_DRIFT_LOG.md` when a legitimate new visual pattern is introduced.

## Icon and SVG Rules

- Keep the intentional icon split: Bootstrap Icons for operational interface controls, Lucide through `lucideIcon()` for established category/public-board illustrations, and custom SVG only for UniCycle brand or theme artwork.
- Do not add another icon library or replace icons across systems merely for visual uniformity.
- Verify icon names against the installed package before using them; do not rely on an external catalogue or a newer package version.
- Bootstrap Icon markup is decorative and must use `aria-hidden="true"`; expose meaning through visible text, an accessible control name, or visually hidden status text.
- Primary, destructive, important, and uncommon actions use an icon with a visible text label. Icon-only actions require an explicit accessible name.
- Add or update custom SVG only for an approved brand-specific role documented in `docs/ICON-SYSTEM.md`.
- Run `npm run check:icons` after changing icons, SVG assets, icon dependencies, category icon data, or icon-related templates.

## Assistant Instruction File Structure

The intended structure is:

```text
AGENTS.md
docs/
  ai/
    claude.md
    gemini.md
    codex.md
```

Rules:

- `AGENTS.md` is the single source of truth.
- `docs/ai/*.md` files are short tool-specific notes only.
- Do not duplicate the full shared instructions in tool-specific files.
- Do not create root-level `CLAUDE.md`, `GEMINI.md`, or duplicate `agents.md` files unless a tool cannot function without them. If required, make the root file a short pointer to `AGENTS.md` and the related `docs/ai/` note.

## Verification

Use targeted verification first:

- `npm run check:architecture` for architecture-boundary changes.
- `npm test` for application/use-case behavior changes.
- Compile touched EJS templates when editing views.
- `npm run check:icons` for icon, SVG, placeholder-asset, or icon-accessibility changes.
- `npm run check:temporal-typography` after changing visible dates, times, durations, relative-time labels, date ranges, temporal utilities, or related templates.
- `npm run check:ui-consistency` after changing search controls, border radii, cards, panels, badges, or related templates.
- Use `git diff --check` before finishing.

Do not run database migrations, full test suites, dependency installs, or other high-impact commands unless the task needs them or the user approves.
