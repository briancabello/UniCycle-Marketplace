# UniCycle Clean Architecture

This project uses a Clean Architecture structure adapted for Express, EJS, and MySQL.

## Dependency Rule

Dependencies point inward:

```txt
interfaces/web -> application -> domain
infrastructure -> application/domain
composition -> everything
domain -> no app/framework dependencies
```

The domain and application layers must not import Express, EJS, MySQL, bcrypt, Multer, sessions, flash messages, or filesystem APIs.

## Layers

### `src/domain`

Pure business rules and constants.

- User roles and account status rules
- Listing ownership, status, visibility, and image-limit rules
- Category visibility and legacy-review status rules

### `src/application`

Use cases. These coordinate domain rules and repository/storage/password ports.

- Auth: registration, login, reset password, change password
- Listings: browse, create, edit, delete, upload images, status changes
- Categories: public Active-category reads plus Administrator-only direct taxonomy management; legacy Proposed/Pending Review records remain resolvable during cleanup
- Admin: moderation, user management, statistics
- Profile, dashboard, and home workflows
- Seller analytics orchestration, including weekly status deltas and 30-day activity series

Application code returns result objects and does not redirect or render views.

### `src/infrastructure`

Concrete technical adapters.

- MySQL connection and repositories
- MySQL unit-of-work transaction adapter
- bcrypt password hashing
- local filesystem listing-image storage
- Multer upload adapter
- MySQL-backed session storage
- Durable listing status and activity events for trustworthy seller analytics
- environment loading

Infrastructure can depend on libraries and external systems.

### `src/interfaces/web`

Express delivery layer.

- Controllers translate HTTP requests into use case input.
- Controllers translate use case results into redirects, flash messages, JSON, or EJS renders.
- Routes bind URLs and middleware.
- Middleware handles request/session concerns.
- DTOs and view helpers shape data for existing EJS views.

### `src/composition`

The composition root wires concrete implementations together.

This is the only place where repositories, use cases, controllers, middleware, and routes are assembled.

## Rules For Future Work

1. Do not import repositories directly inside controllers.
2. Do not put validation or business decisions in routes.
3. Do not import Express, MySQL, bcrypt, Multer, `fs`, or session objects inside `src/domain` or `src/application`.
4. Add new workflows as use cases first, then expose them through controllers.
5. Keep EJS as an outer interface. Views should not drive business rules.
6. Keep database-specific mapping inside infrastructure repositories.
7. If a rule can be stated without mentioning HTTP or SQL, it belongs in domain or application.
8. Multi-write workflows must use the unit-of-work adapter.
9. HTTP form parsing and icon normalization belong in `src/interfaces/web/commands`, not inside use cases.
10. Run `npm run check:architecture` after changing imports across layers.
11. Use `npm test` for focused use-case coverage before broad manual testing.
12. Sale price and seller trend metrics must use `sale_price`, `sold_at`,
    `listing_status_events`, and `listing_activity_events`. Do not infer a sale
    time from `listings.updated_at`, and do not backfill unknown historical sale
    prices with asking prices.
