# UX Polish Phase — Marketplace, Detail, Approvals & System Consistency

Date: 2026-07-10 (Opus, continuing the UX polish phase after the Listing
Approvals rebuild). This document captures the design decisions, consistency
rules, patterns, and per-area changes made in this phase so the next
implementation (Notification Center) can proceed cleanly.

Binding spec: `DESIGN.md` (updated §9 this phase). Running log: `docs/HANDOFF.md`.
Drift entries: `DESIGN_DRIFT_LOG.md`.

---

## 1. Design language established this phase

### Shape — "softly rounded rectangles"
One radius language across the app (see DESIGN.md §9):

- 8px (`--UC-RADIUS-SM`): buttons, inputs, chips, badges, tags, status pills,
  overlay pills (photo-count, "% off"), segmented-tab links, thumbnails.
- 12px (`--UC-RADIUS-MD`): cards, panels, dropdowns, review containers.
- Pills (999px) are **restricted** to the theme toggle and genuinely circular
  primitives (count bubbles, avatars, status dots, circular icon buttons).

### Borders — hairline, border-first
- 0.5px hairline borders on cards, `btn-uc-subtle`/`btn-uc-outline`, inputs,
  and dividers.
- Filled buttons (`btn-uc-main`/Approve, `btn-danger`/Reject) have **no border**
  — the colour fill is the affordance.
- Elevation stays border-first; the ONLY sanctioned shadow is a very light
  `0 1px 2px` raising the active segmented-tab pill.

### Colour / status
- Status chips use the shared `.status-chip` + `status-*`/`badge-soft-*`
  modifiers — one source of truth, no per-page variants.
- Tab count badges share one colour (`badge-soft-warning`); the inactive tab's
  badge is muted (neutral fill) rather than the loud accent.

### Images — graceful fallback everywhere
Pattern: a light-tone fallback layer sits behind the `<img>`; on `onerror` the
image is hidden and the tone placeholder (glaucous/ash gradient + centred icon)
shows. Used on listing detail gallery, Similar Items, and marketplace cards.
Primary images use `object-fit: cover` (fill, no letterbox/grey bands) —
the blurred-backdrop experiment was rejected because the source photo's white
background produced grey side bands.

### Motion / interaction
- ⋮ action menus: bare dots by default (regular text colour, transparent bg),
  a faint embossed background + hairline border on hover / focus / open.
- Segmented tabs: compact softly-rounded rectangles, active tab is a raised
  white pill (light shadow), inactive is transparent.

---

## 2. Reusable patterns introduced

| Pattern | Where | Notes |
|---|---|---|
| Content width cap | `.portal-main-inner` (max-width 1440px, centred) | Every portal page renders into it — fixes edge-to-edge stretch on wide desktops. Full-bleed background stays on `.portal-main`. |
| Auto-fill card grid | `.market-listing-board` | `repeat(auto-fill, minmax(min(100%, clamp(14rem,20vw,17rem)), 1fr))`; reused by Marketplace browse **and** My Listings. Clamped media height so tall images don't balloon cards. |
| Image fallback | `.market-listing-noimg`, `.listing-gallery-fallback`, `.listing-mini-fallback` | Tone layer behind img + `onerror` hide. |
| Collision-proof uploads | `multerListingUpload.js` | `crypto.randomBytes(16)` hash in filename; extension allow-list. |
| ⋮ row action menu | `.admin-action-toggle` + `.admin-action-menu` | Preview/Approve/Reject as labelled icon items. Requires the card NOT be `overflow:hidden` (rounded inner list items instead). |
| Sticky decision bar | `.approval-footerbar` | Preview (left), Reject + Approve (right, Approve emphasised), pinned to card bottom. |
| Segmented pill tabs | `.nav-tabs` override in `ux-rebuild.css` | Replaces Bootstrap's blue underline tabs app-wide. |

---

## 3. Per-area changes

### Marketplace browse (`views/listings/index.ejs`, `pages/marketplace.css`)
- Auto-fill grid + clamped `.market-listing-media` height (cards no longer huge
  on wide screens).
- Removed `mix-blend-mode: multiply` (it greyed real photos); clean `cover`.
- Media restructured: fallback layer behind, image on top (`onerror` hides),
  category label moved to its own `.market-listing-tag` class (was a bare
  `<span>` colliding with the fallback icon's positioning).

### Listing detail (`views/listings/details.ejs`, `utilities.css`)
- Gallery mirrors the approvals review: bordered main frame + photo-count pill +
  a clean thumbnail **row below** (was an overlapping tinted band). Thumbs are
  `<button data-full>` with a click-to-swap script.
- Main image `object-fit: cover` (fill, no grey bands).
- Status badge normalised to the shared `.status-chip` (no bespoke dot).
- Similar Items: graceful image fallback (root cause: `placeholder.jpg` was an
  SVG mislabelled `.jpg`, and seed listings point at missing files — so both the
  image and fallback failed).
- View Profile button: plain, centred, no icon (per iteration).

### Portal layout (`views/layouts/main.ejs`, `ux-rebuild.css`)
- `.portal-main-inner` width cap fixes stretch on Dashboard, My Listings, Saved,
  Messages, Profile, Listing Approvals, Categories, Manage Users, Analytics,
  Support — all at once (shared container).

### Admin Dashboard (`views/admin/dashboard.ejs`, `pages/admin.css`)
- Moderation Queue + Category Proposals actions → ⋮ menus (Preview/Approve/Reject).
- `.admin-queue` no longer `overflow:hidden` (would clip the menu); inner list
  edges rounded instead.

### Listing Approvals (`views/admin/approvals.ejs`, `pages/admin.css`, `ux-rebuild.css`)
- Filter tabs → segmented pill (no bottom border); both tab badges same gold,
  inactive badge muted.
- Queue thumbnails: `flex-shrink:0` + `cover` so they stop squishing in the
  narrow column; radius tokenised to 8px (was Bootstrap `.rounded` 4px).
- Removed the yellow left-bar on the active/arrow-selected queue item.
- Removed the "New listing submission" chip.
- Buttons moved to a sticky bottom action bar (Preview / Reject / Approve).
- Category proposal card redesigned: icon-leading header, name + compact "New"
  chip, "Submitted by X • date" beside the tag; description block; "New" (not
  "New category proposal"), "Edit" (not "Edit request").
- All borders on this surface → 0.5px hairline; gallery / specs / diff panels /
  seller / dividers consistent at MD/SM radii.

### Global components
- `.btn` is now `inline-flex` centred (fixes text-only buttons like "View all"
  whose labels were top-pinned against `min-height`).
- Alert dismiss button: centred inside the compact banner; Bootstrap's blue
  focus ring removed.
- Cards + subtle/outline buttons: 0.5px hairline borders.

---

## 4. Verification gate (run for any change)

```bash
# compile all views
node -e "const ejs=require('ejs'),fs=require('fs');require('child_process').execSync('find views -name \"*.ejs\"').toString().trim().split('\n').forEach(f=>ejs.compile(fs.readFileSync(f,'utf8'),{filename:f}))" && echo views-ok
# CSS brace balance (per edited file)
node -e "const s=require('fs').readFileSync(process.argv[1],'utf8');const o=(s.match(/{/g)||[]).length,c=(s.match(/}/g)||[]).length;console.log(o===c?'OK':'BAD')" <file>
npm test                    # 31/31
npm run check:architecture
git diff --check
```

All changes this phase are frontend (EJS/CSS); backend tests remained 31/31.

---

## 5. Open / deferred

- **Tall portrait images** in the approvals review still crop under `cover` —
  accepted for now (user: "forget it"). Only clean fix reintroduces letterbox
  padding, which the user disliked.
- **Slug URLs** for listings deferred. Recommendation: hybrid `/listings/13-title`
  (parse leading id, ignore slug tail) — no DB migration, old URLs keep working.
- **Hairline border migration**: DONE (Session 9r) — all `1px solid` borders
  across the 16 `public/css` files are now `0.5px`; only `1px dashed` decoratives
  remain.
- **Live QA gaps**: edit-request diff view and multi-photo galleries need richer
  seed data; the browser session flips between admin/student during QA.
