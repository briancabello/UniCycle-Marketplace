---
name: unicycle-theme
description: "Guidelines and reference standards for the UniCycle V2 light/dark theme tokens, color palette mapping, and elevation structures."
---

# UniCycle V2 Theme & Styling System Guide

This skill governs styling and color token consistency within the UniCycle Marketplace V2 repository. Use it when styling pages, editing EJS templates, introducing new widgets, or resolving dark theme display bugs.

## Core Rules

1. **Never hardcode hex values**: All styling must query the custom semantic properties in `tokens.css`.
2. **Follow the elevation hierarchy**:
   - Level 0 (Body / Page wrapper): `--UC-BG-BODY` (Graphite `#30323d` in Dark / Paper `#f4f3ee` in Light).
   - Level 1 (Cards, panels, list items): `--UC-BG-CARD` (Solid `#3a3d4a` in Dark / Off-white in Light).
   - Level 2 (Modals, dropdowns, popup menus): `--UC-BG-ELEVATED` (Charcoal `#4d5061` in Dark / Bright cream in Light).
3. **Keep button contrast clean**:
   - Primary buttons (`.btn-uc-main`) utilize Tuscan Sun gold (`#e8c547`).
   - The text color on primary buttons MUST be locked to `--UC-GRAPHITE` (Graphite `#30323d`) to prevent contrast violations.
4. **Subtle borders**:
   - Outline borders on cards, input boxes, and grids use `--UC-BORDER` (which scales opacity dynamically in dark and light modes).

## Token Summary

| Variable | Description | Light Value | Dark Value |
|---|---|---|---|
| `--UC-PRIMARY` | Main Brand Accent | `#e8c547` (Tuscan Sun) | `#e8c547` (Tuscan Sun) |
| `--UC-BG-BODY` | Page background | `#f4f3ee` (Paper) | `#30323d` (Graphite) |
| `--UC-BG-CARD` | Card/panel surface | `rgba(255,255,250,0.92)` | `#3a3d4a` (Solid hybrid) |
| `--UC-BG-ELEVATED` | Modal/Dropdown surface| `#fbfcf7` | `#4d5061` (Charcoal) |
| `--UC-TEXT-MAIN` | Body copy | `#30323d` (Graphite) | `#f2f3ee` |
| `--UC-TEXT-MUTED` | Description/caption copy | `rgba(77,80,97,0.76)` | `#cdd1c4` (Ash Grey) |
| `--UC-BORDER` | Divider outline lines | `rgba(48,50,61,0.13)` | `rgba(205,209,196,0.13)`|
