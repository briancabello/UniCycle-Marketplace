# UniCycle Brand Guidelines

Date: 2026-07-07

## 1. Brand Overview

Product name: UniCycle Marketplace.

Product purpose: help students buy, sell, reuse, and coordinate handoffs for everyday campus items.

Target users:

- Students who need affordable school, dorm, transport, and electronics items.
- Students who want to sell unused items quickly.
- Student admins or marketplace moderators who review listings, categories, users, and support requests.

Brand personality:

- Practical, not corporate.
- Friendly, not childish.
- Campus-rooted, not generic ecommerce.
- Accountable, not informal to the point of feeling unsafe.
- Resourceful, not cheap-looking.

Desired user perception:

Users should feel that UniCycle is a student-run campus board with enough structure and moderation to be trusted. The interface should feel familiar to students, direct in workflow pages, and lightly expressive on public discovery pages.

Tone and emotional direction:

- Public pages: optimistic, local, student-centered, and specific.
- Auth and portal pages: calm, clear, compact, and task-focused.
- Admin pages: operational, restrained, and status-led.

## 2. Logo Usage

Current approved mark:

- Wordmark: `UniCycle.` set in Space Grotesk with the period using the primary Tuscan Sun accent.
- Symbol: circular Graphite mark with the custom unicycle SVG in Tuscan Sun.
- Text-only auth mark: `UniCycle.` with the same accented period.

Clear space:

- Keep at least the height of the period or one spacing unit (`--UC-SPACE-4`) around the mark.
- Do not crowd the logo with nav labels, alerts, or decorative badges.

Minimum display size:

- Symbol mark: 38px minimum in application navigation.
- Wordmark: 18px minimum for compact navigation, 28px minimum for auth/header brand moments.

Light-background usage:

- Use Graphite text and symbol fill with Tuscan Sun accent.
- Use the mark on `--UC-BG-BODY`, `--UC-BG-CARD`, or light public paper surfaces.

Dark-background usage:

- Use light text from `--UC-TEXT-MAIN` and keep the Tuscan Sun accent.
- The symbol may keep Graphite only when it has enough border contrast.

Prohibited modifications:

- Do not remove the period from the wordmark.
- Do not recolor the accent period with arbitrary colors.
- Do not add glow, gradient fills, drop shadows, or 3D effects to the logo.
- Do not replace the unicycle symbol with a generic shopping cart, rocket, leaf, or badge icon.

## 3. Colour Palette

The palette must be documented by semantic role, not only by visual labels.

| Token | Value | Semantic role | Approved uses | Prohibited uses |
|---|---|---|---|---|
| `--UC-BG-SIDEBAR` | Light = card, dark `#20222a` | Portal chrome surface | Sidebar + header (darkest frame in dark mode) | Content panels, cards |
| `--UC-BG-BODY` | Light `#f4f3ee`, dark `#252730` | Page background | Body canvas, portal workspace base | Individual badges or CTA fills |
| `--UC-BG-CARD` | Light `rgba(255, 255, 250, 0.92)`, dark `#30333e` | Main panel surface | Cards, panels, form containers, portal surfaces | Decorative overlays without content |
| `--UC-BG-ELEVATED` | Light `#fbfcf7`, dark `#3a3e4a` | Elevated or inset surface | Inputs, dropdowns, modal surfaces, selected nav fill | Page backgrounds |
| `--UC-MESSAGE-MINE-BG` | Theme-derived opaque Tuscan Sun blend | Current-user message surface | Current-user message bubbles | Unrelated controls, status fills, or page surfaces |
| `--UC-TEXT-MAIN` | Light `#30323d`, dark `#f2f3ee` | Primary text | Headings, body, labels where high contrast is needed | Muted metadata |
| `--UC-TEXT-MUTED` | Light `rgba(77, 80, 97, 0.76)`, dark `#b9bdc3` | Secondary text | Help text, descriptions, metadata | Error messages or primary action labels |
| `--UC-TEXT-SOFT` | Light `rgba(77, 80, 97, 0.58)`, dark `#8f949f` | Low-emphasis text | Timestamps, placeholders, disabled hints | Required content |
| `--UC-BORDER` | Theme-specific alpha border | Standard separation | Cards, tables, inputs, nav dividers | Focus indication by itself |
| `--UC-BORDER-STRONG` | Theme-specific stronger alpha border | Emphasized separation | Hover border, selected state, important boundaries | Decorative grid lines everywhere |
| `--UC-PRIMARY` | `#e8c547` | Primary brand accent | Primary CTA fills, selected state, pins/tape accents | Large background washes without purpose |
| `--UC-PRIMARY-DARK` | Light `#b8951f`, dark `#fcd85c` | Accent text | Price marks, section numbers, small brand emphasis | Body text paragraphs |
| `--UC-ACCENT` | Light `#5c80bc`, dark `#7da2db` | Secondary information accent | Info states, links, category/image accents | Competing primary CTA color |
| `--UC-ACCENT-STRONG` | Theme-derived Glaucous/primary-text blend | High-emphasis information accent | Hover/focus emphasis for quiet blue text actions without underlines | Primary CTA fills or status meaning |
| `--UC-SUCCESS` | Light `#2f7350`, dark `#69ad87` (green) | Positive status | Active/Available/Approved/Completed, success alerts | Links or informational context (that is glaucous) |
| `--UC-WARNING` | Tuscan Sun family | Pending or caution status | Pending status, warnings | Primary text on light backgrounds without contrast check |
| `--UC-DANGER` | Light `#b65b54`, dark `#e07a72` | Error or destructive state | Validation errors, reject/delete actions | Non-destructive emphasis |
| `--UC-INFO` | Glaucous family | Links & informational state | Welcome/guidance messages, info badges, links, category context | Positive/success status (that is green) |
| `--UC-FOCUS-RING` | Tuscan Sun alpha | Keyboard focus | `:focus-visible` outlines | Decorative outlines |

Light-theme behavior:

- Light mode uses paper and off-white surfaces with Graphite text.
- Primary action text must remain Graphite on Tuscan Sun.
- Public paper effects may use `--UC-PUBLIC-SURFACE` and documented alpha tokens.

Dark-theme behavior:

- Dark mode uses a four-step surface ladder for depth: sidebar/header chrome (`#20222a`, darkest) → body (`#252730`) → cards (`#30333e`) → elevated (`#3a3e4a`).
- Shadows remain disabled in portal screens; hierarchy comes from surface steps and hairline borders, not shadows.
- Semantic colors are slightly softer to avoid glare; success is a distinct green, and glaucous is reserved for links/info.

## 4. Typography

Font families:

- Body, controls, navigation links, and portal component headings: `DM Sans`, system-ui, sans-serif.
- Display, brand, route titles, and page-level section headings: `Space Grotesk`, `DM Sans`, sans-serif.
- Metadata and data: `ui-monospace`, `SFMono-Regular`, `Menlo`, `Consolas`, monospace.
- Temporal data is always metadata: dates, clock times, relative times, durations, weekday/date separators, date ranges, and lifecycle timestamps use `--UC-FONT-MONO` with tabular numerals. Use semantic `<time datetime="…">` when a machine-readable source date exists; use `.uc-temporal` for formatted strings or duration labels that cannot carry a valid `datetime` value.

Heading scale:

- Public display: `--UC-TYPE-DISPLAY`, used only on landing and public hero moments.
- Page title: `--UC-TYPE-PAGE`, used for portal page titles and public subpage titles.
- Section heading: `--UC-TYPE-SECTION`, used for grouped page sections.
- Component heading: `--UC-TYPE-COMPONENT`, used inside cards and panels.

Body scale:

- Body: `1rem`, line-height `1.6`.
- Supporting text: `0.9rem` to `0.95rem`, line-height `1.5`.
- Metadata/caption: `0.72rem` to `0.82rem`, often monospace or uppercase only when used sparingly.

Font weights:

- Body: 400 or 500.
- Labels and buttons: 600 or 700.
- Space Grotesk headings, brand identity, and display metrics: 500 to 700 only.
- DM Sans component headings, labels, and navigation links: 600 to 800.
- Metadata: 400, 500, or 700; temporal values default to 400, while temporal group labels may use 500. Use tabular numbers for temporal and aligned numeric data.
- Do not request 750 or 850. Do not request Space Grotesk 800 because that weight is not loaded.

Letter spacing:

- Default is `0`.
- Small uppercase metadata may use `0.08em` to `0.22em`.
- Temporal metadata never uses forced uppercase or wide tracking; preserve sentence case with `letter-spacing: 0`.
- Do not use negative letter spacing.

Readable line length:

- Body paragraphs should stay near 60 to 70 characters.
- Form helper text should stay shorter than 52 characters where possible.

Mobile typography behavior:

- Public hero type may use clamp values, but not viewport-only scaling.
- Portal text should stay compact and readable rather than oversized.

## 5. Supporting Visual Identity

Icon style:

- Bootstrap Icons are the operational interface system: portal navigation, header actions, buttons, listing actions, save/bookmark controls, search/filter controls, notifications, messaging, moderation, status, menus, form actions, portal empty states, and ordinary public CTA arrows.
- Lucide is the expressive illustration system. Use it only through `lucideIcon()` for category illustrations, category selection, the category icon picker, public marketplace categories, homepage trust indicators, and established public-board visuals.
- Custom SVG is reserved for the UniCycle wordmark/symbol, theme sun/moon artwork, favicon, and approved brand-specific artwork that is not appropriately available in the installed systems.
- Do not add another icon library, create custom SVG for ordinary controls, or move an established icon to another system merely for visual uniformity.
- Icons must clarify object type, action, status, or navigation. Primary, destructive, important, and uncommon actions pair the icon with visible text.
- Decorative icons are hidden from assistive technology. Meaningful icon-only controls require an accessible name; icon-only status must also expose equivalent text.
- Verify every icon name against the installed dependency version. The detailed implementation contract and approved SVG register live in `docs/ICON-SYSTEM.md`.

Illustration style:

- Use flat campus-board patterns, item photos, placeholders, pins, tape, and paper cues.
- Avoid decorative blobs, abstract gradients, glass panels, and generic SaaS illustrations.

Photography and image treatment:

- Listing images use fixed aspect ratios and object-fit cover.
- Preserve that default for ordinary photos. Only images with an intrinsic portrait ratio of at least 2:1 use the opt-in extreme-portrait guard: cards keep the existing square media footprint with the complete image contained, while detail and moderation previews keep the complete image within a 500px inspection height and shrink the visible boundary to the photo.
- Public placeholder imagery may use pattern blocks when real item images are unavailable.
- Do not crop product/listing imagery so severely that item inspection is impossible.

Chart and data styling:

- Use Graphite/Ash neutral structure, Tuscan for emphasis, Glaucous for informational data.
- Do not add rainbow chart palettes.

Texture and pattern usage:

- Allowed only on public board surfaces when it supports the physical campus-board metaphor.
- Not allowed in admin tables, forms, or operational panels.
