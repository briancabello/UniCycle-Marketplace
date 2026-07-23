# UniCycle V2 Theme & Styling System

This document outlines the light and dark theme foundation, color tokens, and elevation design standards built around the custom UniCycle color palette.

For the full product design contract, use the root `BrandGuidelines.md` and `DESIGN.md`. The technical source of truth for implemented tokens is `public/css/tokens.css`; this file is a theme overview, not a competing token system.

---

## 1. Core Color Palette

The UniCycle brand system uses a curated 5-color palette, mapping primary, secondary, base, and border actions across light and dark modes:

| Color | Hex | Role in Light Mode | Role in Dark Mode |
|---|---|---|---|
| **Tuscan Sun** | `#e8c547` | Primary Accent / Highlights | Primary Accent / Highlights |
| **Graphite** | `#30323d` | Main Ink / Text | Body Background (L0 Base) |
| **Charcoal** | `#4d5061` | Muted Text / Outline Dividers | Elevated Surfaces (L2 Modals/Dropdowns) |
| **Glaucous** | `#5c80bc` | Secondary Accent / Info Tags | Muted Secondary Accent |
| **Ash Grey** | `#cdd1c4` | Surface Fill / Borders | Muted Text / Strong Outline Borders |

---

## 2. Theme Foundations & Elevation Hierarchy

To prevent visual flattening and ensure clean spatial depth, both themes follow a strict **Elevation Lighting Model** (body $\rightarrow$ cards $\rightarrow$ modals):

```
[Chrome: Sidebar/Header]  -->  [Level 0: Body]  -->  [Level 1: Cards]  -->  [Level 2: Modals/Dropdowns]
   (Darkest — frames)            (Workspace)          (Panels)              (Lightest dark surface)
```

The dark theme uses **four** distinct surface steps so the page, sidebar, header,
cards and elevated surfaces read apart from each other.

### Dark Theme (`[data-bs-theme="dark"]`)
* **Chrome (Sidebar + Header)**: `--UC-BG-SIDEBAR: #20222a;` (Darkest — frames the workspace; `.portal-sidebar`, `.portal-header`, and the public header through `--UC-NAV-BG`).
* **Level 0 (Body Background)**: `--UC-BG-BODY: #252730;` (Workspace / page canvas).
* **Level 1 (Card Background)**: `--UC-BG-CARD: #30333e;` (Cards & panels — clearly lighter than the body).
* **Level 2 (Elevated Background)**: `--UC-BG-ELEVATED: #3a3e4a;` (Modals, dropdowns, selected nav fill).
* **Borders**: `--UC-BORDER: color-mix(in srgb, var(--UC-ASH-GREY) 13%, transparent);` / `--UC-BORDER-STRONG: 23%`.
* **Text Main**: `--UC-TEXT-MAIN: #f2f3ee;` (Clear comfortable off-white).
* **Text Muted / Soft**: `--UC-TEXT-MUTED: #b9bdc3;` / `--UC-TEXT-SOFT: #8f949f;`.

### Light Theme (`:root`)
* **Level 0 (Body Background)**: `--UC-BG-BODY: #f4f3ee;` (Paper base).
* **Level 1 (Card Background)**: `--UC-BG-CARD: rgba(255, 255, 250, 0.92);` (Crisp off-white).
* **Level 2 (Elevated Background)**: `--UC-BG-ELEVATED: #fbfcf7;` (Vibrant light cream).
* **Borders**: `--UC-BORDER: rgba(48, 50, 61, 0.13);` (Subtle Graphite divider).
* **Text Main**: `--UC-TEXT-MAIN: #30323d;` (Graphite ink).
* **Text Muted**: `--UC-TEXT-MUTED: rgba(77, 80, 97, 0.76);` (Charcoal, soft reading ink).

---

## 3. Semantic Variables & Accents

Do not write raw hex colors inside EJS templates or stylesheets. Always utilize the semantic mappings:

* **Primary buttons & interactive CTAs**:
  Use `var(--UC-PRIMARY)` (Tuscan Sun `#e8c547`). 
  * *Important*: Buttons must lock the text ink color to `var(--UC-GRAPHITE)` (Graphite `#30323d`) in both themes to maintain accessibility contrast ratios (> 4.5:1).
* **Links & informational context** (welcome messages, guidance, info badges):
  Use `var(--UC-INFO)` / `var(--UC-ACCENT)` (Glaucous `#5c80bc` Light, `#7da2db` Dark).
  Glaucous is reserved for links/info — it no longer doubles as the success colour.
  Use `var(--UC-ACCENT-STRONG)` for the hover/focus emphasis of quiet text actions
  that intentionally omit underlines.
* **Success states** (Active, Available, Approved, Completed, successful ops):
  Use `var(--UC-SUCCESS)` — a distinct green (`#2f7350` Light, `#69ad87` Dark).
* **Warning / caution** (New, Pending, Awaiting Review):
  Use `var(--UC-WARNING)` (Tuscan Sun).
* **Errors & destructive** (Rejected, Suspended, delete):
  Use `var(--UC-DANGER)` (`#b65b54` Light, `#e07a72` Dark).
* **Current-user message bubbles**:
  Use `var(--UC-MESSAGE-MINE-BG)`. It is an opaque Tuscan Sun surface blend.
  Overlaid message action triggers use `var(--UC-BG-ELEVATED)` for the theme's
  opaque frosted off-white or charcoal treatment. Keep those triggers outside
  the message bubble rather than covering timestamp text.

Soft status fills are derived once in `:root` via `color-mix()` from these
semantic tokens (e.g. `--UC-STATE-SUCCESS-BG: color-mix(in srgb, var(--UC-SUCCESS) 14%, transparent)`),
so they track each role's colour and adapt per theme with no per-theme overrides.

Status must never rely on colour alone — badges always carry readable text, and
the selected nav item keeps a gold accent bar + bold label in addition to colour.

---

## 4. Internal Scrollbars And Native Scheme

The root theme declares exactly one active native scheme: `light` in `:root` and
`dark` under `[data-bs-theme="dark"]`. Do not use `color-scheme: light dark`; the
browser may otherwise choose a dark native scrollbar while the application is
displaying its light palette.

All internal scroll containers inherit the global treatment in
`public/css/utilities.css`. The track and corner are transparent, the thumb uses
`--UC-SCROLLBAR-THUMB`, hover uses `--UC-SCROLLBAR-THUMB-HOVER`, and both axes use
`--UC-SCROLLBAR-SIZE`. This applies automatically to panels, dropdown bodies,
textareas, tables, and horizontal rails. The document scrollbar is intentionally
excluded, while components that deliberately hide a scrollbar may override the
global rule.

---

## 5. CSS Token Mapping File

All tokens are defined inside `public/css/tokens.css`. Make sure to query them using:
```css
.example-class {
    background: var(--UC-BG-CARD);
    border: 1px solid var(--UC-BORDER);
    color: var(--UC-TEXT-MAIN);
}
```

---

*Last updated 2026-07-22 — dark surface hierarchy deepened to four steps
(added `--UC-BG-SIDEBAR`), success separated from glaucous into a dedicated green
(`--UC-SUCCESS`), soft status fills moved to `color-mix()` off the semantic tokens,
the selected nav item changed from a bright white pill to a transparent row with
a gold accent bar, public navigation chrome was aligned to the darkest header
surface, and internal scrollbars were centralized under theme-aware tokens with
an explicit active native color scheme. Verified against
`public/css/tokens.css`.*
