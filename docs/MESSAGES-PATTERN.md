# Messaging / Thread List — Component Spec

The two-pane messaging layout and, most importantly, the **thread row with a
hover-revealed `⋮` action**. Proven on `views/student/messages/index.ejs` with
styles in `public/css/pages/messaging.css`.

The hover-reveal rules here are the hard-won part — they solve a recurring
conflict between "full-width text when idle" and "a clean action affordance on
hover" without ghosting, seams, or dead space. Reuse them for any hoverable list
row that reveals an action (inbox rows, notification rows, etc.).

Companion docs: `SEARCH-AND-FILTERS-PATTERN.md`, `ADMIN-TABLE-PATTERN.md`.

---

## 1. Layout

```
.message-workspace            grid: [thread list panel] [conversation panel]
  .thread-list-panel          bg --UC-BG-CARD, 0.5px --UC-BORDER
    .thread-tools             grid: [search] [filter buttons]  (see Search doc)
    .thread-list              scroll area of .thread-item rows
  .conversation-panel         bg --UC-BG-CARD, 0.5px --UC-BORDER
```

Both panels use `background: var(--UC-BG-CARD)` with a `0.5px solid var(--UC-BORDER)`
hairline — the standard card treatment. The search box in `.thread-tools` reuses
the shared control from the Search & Filters spec.

---

## 2. Thread row states

```html
<div class="thread-item is-active|is-unread|is-pinned …" data-thread-id="…">
  <a href="…" class="thread-item-link">
    <span class="message-listing-thumb">…thumbnail…</span>
    <span class="thread-item-copy">
      <span class="thread-item-topline">
        <strong>Peer name</strong>
        <span class="thread-item-meta">
          <i class="bi bi-pin-angle-fill thread-pin-indicator"></i>   <!-- if pinned -->
          <time class="thread-date">7/11</time>
        </span>
      </span>
      <span class="thread-item-title">Listing title</span>
      <span class="thread-item-preview">You: last message…</span>
    </span>
  </a>
  <div class="dropdown thread-item-actions">
    <button class="thread-action-toggle" data-bs-toggle="dropdown">
      <i class="bi bi-three-dots-vertical"></i>
    </button>
    …menu…
  </div>
</div>
```

Row background = state colour (all sit over the opaque `--UC-BG-CARD` panel):

| State      | Background                 |
|------------|----------------------------|
| Hover/read | `var(--UC-SURFACE)`        |
| Active     | `var(--UC-STATE-WARNING-BG)` (gold) |
| Unread     | `var(--UC-STATE-INFO-BG)` (blue) |

The `.thread-item-link` is a 2-col grid (`3.25rem` thumb + `minmax(0,1fr)` copy).
Title and preview are single-line with ellipsis. The thumbnail sits `1rem` from
the left edge (link left padding).

---

## 3. The hover-reveal action — the important part

Goal: **idle rows use full width** (date flush right, no reserved gutter), and
**on hover** the `⋮` appears without ghosting text, cutting a word, or leaving
dead space.

The `⋮` is an absolutely-positioned overlay with a **transparent** background —
never a mask. Nothing is covered because the row *makes room on hover* and the
text simply stops before the toggle.

```css
/* Idle: full width; the date is flush right, no gutter. */
.thread-item-link {
  padding: 0.65rem 1rem;
  transition: padding-right var(--UC-MOTION-FAST) var(--UC-EASE-STANDARD);
}

/* The ⋮ overlay: transparent (row shows through — no seam/ghost). Right pad is
   small so the *centered* toggle's dots land ~1rem from the edge, mirroring the
   thumbnail's 1rem gutter on the left. */
.thread-item-actions {
  position: absolute; inset-block: 0; right: 0;
  display: flex; align-items: center; justify-content: flex-end;
  z-index: 2;
  background: transparent;
  padding-inline: 0.25rem;
}
.thread-action-toggle { width: 1.5rem; height: 1.75rem; /* small visible box */ }
/* Invisible, larger hit target — but not so large it overlaps the text tail. */
.thread-action-toggle::before { content:""; position:absolute; top:50%; left:50%;
  width: 2.25rem; height: 2.25rem; transform: translate(-50%,-50%); }

@media (hover: hover) and (pointer: fine) {
  .thread-item-actions { opacity: 0; pointer-events: none; visibility: hidden; }
  .thread-item:hover .thread-item-actions,
  .thread-item:focus-within .thread-item-actions,
  .thread-item-actions:has(.thread-action-toggle.show) {
    opacity: 1; pointer-events: auto; visibility: visible;
  }

  /* Make room for the ⋮ on hover only (text truncates before it)… */
  .thread-item:hover .thread-item-link,
  .thread-item:focus-within .thread-item-link,
  .thread-item:has(.thread-action-toggle.show) .thread-item-link {
    padding-right: 2.25rem;
  }
  /* …and hide the whole meta (pin + date together) so nothing drifts left of
     the gutter and the ⋮ owns that top-right spot. */
  .thread-item:hover .thread-item-meta,
  .thread-item:focus-within .thread-item-meta,
  .thread-item:has(.thread-action-toggle.show) .thread-item-meta {
    visibility: hidden;
  }
}

/* Touch (no hover): the ⋮ is always visible, so reserve the gutter permanently. */
@media (hover: none), (pointer: coarse) {
  .thread-item-link { padding-right: calc(var(--UC-SPACE-4) + var(--UC-CONTROL-HEIGHT)); }
  .thread-item-actions { background: transparent; }
}
```

**Why each piece exists (lessons learned):**

- **Transparent overlay, not an opaque/gradient mask.** Masks either ghost
  (translucent tokens like `--UC-SURFACE` are semi-transparent, so text bled
  through) or cut a word mid-glyph (opaque) — both looked wrong. Reserving space
  means there's nothing under the `⋮` to cover.
- **Reserve on hover only.** A permanent gutter left visible dead space on idle
  rows; reserving only on hover keeps idle rows full width.
- **Hide the whole `.thread-item-meta`, not just the date.** Hiding only the
  date (with `visibility:hidden`) kept its space, so a pinned row's pin drifted
  far left of the empty slot. Hiding the meta hides pin + date together.
- **Small visible toggle + capped `::before` hit target.** The dots must sit
  ~1rem from the edge (matching the thumbnail); the hit target is enlarged with
  `::before` but capped at `2.25rem` so it doesn't overlap the text tail and
  cause mis-clicks.

Active toggle = **icon-only gold**, no background (matches the admin `⋮`):

```css
.thread-action-toggle:hover,
.thread-action-toggle.show,
.thread-action-toggle[aria-expanded="true"] {
  background: transparent;
  color: var(--UC-PRIMARY-DARK);
}
```

---

## 4. Tuning the ⋮ position

Two values control the left/right balance around the toggle; adjust these only:

- **`.thread-item-actions { padding-inline }`** — smaller right pad moves the
  dots closer to the right edge (toward the thumbnail's 1rem gutter).
- **hover `.thread-item-link { padding-right }`** — smaller value pulls the text
  closer to the `⋮` (less gap on its left). Keep it ≥ the `::before` half-width
  so the text tail can't trigger the toggle.

---

## 5. Reuse checklist

- [ ] Panels use `--UC-BG-CARD` + `0.5px var(--UC-BORDER)`; search reuses the
      shared control.
- [ ] Row background encodes state (hover/active/unread) over the card.
- [ ] `⋮` overlay is **transparent**; never a mask over text.
- [ ] Full width idle; reserve the gutter + hide `.thread-item-meta` on hover.
- [ ] Touch devices reserve the gutter permanently.
- [ ] Dots land ~1rem from the edge (mirror the left thumbnail gutter).
- [ ] `::before` hit target capped so it doesn't overlap the text tail.
- [ ] Active toggle = gold icon, transparent background.
- [ ] Verify: EJS compiles, CSS braces balanced, `npm test`, `git diff --check`.

---

*Reference: `views/student/messages/index.ejs`,
`public/css/pages/messaging.css` (`.thread-item*`, `.thread-action-toggle`).*
