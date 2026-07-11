# Admin Data Table — Component Spec

A reusable pattern for admin tables (Categories, Manage Users, and future
admin lists). Built and proven on `views/categories/index.ejs`. The goal is a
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
4. **Colour is semantic.** Blue = edit/neutral action, gray = passive/hidden,
   gold = needs review, red = destructive.

---

## 2. Column model

The Categories table settled on **five columns**. Use it as the template and
add/remove only for a genuine reason.

| Column     | Holds                                             | Why it earns its place                          |
|------------|---------------------------------------------------|-------------------------------------------------|
| Identity   | Icon tile + name + review flag + meta subline     | The primary thing; everything anchors to it     |
| Status     | Worded badge (lifecycle state)                    | "Is this live / hidden / awaiting approval?"     |
| Metric     | The one number that drives pruning decisions      | e.g. Listings count — which categories are used  |
| Date       | Created / added date                              | Provenance & sorting                            |
| Actions    | Labeled, colored, borderless action set           | Edit / toggle / delete                          |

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
    <table class="table align-middle mb-0 uc-cat-table">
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
            <div class="uc-cat-actions d-inline-flex align-items-center justify-content-end gap-3">
              <a href="/…/edit/ID" class="uc-cat-act uc-cat-act--edit">
                <i class="bi bi-pencil" aria-hidden="true"></i>Edit
              </a>
              <button class="uc-cat-act uc-cat-act--toggle">
                <i class="bi bi-eye-slash" aria-hidden="true"></i>Hide
              </button>
              <button class="uc-cat-act uc-cat-act--delete" data-bs-toggle="modal" data-bs-target="#…">
                <i class="bi bi-trash" aria-hidden="true"></i>Delete
              </button>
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
of the app. A **neutral chip** was added to the system for passive states like
"Hidden" (previously they borrowed the gold "warning" tone and competed with
"Proposed" for attention):

```css
/* public/css/components/badges.css */
.status-neutral {
  background: var(--UC-SURFACE) !important;
  color: var(--UC-TEXT-MUTED) !important;
}
```

| State    | Class             | Icon                 | Reads as        |
|----------|-------------------|----------------------|-----------------|
| Active   | `status-active`   | `bi-check-circle`    | live / OK       |
| Proposed | `status-pending`  | `bi-hourglass-split` | awaiting review |
| Hidden   | `status-neutral`  | `bi-eye-slash`       | passive / off   |

**Review flag** (next to the name) is a *separate axis* from lifecycle status —
it marks rows that need admin action. Keep it compact:

```css
.uc-cat-flag {
  padding: 0.2rem 0.45rem;
  font-size: 0.65rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  flex-shrink: 0;
}
```

- `status-pending` (gold) **New** — a brand-new proposal.
- `badge-soft-info` (blue) **Edit** — an update request on an existing row.

> Note: on a *Proposed* row the "New" flag and the "Proposed" status badge say
> similar things. If that reads as double-labeling, restrict the flag to the
> **Edit** case only (which the status badge can't express) and let "Proposed"
> stand alone.

---

## 6. Actions — decision matrix

Pick the treatment by available space and action count. All three are valid;
mixing them **by context** is correct, not inconsistent.

| Situation                        | Treatment                              | Example                         |
|----------------------------------|----------------------------------------|---------------------------------|
| Roomy table, ≤3 actions          | Borderless **icon + word, colored**    | Categories table (this spec)    |
| Roomy table, want more weight     | Labeled buttons (`btn-sm btn-uc-*`)    | Acceptable alternative          |
| Tight rows, or 4+ actions        | `⋮` overflow menu with worded items    | Dashboard Moderation Queue      |

**Never** ship bare icon-only actions — users can't tell them apart.

The chosen treatment here is **borderless, colored, icon + word**. No border, no
background at rest; hover darkens the color. Color is semantic:

```css
.uc-cat-act {
  display: inline-flex; align-items: center; gap: 0.3rem;
  padding: 0.2rem 0.1rem;
  border: none; background: transparent;
  font-size: 0.8rem; font-weight: var(--UC-FONT-WEIGHT-SEMIBOLD);
  line-height: 1; text-decoration: none; cursor: pointer;
  transition: color var(--UC-MOTION-FAST) var(--UC-EASE-OUT);
}
.uc-cat-act--edit   { color: var(--UC-INFO); }        /* blue  — edit/primary */
.uc-cat-act--toggle { color: var(--UC-TEXT-MUTED); }  /* gray  — passive     */
.uc-cat-act--delete { color: var(--UC-DANGER); }      /* red   — destructive */

.uc-cat-act--edit:hover,
.uc-cat-act--edit:focus-visible   { color: color-mix(in srgb, var(--UC-INFO)   72%, black); }
.uc-cat-act--toggle:hover,
.uc-cat-act--toggle:focus-visible { color: var(--UC-TEXT-MAIN); }
.uc-cat-act--delete:hover,
.uc-cat-act--delete:focus-visible { color: color-mix(in srgb, var(--UC-DANGER) 72%, black); }
```

Order: **primary action first → passive → destructive last.** Destructive
always opens a confirm modal; it never fires directly from the row.

---

## 7. Table header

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

## 8. Dates — one formatter

Do **not** define `formatDate` per-controller. There's one shared helper
(`dateHelpers` in `src/interfaces/web/middleware/globalMiddleware.js`) that
renders **"Jul 11, 2026"** app-wide. Local overrides using raw
`toLocaleDateString()` produce inconsistent "7/11/2026" output — the categories
controller had this bug; it was removed. Let views inherit the global helper.

---

## 9. Accessibility

- Every action carries an `aria-label` naming the row it acts on
  (e.g. `aria-label="Delete Textbooks category"`).
- If you ever go **icon-only** (e.g. a `⋮` toggle), add a `visually-hidden`
  label and a native `title`.
- Row-click navigation is a convenience layer only — the name is a real `<a>`,
  so keyboard and screen-reader users have a proper link. Never make the row the
  *only* way to open the record.
- Action colors must clear WCAG AA against the card surface. Blue `--UC-INFO`
  and red `--UC-DANGER` pass; if you introduce new action colors, check contrast.

---

## 10. Responsive

The table lives inside `.table-responsive`, which scrolls horizontally on narrow
screens — acceptable for an admin surface. Do **not** put dropdown menus that
must escape the row inside `.table-responsive` without a fixed Popper strategy;
its `overflow` will clip them. (This is why the roomy-table pattern favors inline
actions over dropdowns.)

---

## 11. Reuse checklist

When applying this to a new admin table:

- [ ] Identity column: neutral icon tile + bold name link + quiet meta subline.
- [ ] Trim columns — drop anything that only duplicates a signal or links away.
- [ ] Status = worded `.status-chip` + icon; use `.status-neutral` for passive states.
- [ ] Actionable/attention states → compact inline flag, not a whole column.
- [ ] Actions: pick from the §6 matrix; label everything; destructive last + modal.
- [ ] Colors are semantic only (blue/gray/red actions; gold for "needs review").
- [ ] `thead` stays muted.
- [ ] Dates come from the shared `dateHelpers` formatter — no per-controller override.
- [ ] `aria-label` on every action; name stays a real link.
- [ ] Verify: EJS compiles, CSS braces balanced, `npm test`, `git diff --check`.

---

*Reference implementation: `views/categories/index.ejs`,
`public/css/components/tables.css` (`.uc-cat-*`),
`public/css/components/badges.css` (`.status-neutral`).*
