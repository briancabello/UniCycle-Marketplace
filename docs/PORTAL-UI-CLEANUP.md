# Authenticated Portal UI Cleanup

Use this workflow when cleaning up or redesigning an authenticated Student or
Administrator page. It turns the established UniCycle design rules into one
repeatable implementation sequence.

This document is an operational playbook. `AGENTS.md`, `DESIGN.md`,
`.interface-design/system.md`, and `public/css/tokens.css` remain the governing
sources of truth.

## 1. Establish Scope Before Editing

1. Inspect the target route, controller, render data, EJS template, page CSS,
   shared components, client script, and focused tests.
2. Inspect the exact page or panel named as the visual reference. Measure its
   component contracts from code; do not approximate them from memory.
3. State the mutation boundary. Student and Administrator implementations remain
   separate unless the request explicitly includes both or a shared primitive is
   proven to cause the inconsistency.
4. Review the dirty worktree and preserve unrelated changes.
5. Identify the smallest safe change. Do not add routes, dependencies, schema,
   modals, or business behavior merely because the interface is being cleaned up.

## 2. Clean Information Architecture First

- Let the portal breadcrumb locate the route. Remove repeated visible page
  headings, generic subheadings, duplicate primary actions, and decorative header
  blocks when the route context is already clear. Retain a semantic or visually
  hidden `h1` where required.
- Keep sidebar destinations actionable, permission-gated, and frequently used.
  Move archival or secondary destinations into the relevant page header or local
  action area.
- Remove obsolete KPIs, queues, counts, filters, and labels only after confirming
  that the underlying workflow can no longer produce that state.
- Add toolbar controls only for real tasks. Prefer live search without a submit
  button; add filters and sorting only when their options are meaningful and
  backed by the rendered data or route contract.

## 3. Reuse Existing UI Contracts

- Search: use `uc-search-control uc-compact-search` from
  `public/css/components/forms.css`. Page CSS may control outer width or grid
  placement only; it must not recreate height, internal padding, icon division,
  placeholder, clear control, or focus behavior.
- Filters: reuse `uc-compact-filter-toggle`, `uc-compact-filter-menu`, and
  `uc-compact-filter-option`. Dropdown labels use the documented UI weight;
  selected options are semibold. Action menus use the separate shared
  `uc-action-menu` contract.
- Geometry: every rectangular control, menu, badge, card, modal, and panel uses
  `--UC-RADIUS-SM`. Reserve circles and pill geometry for genuine avatars, dots,
  count bubbles, scrollbar thumbs, and slider tracks.
- Borders: use a `0.5px` semantic border. Filled actions remain borderless. Keep
  documented `1px dashed` decorative or empty-state boundaries only.
- Controls: retain the 44px accessible target even when the visible icon surface
  is smaller.
- Images: reuse the established image role. Moderation previews use proportional
  `width: 100%`, `height: auto`, `object-fit: contain`, and their documented
  maximum height; compact rows use the existing thumbnail class. Do not alter
  those base selectors for an unusually tall upload. Opt supported card or
  inspection surfaces into the shared extreme-portrait guard instead; it
  activates only at an intrinsic height-to-width ratio of at least 2:1.
- Typography: use DM Sans for interface content, Space Grotesk for approved
  route/display roles, and monospace only for identifiers and temporal metadata.
  Do not use Bootstrap font-size/weight utilities to approximate a documented
  item-title hierarchy.

## 4. Align Split Workspaces by Contract

- Parallel list-tool and detail headers use the shared workspace padding tokens.
  Normalize their tallest child to the same semantic content height instead of
  adding compensating top or bottom padding.
- The compact 44px content track plus the shared 12px block inset produces the
  standard 68px parallel header band. Use the documented Support exception only
  where `.interface-design/system.md` requires it.
- For fixed-height workspaces, every grid/flex ancestor in the shrink chain needs
  `min-height: 0`. The intended list and detail bodies own `overflow-y: auto`;
  their ancestors clip rather than expand.
- Use the global internal-scrollbar treatment. Never add page-specific scrollbar
  colors, widths, or radius rules.
- Remove accidental header-border margins, not the structural border itself.

## 5. Preserve and Clarify Behavior

- Preserve routes, HTTP methods, field names, permissions, validation, database
  contracts, and server-rendered view data unless a behavior change is explicitly
  approved.
- Disable an Edit submission until the serialized editable values differ from the
  rendered state. Server-side validation remains authoritative.
- Confirm consequential state transitions such as Activate/Deactivate before
  submission, with impact-specific copy and the correct primary or destructive
  action style.
- Keep status and priority capitalization consistent with product language. Use
  sentence case for menu commands and helper copy unless a documented label role
  requires Title Case.
- Never expose Student actions such as List an Item inside an Administrator state.

## 6. Verify and Record the Result

1. Compile every touched EJS template.
2. Run focused tests for changed behavior.
3. Run `npm run check:ui-consistency` when search controls, borders, radii, cards,
   panels, menus, or badges changed.
4. Run icon and temporal checks when those governed roles changed.
5. Run `git diff --check`.
6. Manually inspect the affected route at desktop and mobile widths, in light and
   dark themes when theme-aware styles changed. Check empty, long-content,
   disabled, focus, open-menu, no-result, and internal-overflow states.
7. Update `DESIGN.md` and `.interface-design/system.md` only for reusable patterns,
   and add a `DESIGN_DRIFT_LOG.md` entry for a recurring inconsistency. Do not
   promote one-off experiments into project rules.

## Copy-Paste Prompt

```text
Act as a senior product designer and frontend engineer. Perform an inspect-first
cleanup of [TARGET PAGE/PANEL] in the UniCycle authenticated [ADMIN/STUDENT]
portal.

Before changing code:
- Read AGENTS.md, DESIGN.md, .interface-design/system.md,
  docs/PORTAL-UI-CLEANUP.md, and the relevant drift-log entries.
- Inspect the real route, controller/render contract, EJS template, CSS, scripts,
  shared components, and focused tests.
- Inspect [REFERENCE PAGE/PANEL] as the exact visual and spacing reference.
- State which files and portal area may change. Do not modify the other portal
  area unless I explicitly include it or a shared primitive is the verified cause;
  tell me first if a shared fix will affect it.

Cleanup requirements:
- Remove redundant headings, subheadings, duplicate actions, obsolete KPIs,
  queues, counts, and controls only when the current workflow proves they are not
  needed.
- Reuse the shared compact search/filter/action-menu contracts. Live search does
  not need a submit button unless the route contract requires one.
- Use semantic tokens, 0.5px borders, --UC-RADIUS-SM for every rectangle, 44px
  accessible targets, documented typography, and border-first portal surfaces.
- Align parallel headers using shared content-height and padding tokens. Preserve
  internal scrolling with min-height: 0 through the shrink chain and use the
  global scrollbar treatment.
- Preserve routes, form names, permissions, validation, database contracts, and
  responsive behavior. Disable no-change Edit submissions and confirm meaningful
  state transitions where relevant.
- Keep changes small, scoped, and reusable. Do not add dependencies, schema,
  routes, or new design patterns without approval.

Verification:
- Compile touched EJS templates, run focused tests, run the relevant UI/icon/time
  consistency checks, and run git diff --check.
- Manually review desktop/mobile and relevant interaction/overflow states.
- Update the existing design-system documents and drift log only when a durable
  rule changed.

Finish with: what changed, files touched, verification performed, commands not
run, remaining manual checks, and the recommended next step.
```
