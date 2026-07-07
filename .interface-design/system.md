# UniCycle Interface Design Notes

## Canonical Design Documents

Before changing interface code, read the root `BrandGuidelines.md` and `DESIGN.md`. Use `DESIGN_AUDIT.md` for the current implementation findings and `DESIGN_DRIFT_LOG.md` when correcting recurring mistakes. This file remains a compact working note for Codex interface sessions; it is not the complete design contract.

## Direction

UniCycle v2 uses a flat campus-market workspace language: practical, student-focused, and structured like a campus bulletin board moving into a clean admin tool. Screens should feel grounded, quiet, and useful rather than decorative.

## Depth Strategy

- Use borders and subtle surface shifts only.
- Do not introduce new box shadows, text shadows, glow rings, or floating card treatments.
- Use `--UC-BG-BODY` for page base, `--UC-BG-CARD` for panels, `--UC-BG-ELEVATED` for inset controls or message surfaces, and `--UC-BORDER` / `--UC-BORDER-STRONG` for hierarchy.

## Messaging Patterns

- Student messages use a listing-tied split pane: thread list on the left, active conversation on the right.
- Thread rows include listing thumbnail, peer name, listing title, last-message preview, and an unread count badge.
- Conversation headers must keep listing context visible with thumbnail, title, status, and a link back to the listing.
- Message bubbles stay rectangular and flat. Current-user bubbles use a soft Tuscan Sun border/fill; other-user bubbles use elevated neutral surfaces.
- Message metadata uses monospace styling for timestamps, listing tags, counts, and system labels.
- Mobile messaging stacks thread list above the active conversation.

## Support Patterns

- Admin support uses expandable ticket rows instead of modals for phase 1 triage.
- Public inquiry text and internal admin resolution notes should be visually separated.
- Support actions are internal-only unless an email provider is intentionally added later.
- Status chips use existing badge/status styles: unresolved as urgent, in-progress as pending, resolved as active.

## Public Contact Patterns

- Public contact stays in the landing/public visual system, not the portal shell.
- Contact pages use a simple two-column layout: context note panel plus direct form panel.
- Inputs use existing `.form-control` behavior with flat border focus states.
- Keep public help routing through `/contact`; email links can remain only as secondary footer contact details.

## Spacing And Components

- Use the existing Bootstrap utility rhythm and project components before adding new primitives.
- New page-specific styles should be scoped under `public/css/pages/`.
- Prefer existing `.btn-uc-main`, `.btn-uc-subtle`, `.status-chip`, `.ux-card`, `.form-control`, and `.form-select` classes.
- Keep cards/panels at existing project radii through `--UC-RADIUS-SM` and `--UC-RADIUS-MD`.
