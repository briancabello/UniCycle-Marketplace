# Brief: Listing-Linked Reports + Support Conversations

Date: 2026-07-10. Status: **awaiting approval — both parts change the schema.**

These answer two product gaps Brian raised while reviewing the Support rebuild:

1. *"Should we have a link to the Listing? or the Reported by / Got Reported?"*
2. *"How can a user send a message to the admin? What if they want to follow up
   on an item they submitted? Admin has no Messages, only Support."*

## Current reality (why these are gaps, not bugs)

- `inquiries` has **no listing linkage** — the contact form only offers
  General / Technical types. "Reports" today are free-text emails-with-a-form.
  There is no "report this listing" concept anywhere in the schema.
- Support is **one-way**: the admin can change status + write an internal note.
  The requester gets a notification on status change (if they have a linked
  account) but there is no channel for an actual reply, and no page where a
  student can see their own inquiries. Marketplace Messages can't host this:
  threads require a `listing_id` and a buyer/seller pair.

## Part A — Listing-linked reports

**Schema:** `ALTER TABLE inquiries ADD COLUMN listing_id INT NULL,
ADD CONSTRAINT fk_inquiries_listing FOREIGN KEY (listing_id) REFERENCES
listings(id) ON DELETE SET NULL;` plus a new inquiry type value `report`.

**Flow:** a "Report listing" action on the listing detail page (auth required)
opens a small form (reason category + message) that posts a `report`-type
inquiry with `listing_id` and the reporter's `user_id`.

**Support UI:** report-type tickets show a listing thumbnail + title linking to
the listing, "Reported by <user>", and the listing's owner ("Got reported").
The admin can jump straight from ticket → listing → moderation action.

## Part B — Support conversations (two-way)

**Schema:** new table `inquiry_replies` (id, inquiry_id FK, sender_id FK,
is_admin BOOL, body TEXT, created_at). No change to `inquiries` beyond Part A.

**Student side:** a "My Support Requests" page (`/dashboard/support`) listing
the logged-in user's inquiries with status + reply thread + reply box while the
ticket is open. Anonymous (email-only) inquiries remain one-way by design —
replying by email needs a mail provider, which stays out of scope.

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

**Approve Part A, Part B, or both, and the next session builds them.**
