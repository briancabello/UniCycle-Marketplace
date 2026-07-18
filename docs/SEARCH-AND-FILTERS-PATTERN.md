# Search & Filter Controls — Component Spec

Reusable patterns for the **search field**, the **filter / sort dropdowns**, and
the optional **live (no-reload) update** behaviour. Proven on Manage Users
(`views/admin/users.ejs`), the Messages thread search
(`views/student/messages/index.ejs`), and the My Listings sort
(`views/listings/my-listings.ejs`).

Use these whenever a page needs a search box, a "Sort by" control, or
role/status-style filters, so every screen's controls look and behave the same.

Companion docs: `ADMIN-TABLE-PATTERN.md` (tables), `MESSAGES-PATTERN.md`
(thread list).

---

## 1. Principles

1. **One control, reused.** The search box and the filter/sort toggles are the
   same classes everywhere — never restyle them per page.
2. **Border on the container, not the parts.** A search field is one bordered
   box with an icon inside — never an icon chip welded to an input.
3. **Muted label, semibold value.** "Sort by" / "Role" is muted; the current
   value uses normal text colour at semibold weight. Same for every filter, so
   they read as a set.
4. **Colour is quiet.** Controls and reset remain neutral; only the active menu
   item carries the selected-state tint.
5. **Live where it helps.** For server-filtered lists, update in place (AJAX)
   instead of a full reload — but never at the cost of losing input focus.

---

## 2. Search field

Markup — a Bootstrap input-group with the shared control class:

```html
<div class="input-group uc-search-control uc-compact-search">
  <span class="input-group-text" aria-hidden="true"><i class="bi bi-search"></i></span>
  <input type="search" id="…Search" class="form-control"
         placeholder="Search …" aria-label="Search …" autocomplete="off">
</div>
```

CSS (`public/css/components/forms.css`) — the shared component owns the border,
44px height, padding, icon placement, focus, clear-control, and placeholder
treatment. Page CSS may define outer width and placement only:

```css
.uc-search-control {
  border: 0.5px solid var(--UC-CONTROL-BORDER);   /* 0.5px hairline, control border */
  border-radius: var(--UC-RADIUS-SM);
  background: var(--UC-CONTROL-BG);
  overflow: hidden;
  transition: border-color var(--UC-MOTION-FAST) var(--UC-EASE-STANDARD);
}
.uc-search-control:focus-within { border-color: var(--UC-CONTROL-BORDER-FOCUS); }

.uc-search-control .input-group-text,
.uc-search-control .form-control {
  border: 0 !important;
  background: transparent !important;
  box-shadow: none !important;                    /* kill the Bootstrap focus ring */
}
.uc-compact-search .input-group-text,
.uc-compact-search .form-control { min-height: var(--UC-TOUCH-TARGET); }
```

Rules of thumb:

- **Border:** always `0.5px solid var(--UC-CONTROL-BORDER)` (which resolves to
  `--UC-BORDER` in light and a slightly stronger border in dark). Never a 1px
  border, never per-child borders.
- **Icon-to-text gap:** tightened via the two padding values above — the icon
  should sit close to the text, not marooned in its own cell.
- **No submit button** when using live search (§4); the field auto-updates.

---

## 3. Filter / sort dropdowns

Every filter (Role, Status, …) and the Sort control use the **same** toggle
shape so their labels line up in colour and weight:

```html
<div class="dropdown">
  <button type="button" class="btn uc-sort-toggle admin-user-filter-toggle"
          data-bs-toggle="dropdown" aria-expanded="false"
          aria-label="Sort …: <current value>">
    <span class="admin-user-filter-label">Sort by</span>   <!-- muted label -->
    <span class="uc-sort-value"><%= currentValueLabel %></span>
    <i class="bi bi-chevron-down" aria-hidden="true"></i>
  </button>
  <ul class="dropdown-menu dropdown-menu-end uc-compact-filter-menu">
    <% Object.entries(options).forEach(([value, label]) => { %>
      <li>
        <a class="dropdown-item uc-compact-filter-option <%= current === value ? 'active' : '' %>"
           href="<%= buildUrl({ sort: value }) %>"><%= label %></a>
      </li>
    <% }) %>
  </ul>
</div>
```

Key classes:

- `uc-sort-toggle` — borderless, transparent, chevron next to the value
  (defined in `ux-rebuild.css`). Value tracks its own width, unlike a native
  `<select>` which sizes to the longest option.
- `admin-user-filter-toggle` — control height + inline padding (`admin.css`).
- `admin-user-filter-label` — the muted, regular-weight label ("Sort by",
  "Role", "Status"). **Reuse this exact class** so all controls match — it works
  on any page (admin.css is loaded globally).
- `uc-compact-filter-option` — medium option weight; `.active` raises only the
  selected option to semibold with the brand-tinted state.

**Reset** is icon-only and stays neutral on hover because clearing query state is
not destructive:

```html
<a href="<%= baseUrl %>" class="admin-users-reset" title="Reset view" aria-label="Reset view">
  <i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i>
</a>
```

Filters are plain links (`href` with query params). That keeps them functional
without JS; §4 upgrades them to update in place when JS is available.

---

## 4. Live update (no-reload) — optional but preferred

For a server-filtered, paginated list, wire search/filters/sort/pagination to
fetch and swap in place. This is the Manage Users implementation.

Requirements on the page:

- Wrap the results (table + pagination) in a stable container, e.g.
  `.admin-users-surface`.
- Give swappable side-pieces ids: the row modals wrapper (`#adminUserModals`)
  and the header count (`#adminUsersCount`).
- The search form carries hidden inputs for the current role/status/sort so a
  search preserves active filters.

Behaviour:

- **Search** — debounce input (~350ms), fetch the URL, and swap **only** the
  results + modals + count. Do **not** swap the toolbar, so the input keeps
  focus while typing. Delegate the `input` listener on `document` so it survives
  swaps.
- **Filter / sort / reset / pagination** — intercept the click, fetch, and swap
  the results **and the toolbar** (so the selected labels and reset visibility
  refresh). These don't hold focus, so swapping the toolbar is fine.
- Re-init any row `⋮` menus on the swapped-in results (fixed Popper strategy).
- `history.replaceState` to keep the URL in sync without flooding history.
- Always fall back to a full navigation if the fetch fails.

```js
async function loadUrl(url, { swapToolbar }) {
  try {
    const res = await fetch(url, { headers: { 'X-Requested-With': 'fetch' } });
    if (!res.ok) throw new Error('Request failed');
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    const surface = swap('.admin-users-surface', doc);
    swap('#adminUserModals', doc);
    swap('#adminUsersCount', doc);
    if (swapToolbar) swap('.admin-users-toolbar', doc);
    initRowMenus(surface);
    window.history.replaceState(null, '', url);
  } catch { window.location.href = url; }   // graceful fallback
}
```

Trade-off to note: this uses `replaceState`, so browser Back won't step through
individual filter states. If a page needs that, switch discrete filter/pagination
clicks to `pushState` + a `popstate` handler.

---

## 5. Reuse checklist

- [ ] Search = `input-group.uc-search-control.uc-compact-search`; page CSS owns
      outer width only.
- [ ] Filters + sort = `uc-sort-toggle admin-user-filter-toggle` with a
      `admin-user-filter-label` (muted) + `uc-sort-value` span.
- [ ] Menu uses `uc-compact-filter-menu`; options use
      `uc-compact-filter-option`; current option also has `.active`.
- [ ] Reset is icon-only (`admin-users-reset`, `bi-arrow-counterclockwise`).
- [ ] For server-filtered lists: live search (focus-preserving) + intercepted
      filter/pagination, with a full-navigation fallback.
- [ ] Every control carries an `aria-label` reflecting its current value.
- [ ] Verify: EJS compiles, CSS braces balanced, `npm test`, `git diff --check`.

---

*Reference: `views/admin/users.ejs` (full live implementation),
`views/student/messages/index.ejs` (search), `views/listings/my-listings.ejs`
(sort). CSS: `public/css/components/forms.css` (`.uc-search-control`,
`.uc-compact-search`, `.uc-compact-filter-*`), `public/css/pages/admin.css`
(`.admin-user-filter-*`, `.admin-users-reset`), `public/css/ux-rebuild.css`
(`.uc-sort-toggle`).*
