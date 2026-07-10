# Notification Center Brief

Implemented: 2026-07-10.

## Goal

Replace the derived admin-only header bell with a persistent notification center
that tracks real unread/read state in MySQL.

## Scope

- Add a `notifications` table with recipient, actor, type, polymorphic target,
  message, `read_at`, and `created_at`.
- Generate notifications when:
  - a listing enters pending review,
  - a student submits changes to an active listing for review,
  - a student proposes a new category,
  - a student submits category changes for review,
  - a public or authenticated user submits a support inquiry,
  - a user sends a marketplace message,
  - an admin approves or rejects a listing or listing update request,
  - an admin approves or rejects a category proposal or update request,
  - an admin changes the status of a support inquiry linked to a user account.
- Show latest notifications in the portal header bell for any authenticated user.
- Provide a `/notifications` history page.
- Support mark read, mark all read, and delete actions scoped to the current user.

## Architecture

The feature follows the existing full-stack pattern:

```text
domain/notifications
application/notifications
infrastructure/database/mysql/repositories/notificationRepository.js
interfaces/web/controllers/notificationController.js
interfaces/web/routes/notificationRoutes.js
composition/container.js
```

Event creation happens inside the same unit-of-work transaction as the triggering
workflow. This keeps notification rows consistent with listing submission,
listing update requests, category proposals or updates, support inquiries, and
message-send writes.

Admin notifications are reserved for admin-actionable workflows. Private
marketplace messages notify their recipient, not administrators. Support inquiry
notifications link administrators directly to the matching support ticket.

Admin decisions notify the affected listing owner, category submitter, or linked
support requester inside the same transaction as the decision. Listing rejection
notifications include the public rejection reason. Internal support notes remain
admin-only. Anonymous support inquiries cannot receive in-app notifications
because they have no user account recipient.

Notification action redirects accept internal application paths only. Absolute,
protocol-relative, and malformed external targets fall back to `/notifications`.

## Migration

Run `npm run db:migrate` before using the feature on an existing database. The
idempotent migrator creates `notifications` and its indexes.

## Deferred

This is page-refresh based. It does not include WebSocket, SSE, push
notifications, email notifications, or background polling.
