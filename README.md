# UniCycle Marketplace

Campus-only marketplace built with Express, EJS, MySQL, and a Clean Architecture structure.

## Architecture

The project has been refactored from MVC into layered Clean Architecture:

```txt
src/
  domain/          business rules and constants
  application/     use cases and workflow orchestration
  infrastructure/  MySQL, transactions, sessions, bcrypt, Multer, file storage
  interfaces/web/  Express controllers, routes, middleware, command mappers, EJS adapters
  composition/     dependency wiring
  shared/          result and validation helpers
```

Read the full architecture guide:

- [Clean Architecture Documentation](docs/architecture/clean-architecture.md)

## Key Commands

```bash
npm run check:architecture
npm test
npm run db:migrate
npm run dev
```

Run `npm run db:migrate` before starting the app after pulling architecture changes. The migration creates the MySQL-backed `sessions` table used by the session store.

## Architecture Rules

- Controllers do not import repositories directly.
- Routes do not contain business logic.
- Domain and application layers do not import Express, EJS, MySQL, bcrypt, Multer, sessions, flash, `fs`, or `path`.
- Multi-write workflows use the MySQL unit-of-work adapter.
- HTTP form parsing and command mapping stay in `src/interfaces/web/commands`.
- Database-specific mapping stays in infrastructure repositories.
