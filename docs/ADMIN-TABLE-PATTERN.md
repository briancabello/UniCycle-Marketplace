# Admin Data Table — Component Spec

A reusable pattern for admin tables (Categories, Manage Users, and future
admin lists). Built and proven across `views/categories/index.ejs` and
`views/admin/users.ejs`. The goal is a
**neutral, white/gray-leaning table where colour only appears to carry
meaning** — status, review state, and action type — never as decoration.

Use this doc when building or refactoring any admin table so they all read the
same way.

---

## 1. Principles

1. **Neutral by default.** Graphite text on white/gray. The saturated palette
   accents (gold `--UC-TUSCAN-SUN`, blue `--UC-GLAUCOUS`) are spent only on
   signals that need attention or that the user must act on.
2. **Trim columns to what drives a decision.** Every column must answer a
   question the admin actually asks. If a column only duplicates another signal
   or just links elsewhere, drop it and surface it inline instead.
3. **Words beat icons for actions.** Icon-only actions are unreadable to most
   users. Label them, or use a `⋮` overflow menu — never bare icons.
4. **Colour is semantic.** Blue = edit/neutral action, gray = passive/inactive,
   gold = needs review, red = destructive.

---

## 2. Column model

The Categories table settled on **five columns**. Use it as the template and
add/remove only for a genuine reason.

| Column     | Holds                                             | Why it earns its place                          |
|------------|---------------------------------------------------|-------------------------------------------------|
| Identity   | Icon tile + name + provenance subline             | The primary thing; everything anchors to it     |
| Status     | Worded badge (lifecycle state)                    | "Is this active or inactive?"                   |
| Metric     | The one number that drives pruning decisions      | e.g. Listings count — which categories are used  |
| Date       | Created / added date                              | Provenance & sorting                            |
| Actions    | `⋮` menu with worded items                        | View / edit / toggle / delete                   |

**Column-trimming rules learned here:**

- **Don't give a workflow its own column if it already has a home.** The old
  "Review" column just deep-linked to `/admin/approvals` — deleted. The pending
  state now shows as a small flag next to the name.
- **A status column reports state; it must not also be an action surface.** The
  old Status column hid a show/hide toggle button inside it — that moved to
  Actions.
- **Merge provenance.** "Created By" folded into the identity subline
  ("By Brian"), and the date got its own column.

---

## 3. Markup skeleton

```html
<div class="ux-card overflow-hidden p-0">
  <div class="table-responsive">
    <table class="table align-middle mb-0 admin-register-table admin-category-table uc-cat-table">
      <thead>
        <tr>
          <th class="ps-4">Category</th>
          <th>Status</th>
          <th class="text-center">Listings</th>
          <th>Created</th>
          <th class="text-end pe-4">Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr onclick="window.location='/…/ID'" class="uc-cat-row cursor-pointer">

          <!-- Identity -->
          <td class="ps-4">
            <div class="d-flex align-items-center gap-3">
              <span class="uc-cat-icon flex-shrink-0"><!-- icon --></span>
              <div class="min-w-0">
                <div class="d-flex align-items-center gap-2">
                  <a href="/…/ID" class="uc-cat-name text-decoration-none">Name</a>
                  <!-- review flag, only when actionable -->
                  <span class="status-chip status-pending uc-cat-flag">New</span>
                </div>
                <span class="uc-cat-meta d-block text-truncate">By Brian</span>
              </div>
            </div>
          </td>

          <!-- Status (worded badge) -->
          <td>
            <span class="status-chip status-active">
              <i class="bi bi-check-circle" aria-hidden="true"></i>Active
            </span>
          </td>

          <!-- Metric -->
          <td class="text-center"><span class="uc-cat-count">12</span></td>

          <!-- Date -->
          <td class="uc-cat-date text-nowrap">Jul 11, 2026</td>

          <!-- Actions (stopPropagation so row-click doesn't fire) -->
          <td class="text-end pe-4" onclick="event.stopPropagation();">
            <div class="dropdown">
              <button class="btn btn-sm btn-uc-subtle admin-action-toggle"
                      data-bs-toggle="dropdown" aria-expanded="false"
                      aria-label="Actions for Category name">
                <i class="bi bi-three-dots-vertical" aria-hidden="true"></i>
              </button>
              <ul class="dropdown-menu dropdown-menu-end admin-action-menu">
                <li><a class="dropdown-item" href="/…/ID">View Category</a></li>
                <li><a class="dropdown-item" href="/…/edit/ID">Edit Category</a></li>
                <li><hr class="dropdown-divider"></li>
                <li><button class="dropdown-item">Hide Category</button></li>
                <li><hr class="dropdown-divider"></li>
                <li><button class="dropdown-item text-danger" data-bs-toggle="modal" data-bs-target="#…">Delete Category</button></li>
              </ul>
            </div>
          </td>

        </tr>
      </tbody>
    </table>
  </div>
</div>
```

The whole row is click-to-navigate; action cells call `event.stopPropagation()`
so their buttons don't trigger the row navigation.

---

## 4. States

**Row hover** keeps the surface fill *and* highlights the name — both fire
together. The surface fill is the global `.table tbody tr:hover td` rule; the
name highlight is scoped:

```css
.uc-cat-name {
  display: inline-block;
  font-weight: var(--UC-FONT-WEIGHT-BOLD);
  color: var(--UC-TEXT-MAIN);
  transition: color var(--UC-MOTION-FAST) var(--UC-EASE-OUT);
}
.uc-cat-row:hover .uc-cat-name,
.uc-cat-name:hover,
.uc-cat-name:focus-visible { color: var(--UC-PRIMARY-DARK); }
```

**Identity icon tile** — neutral surface square, not a colored tile:

```css
.uc-cat-icon {
  display: inline-flex; align-items: center; justify-content: center;
  width: 2.25rem; height: 2.25rem;
  border-radius: var(--UC-RADIUS-SM);
  background: var(--UC-SURFACE);
  color: var(--UC-TEXT-MAIN);
}
```

**Meta subline & metric & date** — quiet, tabular numbers where numeric:

```css
.uc-cat-meta  { font-size: 0.75rem; color: var(--UC-TEXT-MUTED); }
.uc-cat-count { font-weight: var(--UC-FONT-WEIGHT-BOLD); font-variant-numeric: tabular-nums; color: var(--UC-TEXT-MAIN); }
.uc-cat-date  { font-size: 0.8rem;  color: var(--UC-TEXT-MUTED); font-variant-numeric: tabular-nums; }
```

---

## 5. Status badges (worded + icon)

Lifecycle state uses the shared `.status-chip` classes so it matches the rest
of the app. A **neutral chip** is used for passive states like "Inactive":

```css
/* public/css/components/badges.css */
.status-neutral {
  background: var(--UC-SURFACE) !important;
  color: var(--UC-TEXT-MUTED) !important;
}
```

| State    | Class            | Icon              | Reads as      |
|----------|------------------|-------------------|---------------|
| Active   | `status-active`  | `bi-check-circle` | live / OK     |
| Inactive | `status-neutral` | `bi-slash-circle` | passive / off |

Categories is direct Administrator-managed taxonomy. Do not add proposal or
review flags beside the identity. Active and Inactive are the complete category
lifecycle in both the interface and database; Proposed and Hidden are retired.

---

## 6. Actions — shared register menu

Admin register rows use one **vertical-dot menu with worded items**. This keeps
the Actions column stable as commands grow and gives Categories and Manage
Users the same scan rhythm. The trigger is visually bare at rest but keeps a
44px target. Hover, focus, and open states reveal the neutral surface and
hairline border.

```css
.admin-register-table .admin-action-toggle {
  width: var(--UC-CONTROL-HEIGHT);
  height: var(--UC-CONTROL-HEIGHT);
  min-height: var(--UC-CONTROL-HEIGHT);
  padding: 0;
  border-radius: var(--UC-RADIUS-SM);
}
.admin-action-menu .dropdown-item {
  display: flex; align-items: center; gap: 0.6rem;
  padding: 0.5rem 0.9rem;
  font-weight: var(--UC-FONT-WEIGHT-SEMIBOLD);
}
```

Order: **view → edit → lifecycle → destructive** with dividers between command
groups. Destructive is red, stays last, and always opens a confirm modal.
Initialize Bootstrap dropdowns with fixed Popper positioning so menus escape
the `.table-responsive` clipping boundary.

---

## 7. Typography contract

The register uses the existing three-family system; page CSS must not introduce
a local font stack.

| Element | Token / family | Size and weight | Additional treatment |
|---|---|---|---|
| Route title | `--UC-FONT-DISPLAY` / Space Grotesk | Bootstrap `.h2`, 700 | Semantic `<h1>`; compact admin scale |
| Header subline | `--UC-FONT-BODY` / DM Sans | `.small`, 400 | `--UC-TEXT-MUTED` |
| Search, filters, buttons | `--UC-FONT-BODY` / DM Sans | inherited control size, 600 where actionable | Sentence case |
| Identity name | `--UC-FONT-BODY` / DM Sans | inherited body size, 700 | `--UC-TEXT-MAIN`; primary-dark on hover/focus |
| Identity metadata | `--UC-FONT-BODY` / DM Sans | `0.75rem`, 400 | `--UC-TEXT-MUTED` |
| Table headers | `--UC-FONT-MONO` / system monospace | `0.75rem`, 700 | uppercase, `0.08em` tracking |
| Listing counts | `--UC-FONT-MONO` / system monospace | `1rem`, 700 | tabular numerals, one total value |
| Created / Joined dates | `--UC-FONT-MONO` / system monospace | `0.78–0.8rem`, 400 | tabular numerals, no wrapping |
| Status chips | `--UC-FONT-BODY` / DM Sans | shared chip token | worded state plus icon where useful |
| Action-menu items | `--UC-FONT-BODY` / DM Sans | inherited menu size, 600 | icon + explicit verb and object |

Space Grotesk gives the route a clear page-level anchor. DM Sans remains the
comfortable operational reading face. `--UC-FONT-MONO` resolves to
`ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono",
monospace`; it is reserved for table scaffolding and values that benefit from
stable character widths, not email addresses, names, or long prose.

---

## 8. Spacing, surface, and density

- Page header: existing `.uc-page-header`; title and subline remain one compact
  stack, with the single creation action aligned opposite on wide screens.
- Control rail: background-free, full width, `1rem` below it before the table.
  Omit the rail completely when the route exposes no real query controls.
- Register surface: one `.ux-card`, `padding: 0`, border-defined, no portal
  shadow. Its responsive wrapper owns horizontal overflow.
- Table header cells: `1rem 0.75rem`; first and last cells retain Bootstrap
  `ps-4` / `pe-4` edge breathing room.
- Body cells: `0.9rem` vertically and `0.75rem` horizontally.
- Identity cluster: `0.75rem` gap; category icon tile is `2.25rem` square.
- Action trigger: `--UC-CONTROL-HEIGHT` (`44px`) square with
  `--UC-RADIUS-SM`.
- Users minimum table width: `54rem`; Categories: `44rem`. Below that width,
  the table scrolls inside its wrapper rather than widening the page.

---

## 9. Table header

Keep `thead` **muted**, not colored. Headers are scaffolding; muting them pushes
the data forward. If the muted tone reads too faint on a given screen, darken it
one notch — do **not** colorize it. Current shared rule:

```css
.table thead th {
  border-bottom: 2px solid var(--UC-BORDER-STRONG);
  color: var(--UC-TEXT-MUTED);
  font-family: var(--UC-FONT-MONO, monospace);
  font-size: 0.75rem; font-weight: var(--UC-FONT-WEIGHT-BOLD);
  letter-spacing: 0.08em; text-transform: uppercase;
  padding: 1rem 0.75rem;
}
```

---

## 10. Dates — one formatter

Do **not** define `formatDate` per-controller. There's one shared helper
(`dateHelpers` in `src/interfaces/web/middleware/globalMiddleware.js`) that
renders **"Jul 11, 2026"** app-wide. Local overrides using raw
`toLocaleDateString()` produce inconsistent "7/11/2026" output — the categories
controller had this bug; it was removed. Let views inherit the global helper.

---

## 11. Accessibility

- Every action carries an `aria-label` naming the row it acts on
  (e.g. `aria-label="Delete Textbooks category"`).
- The `⋮` glyph is decorative; the button must carry a row-specific accessible
  name such as `aria-label="Actions for Textbooks"`.
- Row-click navigation is a convenience layer only — the name is a real `<a>`,
  so keyboard and screen-reader users have a proper link. Never make the row the
  *only* way to open the record.
- Action colors must clear WCAG AA against the card surface. Blue `--UC-INFO`
  and red `--UC-DANGER` pass; if you introduce new action colors, check contrast.

---

## 12. Responsive

The table lives inside `.table-responsive`, which scrolls horizontally on narrow
screens — acceptable for an admin surface. Do **not** put dropdown menus that
must escape the row inside `.table-responsive` without a fixed Popper strategy;
its `overflow` will clip them. The shared register script initializes each
Bootstrap dropdown with `config.strategy = 'fixed'`.

---

## 13. Reuse checklist

When applying this to a new admin table:

- [ ] Identity column: neutral icon tile + bold name link + quiet meta subline.
- [ ] Trim columns — drop anything that only duplicates a signal or links away.
- [ ] Status = worded `.status-chip` + icon; use `.status-neutral` for passive states.
- [ ] Actionable/attention states → compact inline flag, not a whole column.
- [ ] Actions use the §6 vertical-dot menu; label the trigger; destructive last + modal.
- [ ] Colors are semantic only (blue/gray/red actions; gold for "needs review").
- [ ] `thead` stays muted.
- [ ] Dates come from the shared `dateHelpers` formatter — no per-controller override.
- [ ] `aria-label` on every action; name stays a real link.
- [ ] Typography follows §7; no page-local font family or synthetic weight.
- [ ] Body cells use 0.9rem vertical padding; action target remains 44px.
- [ ] Verify: touched EJS compiles, CSS braces balance, and `git diff --check`.

---

## 14. Searchable register variant — Manage Users

Use this variant when the dataset needs search plus multiple filters and each
row carries four or more actions.

- **Control rail + register:** search, filters, and sort occupy one
  background-free full-width rail. The table and pagination share the
  `.ux-card` below it; do not add a second card around the controls.
- **Header:** the portal breadcrumb owns the visible route title and Add User
  lives in the portal header. Retain one visually hidden `h1` and one visually
  hidden live result count. Do not add a repeated title/count block or Back
  button when the portal shell already owns navigation.
- **Search:** explicit GET form enhanced into focus-preserving live search with
  no visible Search button. Search preserves active filter/sort values through
  hidden fields and keeps a full-navigation fallback.
- **Filters:** Role, Status, and Sort all use the My Listings borderless
  `.uc-sort-toggle` pattern plus `uc-compact-filter-menu` and
  `uc-compact-filter-option`. Selecting an option applies it immediately and
  keeps the remaining search/filter state. No Apply button. Inactive options
  are medium weight and the selected option is semibold.
- **Six-column model:** User; Contact; Access (role + account status); Listings
  (one total count); Joined; Actions. Contact and Joined answer different admin
  questions, so keeping the date separate produces cleaner row rhythm. The
  column header already explains the metric; do not repeat “Total” below it.
  Center both the Listings header and its numeric cells so the short values form
  a stable vertical measure instead of appearing stranded against the left edge.
- **Action menu:** a 44px `⋮` button with a row-specific accessible name opens
  worded actions in priority order. Destructive actions stay last and retain
  confirmation. Quick role and account-status changes also require an
  impact-specific confirmation before their existing POST. Use fixed Popper
  strategy so the menu escapes `.table-responsive` clipping.
- **Create/Edit:** one centered, border-defined profile-settings surface contains
  Profile Information, Access & Permissions, Address, and Security sections.
  Each section pairs concise context with its field group and the form keeps one
  bordered final action footer rather than Next/Previous controls. Do not repeat
  the route heading inside the page. Edit keeps Save Changes disabled until the
  serialized editable values differ from the rendered state.
- **Responsive:** the toolbar stacks before the table. On small screens Role,
  Status, and Sort form a two-column control grid; only the table scrolls
  horizontally, never the page.

Reference implementation: `views/admin/users.ejs` and the
`.admin-users-*` rules in `public/css/pages/admin.css`.

### Lightweight register variant — Categories

Categories uses Category; Status; Listings; Created; Actions. It shares the
register surface, typography, 0.9rem row density, and vertical-dot menu. Its
background-free control rail places the shared compact live search at left and
two flat value-labelled dropdowns at right. Status offers All statuses, Active,
and Inactive. Sort by offers Name A–Z, Most Listings, and Newest; Name A–Z is the
default because it matches repository order. Search, status, and sort combine
against the already-rendered Administrator rows, with no Search, Apply, or Reset
button, pagination, or route-query contract.

Activate and Deactivate menu items open the shared category status confirmation
modal rather than submitting from the dropdown. The modal explains the student
impact, retains the existing status endpoint, and uses destructive styling only
for Deactivate. Add/Edit status transitions use the same confirmation rule.

---

*Reference implementation: `views/categories/index.ejs`,
`views/partials/admin-register-menu-script.ejs`,
`public/css/components/tables.css` (`.uc-cat-*`),
`public/css/components/badges.css` (`.status-neutral`).*
