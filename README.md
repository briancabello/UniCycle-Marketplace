# UniCycle Marketplace V2

A campus-only marketplace where students list unused items, browse affordable finds,
message sellers, and coordinate local handoffs — with a full admin moderation
workflow behind it. Built with **Express 5, EJS, MySQL, and Clean Architecture**.

> Portfolio project by Brian Cabello. Server-rendered, dependency-injected,
> tested at the use-case layer, and styled by a documented design system.

## Features

**Students** — browse/search the marketplace by category, price, and condition;
create listings through a draft → photos → review flow; track listings on a
task-led dashboard (drafts to finish, rejections to fix); save items for later;
message sellers per listing; manage profile and account.

**Admins** — split-pane listing approvals with side-by-side diff review for edit
requests (rejections require a reason, enforced server-side); Administrator-only
category taxonomy management with direct Active/Hidden visibility controls; paginated,
filterable user management with self-lockout guards; analytics with weekly
signup/listing trends and moderation throughput; support-inquiry triage.

## Architecture

Layered Clean Architecture with one-way dependencies (enforced by
`npm run check:architecture`):

```txt
src/
  domain/          business rules and constants (no framework imports)
  application/     use cases returning ok/fail results
  infrastructure/  MySQL repositories, unit-of-work, bcrypt, Multer, sessions
  interfaces/web/  Express controllers, routes, middleware, command mappers,
                   view models, EJS adapters
  composition/     dependency wiring (single container)
  shared/          result and validation helpers
```

Key rules: controllers never import repositories; routes contain no business
logic; domain/application never import Express, MySQL, or Node built-ins like
`fs`; multi-write workflows go through the MySQL unit-of-work adapter.

Full guide: [docs/architecture/clean-architecture.md](docs/architecture/clean-architecture.md)

## Design system

The UI follows a documented contract: public pages use a **campus bulletin-board**
language (paper cards, editorial type); authenticated pages use a **flat
operations-desk** language (borders over shadows, task-led layouts, semantic
tokens, dark mode driven entirely by `tokens.css`).

- [DESIGN.md](DESIGN.md) — the design contract (tokens, components, anti-patterns)
- [BrandGuidelines.md](BrandGuidelines.md) — palette and typography foundation
- [DESIGN_DRIFT_LOG.md](DESIGN_DRIFT_LOG.md) — recurring mistakes and the permanent rules that fix them
- [docs/CHANGELOG-UX.md](docs/CHANGELOG-UX.md) — dated log of every UX rebuild session

## Getting started

Requirements: Node 20+, MySQL 8.

```bash
cp .env.example .env.local        # fill in MySQL credentials
npm install
npm run db:migrate                # schema + sessions table
npm run db:seed:admin             # first admin account
npm run db:seed:demo              # optional: realistic demo data (idempotent)
npm run db:seed:trust-support     # role accounts + Trust & Support cases
npm run dev                       # nodemon, http://localhost:3002
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` / `npm start` | Run with nodemon / plain node |
| `npm test` | Use-case unit tests (`node --test`) |
| `npm run check:architecture` | Enforce layer boundaries |
| `npm run db:migrate` | Run schema migrations |
| `npm run db:seed:admin` | Seed the first admin |
| `npm run db:seed:demo` | Seed demo students, categories, listings |
| `npm run db:seed:trust-support` | Recreate isolated Trust & Support role accounts and case fixtures |
| `npm run trust:health` | Read-only Trust & Support integrity and operations check |
| `npm run trust:notifications` | Process neutral case-email outbox deliveries |
| `npm run trust:scan-evidence` | Scan quarantined PDF evidence through ClamAV |
| `npm run trust:retention` | Preview retention/expiry work; add `-- --apply` only after backup review |

## Testing

### Trust & Support browser fixtures

Run `npm run db:migrate`, `npm run db:seed:demo`, then
`npm run db:seed:trust-support`. The Trust seeder manages only isolated
`@unicycle.test` accounts and fixed `UC-2026-90xxxx` cases. All accounts use
`TrustDemo123!` unless `SEED_TRUST_SUPPORT_PASSWORD` overrides it:

| Role | Development email |
|---|---|
| Student | `trust.student@unicycle.test` |
| Student with eligible appeal | `reported.student@unicycle.test` |
| Support agent | `support.agent@unicycle.test` |
| Moderator | `moderator@unicycle.test` |
| Senior moderator | `senior.moderator@unicycle.test` |
| Administrator | `administrator@unicycle.test` |

The seed includes open and waiting support requests, listing/account/message
reports, an urgent safety report, a resolved report, an eligible appeal,
moderation history, internal/public communication, and a private attachment
placeholder. The command prints the contextual listing, conversation, received
message, and eligible appeal routes after seeding. These are development
fixtures, never production credentials.

Use cases are tested with in-memory repository stubs — no database needed
(`test/application/`). Covered: auth flows, listing lifecycle (including
transactional image-upload rollback), moderation guards (required rejection
reason, self-lockout prevention), pagination normalization, favorites, analytics
trends, messaging.

## Known limitations (deliberate scope)

- Password reset verifies identity with email + username + date of birth
  (no email delivery service is wired up).
- No offline/PWA support; no real-time messaging (page-refresh based).
- `public/css/ux-rebuild.css` is a shrinking compatibility layer — tokens and
  component files are the source of truth.
