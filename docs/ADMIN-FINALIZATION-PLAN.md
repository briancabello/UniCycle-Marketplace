# Admin Area Finalization Plan

Date: 2026-07-08
Goal: ship the Admin area as the first **finalized** section of UniCycle V2.
Prerequisites: portal consistency pass + dark-mode token consolidation (done 2026-07-08).

## Why Admin first (decision record)

- Smallest surface: 6 views plus the admin side of categories and support —
  all already migrated to the design system.
- No public brand complexity: the campus-board metaphor and `landing.css`
  cleanup (42 raw color values) belong to the Public track and would slow this down.
- Finalizing Admin hardens the shared primitives (tables, filters, chips,
  modals, page headers) that the Users area reuses, so the next area starts ahead.
- "Done" is objectively checkable here; Public "done" is a design judgment.

## Scope

Routes: `/dashboard` (admin variant), `/admin/approvals`, `/admin/users`,
`/admin/users/create`, `/admin/users/:id/edit`, `/admin/stats`, `/admin/support`,
`/categories` (admin table + create/edit/details as admin).
Out of scope: student dashboard, marketplace, messaging (Users track), public pages.

## Workstreams

### 1. Pagination on /admin/users (largest item)
- Repository: LIMIT/OFFSET (or keyset) + total count in the users query.
- Use case: accept `page`, return `{ users, total, page, pageSize }`.
- Controller/view: preserve existing filters in page links; reusable
  `views/partials/pagination.ejs` with accessible labels (DESIGN.md §13).
- This is a behavior-adjacent change: get the query contract reviewed before building.
- Categories admin table: reuse the partial only if row counts warrant it (defer by default).

### 2. Category moderation parity
- Category reject is a direct destructive POST with no confirmation.
  Minimum fix (UI-only, no contract change): confirmation modal before submit.
- Optional (contract change — needs explicit approval): add a rejection-reason
  field like listings have. Controller/use case would need to accept it.

### 3. States and error pages
- Verify every admin screen has a correct empty state with a next action.
- Style `404.ejs` / `500.ejs` to the design system (still have inline layout styles).
- Permission-failure path: confirm non-admin hitting `/admin/*` gets a clean
  explanation, not a raw redirect or stack trace.

### 4. Guardrail QA (data-integrity behaviors to verify, fix only if broken)
- Admin cannot demote or block **themselves** into a lockout (check `/admin/users/:id/role`
  and `/status` with own id).
- User delete blockers message correctly when listings/categories exist.
- Reject-with-required-reason works from both dashboard and approvals (done, re-verify).

### 5. Final QA checklist (per screen: light + dark)
- Dark mode visual pass on all admin screens (tokens now drive theming; verify no leftovers).
- Keyboard-only walkthrough: filters, dropdown actions, modals, tab panels.
- Mobile: offcanvas sidebar, responsive tables, 44px touch targets, header stacking.
- Contrast spot-check on chips and diff panels (WCAG AA).
- Copy pass: sentence case, no exclamation marks, specific button labels.

## Suggested order (small, reviewable steps)

1. Guardrail QA (#4) — findings first; fixes may change scope.
2. Category reject confirmation modal (#2 minimum fix).
3. 404/500 + permission failure (#3).
4. Pagination (#1) — after a short design brief on the query contract.
5. Full QA checklist (#5) → fix list → done.

## Definition of done

- Every admin route renders correctly in light and dark, desktop and mobile.
- No inline styles, raw Bootstrap color variants, or undocumented patterns.
- All destructive actions confirm; listing rejections require a reason.
- /admin/users paginates with filters preserved.
- Keyboard and screen-reader paths work for every action.
- No self-lockout via role/status changes.
- DESIGN_DRIFT_LOG.md updated with anything corrected along the way.
