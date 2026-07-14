# Implemented Baseline: Listing-Linked Reports + Support Conversations

Date: 2026-07-10. Status: **implemented baseline.**

Both parts of this brief were implemented in migration 005 and the related
messaging/support vertical slice. This file is retained as historical context.
Future Support, Reports, evidence, moderation, and Appeals work must follow the
canonical [`TRUST-SUPPORT-ROADMAP.md`](TRUST-SUPPORT-ROADMAP.md).

These answer two product gaps Brian raised while reviewing the Support rebuild:

1. *"Should we have a link to the Listing? or the Reported by / Got Reported?"*
2. *"How can a user send a message to the admin? What if they want to follow up
   on an item they submitted? Admin has no Messages, only Support."*

## Original gaps addressed by this implementation

- Before migration 005, `inquiries` had **no listing linkage** — the contact
  form offered only General / Technical types, and reports were free-text
  submissions without a "report this listing" schema contract.
- Before the two-way workflow, Support was **one-way**: an admin could change
  status and write an internal note, but the requester had no in-app reply
  channel or personal inquiry history. Marketplace Messages could not host this
  because threads require a `listing_id` and a buyer/seller pair.

## Part A — Listing-linked reports

**Schema:** `ALTER TABLE inquiries ADD COLUMN listing_id INT NULL,
ADD CONSTRAINT fk_inquiries_listing FOREIGN KEY (listing_id) REFERENCES
listings(id) ON DELETE SET NULL;` plus the `Listing Report` inquiry type.

**Flow:** a "Report listing" action on the listing detail page (auth required)
opens a small form (reason category + message) that posts a `report`-type
inquiry with `listing_id` and the reporter's `user_id`.

**Support UI:** report-type tickets show a listing thumbnail + title linking to
the listing, "Reported by <user>", and the listing's owner ("Got reported").
The admin can jump straight from ticket → listing → moderation action.

## Part B — Support conversations (two-way)

**Schema:** new table `inquiry_replies` (id, inquiry_id FK, sender_id FK,
is_admin BOOL, body VARCHAR(2000), created_at). No change to `inquiries` beyond
Part A.

**Student side:** a "My Support Requests" page (`/dashboard/support`) listing
the logged-in user's inquiries with status, reply thread, and reply box.
Replying to a resolved ticket reopens it. Anonymous (email-only) inquiries
remain one-way by design.

**Admin side:** the ticket body gains a REPLY panel (visible to requester)
alongside the existing INTERNAL NOTE (admins only). Replying notifies the
requester via the existing notification center; student replies notify admins
and reopen Resolved tickets to In Progress.

**Voice rule:** internal notes never leak; the reply panel is clearly labeled
"Visible to requester".

## Sequencing

1. Part A first (small migration, immediate moderation value).
2. Part B second (builds on the same ticket UI).
3. Both follow the standard vertical-slice pattern (migration → repository →
   use case + tests → controller/routes → views) and the notification hooks
   already in place from Session 9t.

Both parts are implemented. Existing databases require the normal approved
`npm run db:migrate` step to apply migration 005 before using the workflow.
