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
[Level 0: Body Bg]  -->  [Level 1: Cards & Panels]  -->  [Level 2: Modals & Dropdowns]
   (Darkest base)           (Slightly lighter surface)         (Lightest dark surface)
```

### Dark Theme (`[data-bs-theme="dark"]`)
* **Level 0 (Body Background)**: `--UC-BG-BODY: #30323d;` (Solid Graphite base).
* **Level 1 (Card Background)**: `--UC-BG-CARD: #3a3d4a;` (Opaque hybrid dark gray, preventing scroll text bleed).
* **Level 2 (Elevated Background)**: `--UC-BG-ELEVATED: #4d5061;` (Charcoal, making modals and dropdowns stand out naturally).
* **Borders**: `--UC-BORDER: rgba(205, 209, 196, 0.13);` (Subtle Ash Grey divider).
* **Text Main**: `--UC-TEXT-MAIN: #f2f3ee;` (Clear comfortable off-white).
* **Text Muted**: `--UC-TEXT-MUTED: #cdd1c4;` (Ash Grey, high legibility for body copy).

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
* **Secondary links & info tags**:
  Use `var(--UC-ACCENT)` (Glaucous `#5c80bc` in Light, `#7da2db` in Dark).
* **Success states & active listings**:
  Use `var(--UC-SUCCESS)` (Glaucous blue variants to fit the brand palette).
* **Errors & warnings**:
  Use `var(--UC-DANGER)` (`#b65b54` in Light, `#e07a72` in Dark).

---

## 4. CSS Token Mapping File

All tokens are defined inside `public/css/tokens.css`. Make sure to query them using:
```css
.example-class {
    background: var(--UC-BG-CARD);
    border: 1px solid var(--UC-BORDER);
    color: var(--UC-TEXT-MAIN);
}
```

---

*Last verified against `public/css/tokens.css`: 2026-07-08 — all palette hexes, light/dark elevation tokens (body/card/elevated/border/text), and semantic accent/success/danger mappings match. No drift.*
