# UniCycle Trust & Support Roadmap

- **Status:** Canonical implementation and operating roadmap
- **Last reviewed against the repository:** 2026-07-14
- **Scope:** Help Centre, Safety Centre, support cases, contextual reports,
  message evidence, moderation, appeals, notifications, privacy, accessibility,
  and production operations.

This document is the source of truth for Trust & Support implementation and
operations. The shared case system now replaces inquiry-only planning while
retaining legacy inquiry tables read-only for reconciliation and rollback.
Product and engineering work must follow the release gates here instead of
building Support, Reports, and Appeals as unrelated systems.

### Implementation progress

- **Releases A–B implemented (2026-07-14):** the repository now has the shared
  case schema and idempotent legacy backfill; tracked student support;
  contextual listing, account, and conversation reports; immutable snapshots;
  private evidence; separate user blocking; staff queues; internal notes; audit
  events; assignment; priority; linked safety reports; and reversible,
  human-reviewed enforcement. `/dashboard/support` remains a compatibility
  redirect to `/support/cases`.
- **Release C implementation foundation complete (2026-07-14):** subordinate
  staff classifications and use-case permissions, independent 30-day appeals,
  second approval for permanent suspension, audited reversals, case-targeted
  notifications, a neutral email outbox with retry/dead-letter state, private
  PDF quarantine and ClamAV worker, same-origin write protection, submission
  throttling and server-issued idempotency keys, retention holds and dry-run
  retention jobs, service deadlines, health monitoring, and privacy-safe
  operational metrics are implemented.
- **Release C operating gates remain:** production SMTP and malware-scanner
  configuration, scheduled workers, backup/restore exercises, and full manual
  accessibility/security verification must pass in the deployment environment.
  These are operational release gates, not permission to bypass the controls.
- **Release D remains intentionally disabled:** no automatic AI enforcement,
  mandatory geolocation, public reliability scoring, or shadow banning was
  introduced. Optional safe-swap and human-reviewed triage experiments require
  the Phase 8 evidence, privacy, bias, notice, override, and rollback review.

### Operations commands

- `npm run db:migrate` applies the additive case, permission, outbox, scan, and
  retention-hold schema and reconciles legacy inquiries without deleting them.
- `npm run trust:health` is read-only and reports invalid references,
  incomplete reports, missing private files, urgent overdue cases, dead-letter
  email, and exhausted evidence scans.
- `npm run trust:notifications` processes up to 25 neutral case-email outbox
  records with retry and dead-letter handling.
- `npm run trust:scan-evidence` processes quarantined PDFs through the command
  configured by `CLAMDSCAN_PATH`; an unavailable scanner leaves the PDF private
  and unavailable rather than bypassing inspection.
- `npm run trust:retention` is dry-run by default. `-- --apply` expires elapsed
  actions, removes eligible 12-month case content/evidence, and removes eligible
  24-month audit history only when no retention hold applies.

Production schedules must serialize each worker, alert on non-zero health
counts, and record backup/restore evidence before retention `--apply` is enabled.

## 1. Product direction

UniCycle will use one case-management foundation with separate entry points and
operational queues:

- **Support** handles product help, technical problems, and feedback.
- **Reports** handle possible fraud, harassment, safety issues, prohibited
  items, and other policy concerns.
- **Appeals** review an eligible moderation action without rewriting its
  original history.
- **Marketplace messages** remain private conversations between students.
  Authorized administrators receive preserved evidence through a case; they do
  not enter or modify the original conversation.

The first implementation goal is not to build every screen at once. It is to
establish a trustworthy case identity, permission model, timeline, and migration
path, then add one complete vertical slice at a time.

## 2. Current repository baseline

The current application is an Express 5, EJS, MySQL, and Bootstrap application
using the Clean Architecture boundaries documented in
[`architecture/clean-architecture.md`](architecture/clean-architecture.md).

### 2.1 Existing data and behavior

| Area | Current implementation | Limitation to address |
| --- | --- | --- |
| Help and Safety | `/support`, article list/detail, and `/support/safety` render structured repo-authored guidance with server-side search and progressive suggestions. `/safety` and `/safety-tips` are aliases. | Content remains intentionally code-reviewed; editorial publishing is deferred until a real workflow is justified. |
| Public contact | `/contact` creates an internal shared case with no authenticated participant and stores only the contact email needed for handling. | Anonymous requests are intentionally one-way and do not have secure case access. |
| Student support | `/support/contact`, `/support/cases`, and case detail provide tracked requests, derived public status, replies, evidence, and UC references. | Deployment still needs full assistive-technology and mobile-device acceptance testing. |
| Admin support | `/admin/support` is a case queue with assignment, priority, status, public replies, information requests, internal notes, and audit history. | Response templates and richer team workload views remain optional operational enhancements. |
| Listing/account reports | Contextual forms create normalized report cases with verified subjects and immutable snapshots. | Dedicated transaction and meetup entities remain deferred; structured answers link to current marketplace context. |
| Conversation reports | The reporter must be a participant; a bounded message window is captured as immutable evidence while the original chat remains private. | Per-message selection can be expanded without granting unrestricted chat browsing. |
| Marketplace messaging | `user_blocks` and case-linked messaging restrictions prevent new contact while preserving readable history and evidence. | Unblock controls can be expanded where product research demonstrates need. |
| Notifications | Existing notifications use case/action targets; sensitive case email uses `notification_deliveries` with neutral content, retries, and dead-letter state. | Production must schedule the worker and configure SMTP monitoring. |
| Moderation | Case-linked actions require verified targets and written reasons; permanent suspension needs a distinct eligible approver; appeals create audited reversals. | Policy owners must maintain reason guidance and review reversal/appeal metrics. |
| Authentication | `student`/`admin` remains stable; admins receive support-agent, moderator, senior-moderator, or administrator classification beneath it. | Staff onboarding and periodic access review are deployment responsibilities. |
| Uploads | Private JPG/PNG/WebP evidence is signature-validated; PDFs remain quarantined until the configured ClamAV worker passes them. | Production must provide and monitor the scanner; unscanned PDFs are never downloadable. |

The case workspaces evolve the established split-pane, flat, border-driven
Support pattern and must continue to follow [`../DESIGN.md`](../DESIGN.md),
[`../BrandGuidelines.md`](../BrandGuidelines.md), and
[`THEME-SYSTEM.md`](THEME-SYSTEM.md).

### 2.2 Existing contracts that remain valid

- `/contact` remains available for unauthenticated general inquiries.
- Anonymous inquiries remain one-way; they do not receive an insecure public
  tracking URL.
- Authenticated support conversations remain distinct from buyer-seller
  marketplace messages.
- Internal notes are never exposed in student payloads or templates.
- Marketplace messaging stays server-rendered with form actions and the current
  JSON enhancement where already implemented. WebSockets are not a dependency.
- Controllers do not import repositories. Multi-write case operations use the
  MySQL unit-of-work adapter.

## 3. Frozen product and policy decisions

These decisions are defaults for implementation. Changing one requires updating
this roadmap before changing schema or behavior.

### 3.1 Case vocabulary

Case types:

- `support`
- `technical_issue`
- `feedback`
- `report`
- `appeal`

Initial verified subject types:

- `listing`
- `account`
- `conversation`
- `message`
- `moderation_action`
- `other`

Meetup and transaction incidents initially link to an authorized listing or
conversation and store structured incident answers. They do not pretend a
dedicated meetup or transaction entity exists. Add those target types only when
the product records those entities.

### 3.2 Authentication and visibility

- Help and Safety content is public.
- `/contact` accepts anonymous general inquiries and remains one-way.
- Tracked support requests, reports, case replies, attachments, and appeals
  require authentication.
- Students can access only cases in which they are an authorized participant.
- A reported student cannot discover the reporter's identity through case
  pages, notices, notification text, URLs, logs exposed to students, or exports.
- Staff-only notes, internal status, suggested priority, related-case signals,
  and investigation data are excluded from student-facing view models.

### 3.3 Report changes and withdrawal

- The original report statement, reason, structured answers, subjects, and
  evidence selection are immutable after submission.
- A reporter may add public case replies and additional evidence.
- A reporter may withdraw a non-safety report before any enforcement action.
- Safety reports, cases with an action, and preserved audit history cannot be
  deleted by withdrawal. Withdrawal changes case status and records an event.
- Report count alone never proves misconduct and never triggers punishment.

### 3.4 Retention

- Closed case messages, private image attachments, and evidence snapshots are
  retained for 12 months after closure.
- Audit events and moderation-action history are retained for 24 months.
- A documented legal, safety, or operational hold pauses deletion for the
  affected records.
- Retention jobs must delete only authorized content, retain required audit
  facts, record their own result, and support a dry-run mode.
- These are application defaults pending campus, legal, and privacy review.

### 3.5 Appeals and permanent actions

- Eligible actions can be appealed for 30 days after notice.
- Release B permits only reversible enforcement: education, warning, listing
  hide/remove/restore, and temporary account or messaging restrictions.
- Permanent suspension is disabled until Release C permissions and confirmation
  controls exist.
- A permanent action requires an eligible second approver who is not the
  proposing moderator. Development fixtures must include distinct staff
  accounts for this workflow.
- An appeal reviewer must differ from the original moderator in every
  environment.
  Reversal creates a new audited action; it never edits the original action.

## 4. Target information architecture

### 4.1 Student and public routes

| Route | Access | Purpose | Release |
| --- | --- | --- | --- |
| `/support` | Public | Help and Safety entry point | A |
| `/support/articles` | Public | Search and browse repo-authored articles | A |
| `/support/articles/:slug` | Public | Read one article | A |
| `/support/safety` | Public | Safety Centre and emergency guidance | A |
| `/support/contact` | Authenticated | Submit a tracked support request | A |
| `/support/report` | Authenticated | General or contextual report wizard | B |
| `/support/cases` | Authenticated | Student's support, report, and appeal activity | A |
| `/support/cases/:caseId` | Authorized participant | Case detail, replies, evidence, and outcome | A |

Context is passed through `targetType` and `targetId` or a contextual listing or
conversation endpoint. The server loads the target and confirms the student is
allowed to reference it; it never trusts a pasted URL or arbitrary identifier.

### 4.2 Admin routes

| Route | Purpose | Release |
| --- | --- | --- |
| `/admin/support` | Support, technical issue, and feedback queue | A |
| `/admin/support/:caseId` | Support case workspace | A |
| `/admin/reports` | Moderation queue | B |
| `/admin/reports/:caseId` | Investigation and reversible enforcement workspace | B |
| `/admin/appeals` | Appeal queue | C |
| `/admin/appeals/:caseId` | Appeal review workspace | C |
| `/admin/moderation-history` | Audited action and case-event search | C |

### 4.3 Compatibility during cutover

- `/safety` and `/safety-tips` remain aliases for `/support/safety`.
- `/dashboard/support` remains an authenticated alias for `/support/cases` until
  links, notifications, and bookmarks have been migrated.
- Existing listing and conversation report POST routes remain supported for one
  release. They create a case with reason `other`, verified context, and a
  snapshot while the visible UI moves to the full report wizard.
- `/admin/support` remains canonical for support staff and changes from inquiry
  IDs to case IDs only after the backfill reconciliation gate passes.
- Compatibility aliases must preserve authorization and must not expose legacy
  inquiry identifiers as access credentials.

## 5. Shared case model

### 5.1 Core records

| Record | Responsibility |
| --- | --- |
| `cases` | Internal ID, `UC-YYYY-NNNNNN` reference, type, internal status, suggested/final priority, creator, assignee, server-issued submission key, SLA timestamps, closure, and optional legacy inquiry ID. |
| `support_case_details` | Topic, diagnostics, preferred response method, optional one-way contact email, and product context. |
| `report_case_details` | Normalized reason, incident answers, immediate-danger flag, and withdrawal state. |
| `appeal_case_details` | Original action, appeal statement, new evidence, reviewer, and outcome. |
| `case_participants` | Requester, reporter, reported student, staff responder, reviewer, and other authorized participants. |
| `case_subjects` | Validated links to listings, accounts, conversations, messages, moderation actions, or other approved subjects. |
| `case_messages` | Student-visible case communication and information requests. |
| `case_internal_notes` | Staff-only investigation notes with author and timestamp. |
| `case_attachments` | Private file metadata, owner, validation/scan state, storage key, and retention state. |
| `case_evidence_snapshots` | Immutable JSON snapshots of the reported object and selected context, including capture time and source IDs. |
| `case_events` | Append-only actor, event, target, before/after data, reason, and timestamp. |
| `case_links` | Duplicate, related, converted-from-support, parent-appeal, and merged relationships. |
| `moderation_actions` | Action, target, policy reason, duration, internal/student explanations, actor, approval, and reversal relationship. |
| `user_blocks` | Unique blocker/blocked-student pair and timestamps, independent of reports. |

`notifications` remains the notification store. Add case notification types and
`target_type = 'case'`; do not create a parallel case-notification table.

Help and Safety content is structured, repo-authored data in Release A rather
than EJS-only prose or database-managed content. Each article has a stable slug,
category, title, summary, searchable keywords, body sections, related slugs,
safety note, and reviewed/updated date. Database publishing is deferred until a
real non-developer editorial workflow is required.

### 5.2 Identifiers and statuses

The public reference is generated only after insertion and uses
`UC-YYYY-NNNNNN`. Authorization always uses the authenticated participant and
the internal case record; a case reference is not a secret.

Internal statuses:

- `new`
- `triaged`
- `assigned`
- `in_progress`
- `investigating`
- `waiting_on_requester`
- `waiting_on_reported_student`
- `escalated`
- `action_taken`
- `resolved`
- `closed`
- `reopened`
- `withdrawn`

Student-facing status is derived in the domain/application layer and is not a
second database value that can drift:

| Internal status | Student-facing status |
| --- | --- |
| `new`, `triaged` | Submitted |
| `assigned`, `in_progress`, `investigating`, `escalated`, `waiting_on_reported_student` | Under review |
| `waiting_on_requester` | Waiting for your response |
| `action_taken` | Action taken |
| `resolved` | Resolved |
| `reopened` | Under review |
| `closed` | Closed |
| `withdrawn` | Withdrawn |

The reopened transition maps to **Under review** immediately. It appears as
Resolved only before the reopening event.

### 5.3 Priority

Priorities are `urgent`, `high`, `normal`, and `low`. Structured report answers
produce `suggested_priority`; an authorized staff member confirms
`final_priority`. A priority override requires a reason and case event.

- Urgent: immediate danger, credible threat, serious harassment, suspected
  theft during a meetup.
- High: scams, phishing, prohibited items, or compromised accounts.
- Normal: misleading listings, repeated spam, or transaction concerns.
- Low: wrong category, unavailable item, or minor listing-quality issues.

Emergency guidance directs users to 911 or configured campus security without
blocking case submission. UniCycle never presents itself as an emergency
service.

### 5.4 Evidence

Case creation and initial evidence capture are one transaction. A failed
snapshot fails the report rather than creating a misleading successful case.

Message evidence stores:

- the initiating message, when one was selected;
- up to five messages before and five after;
- any additional messages explicitly selected by the reporter;
- sender, recipient, timestamps, thread, and related listing identifiers;
- attachment references and deletion state available at capture time; and
- the reporter's exact review selection.

The current system has no message edit history. The roadmap must not claim that
history exists. If editing is later added, edit history becomes part of the
snapshot contract before message editing ships.

Listing evidence stores the submitted snapshot and a current-version pointer.
Investigation UI may highlight price, description, image, category, status, and
deletion differences, but it must not overwrite the snapshot.

Legacy serialized conversation reports are imported as `legacy_transcript`
evidence. A conversation ID extracted from text is linked only after the record
exists and the reporter is validated as a participant. Otherwise the text is
preserved without manufacturing a trusted relationship.

### 5.5 Attachments

Cases support at most five JPG/JPEG, PNG, WebP, or PDF files, with a 5 MB limit
per file. Reuse the existing metadata and binary-signature validation approach,
but store evidence outside `public/` under randomized storage keys. PDFs remain
quarantined until the malware-scanning worker approves them. Every preview and
download performs case authorization and logs sensitive evidence access.

Evidence can be uploaded only while the case is open. The uploader may remove
their own unconfirmed attachment only while the case remains open; resolved,
closed, and withdrawn cases must be reopened first. Authorized staff records the
receipt/approval event for each attachment. A case cannot transition to resolved,
including through an appeal decision, while any current attachment remains
unapproved. These checks belong in application use cases and are not satisfied by
hiding controls in the view.

## 6. Clean Architecture placement

The implementation separates case management from marketplace messaging and
uses these Clean Architecture placements:

- `src/domain/cases/`: case types, statuses, transitions, priorities,
  permissions, appeal eligibility, withdrawal rules, and public-status mapping.
- `src/application/cases/`: support submission, case communication, reporting,
  evidence capture, triage, enforcement, appeal, retention, and query use cases.
- `src/infrastructure/database/mysql/repositories/`: case, evidence,
  moderation, block, and case-query repository adapters.
- `src/infrastructure/storage/`: private evidence staging, signature validation,
  storage, authorized retrieval, and deletion adapters.
- `src/interfaces/web/commands/`: form parsing and normalization for support,
  reports, evidence selection, moderation, and appeals.
- `src/interfaces/web/controllers/` and `routes/`: case-specific support,
  report, moderation, and appeal delivery handlers.
- `src/composition/container.js` and the MySQL unit of work: register every new
  repository and wire use cases, controllers, and routes.

Case use cases may depend on message/listing repository ports to load verified
subjects and evidence. Controllers must not orchestrate repositories, and EJS
views must not decide permissions, priority, status transitions, or evidence
scope.

## 7. Phased implementation plan

Each phase must pass its exit gate before a later phase relies on it. Release
ownership below means the primary workstream, not a separate staffing promise.

### Phase 0 — Policy, vocabulary, and UX contract

**Implementation status:** Complete in the canonical policy, domain vocabulary,
route contract, and risk redesign decisions below.

- **Release:** A
- **Owner:** Product rules and Trust & Support architecture
- **Depends on:** Current support, messaging, moderation, legal, and design docs.

**Deliverables**

- Approve case/subject types, reasons, priorities, internal statuses, public
  mappings, transition rules, and emergency language.
- Add Community Guidelines and prohibited/restricted-item policies.
- Document reversible/permanent action eligibility and student-facing reasons.
- Confirm reporter privacy, 12/24-month retention, holds, image attachments,
  non-safety withdrawal, and 30-day appeal defaults.
- Produce low-fidelity flows for Support Hub, support submission, case detail,
  report wizard, queues, investigation, and appeals.
- Inventory the first Help and Safety articles and campus-security placeholders.

**Targeted tests/reviews**

- Trace every term to one canonical definition.
- Review each role and screen against the same authorization matrix.
- Confirm no policy placeholder would change the proposed schema.

**Primary risks**

- Coding statuses or reasons before policy vocabulary is stable.
- Publishing emergency wording or campus contact details that are not approved.

**Exit criteria**

- Product, data, UI, notification, and permission vocabulary agree.
- No unresolved decision can change the Release A schema or access model.

### Phase 1 — Shared case foundation and migration

**Implementation status:** Complete. Migration 008 is additive and idempotent;
legacy inquiry tables remain available for reconciliation and rollback.

- **Release:** A
- **Owner:** Backend foundation and data migration
- **Depends on:** Phase 0.

**Deliverables**

- Add core case, participant, subject, message, note, attachment, event, link,
  type-detail, and notification contracts.
- Implement case-number generation, transition validation, public-status
  mapping, authorization, priority suggestion/override, and append-only events.
- Add private image upload and download authorization.
- Add student case and admin support query services.
- Backfill existing inquiries and replies as specified in Section 9.
- Provide fixtures for every case type, status, priority, participant role, and
  permission outcome needed by Release A.

**Targeted tests**

- Unit: reference generation, transition rules, status mapping, priority,
  withdrawal, participant access, and notification recipients.
- Integration: transactional case creation, public reply plus notification,
  internal-note isolation, attachment authorization, and backfill mapping.
- Security: reporter identity and internal data never enter unauthorized view
  models.

**Primary risks**

- A partial backfill disconnecting replies or notifications.
- Case creation succeeding when evidence, participant, or event writes fail.
- Treating a public case reference as authorization.

**Exit criteria**

- A seeded support case can be created, viewed by its requester, handled by an
  admin, replied to, resolved, and reconstructed from events.
- Backfill counts and relationships reconcile before reads switch to cases.

### Phase 2 — Help Centre and Safety Centre

**Implementation status:** Complete with structured repo-authored content,
multi-term search, accessible suggestions, and compatibility aliases.

- **Release:** A
- **Owner:** Public support content and accessible discovery
- **Depends on:** Phase 0; may proceed alongside late Phase 1 work.

**Deliverables**

- Build `/support`, article list/detail, and `/support/safety` from structured,
  repo-authored content.
- Provide normalized keyword search, suggestions after meaningful input, and a
  no-result path to related content and escalation.
- Publish initial Buying, Selling, Listings, Account, Messages, Meetup Safety,
  Reports, Privacy, and Security content.
- State clearly that UniCycle does not hold payments, guarantee trades, recover
  funds, or issue refunds.
- Add safe meetup, scam, credential, payment, immediate-danger, 911, and
  configurable campus-security guidance.

**Targeted tests**

- Unit: slug uniqueness, related-article references, category/keyword search,
  and published-content validation.
- Interface: EJS compile, keyboard flow, focus visibility, no-result behavior,
  contrast, dark mode, and mobile layout.
- Content: emergency and financial-responsibility wording review.

**Primary risks**

- Hard-coding content into templates and creating a second content source.
- Search that exposes private case data or implies popularity from raw cases.

**Exit criteria**

- A student can reach a relevant answer, Safety Centre, Contact Support, or
  Report a Concern in no more than two meaningful navigation steps.

### Phase 3 — Tracked support and case communication

**Implementation status:** Complete for tracked in-app support, case timelines,
private attachments, assignment, linked safety reports, and neutral queued email.

- **Release:** A
- **Owner:** Support vertical slice
- **Depends on:** Phases 1 and 2.

**Deliverables**

- Implement authenticated `/support/contact`, `/support/cases`, and case detail.
- Capture topic, details, review confirmation, safe technical diagnostics, and
  verified related listing/conversation context.
- Evolve the existing split-pane Support workspaces to case IDs, derived public
  statuses, timelines, private images, information requests, and resolution
  summaries.
- Add admin assignment, reply, request-information, reassign, resolve, close,
  and reopen actions.
- Convert a safety disclosure into a linked report without changing the
  original support case type.
- Send in-app and neutral email notices with authenticated deep links; email
  contains no report narrative or sensitive evidence.

**Targeted tests**

- Unit: support validation, diagnostics allowlist, recipients, conversion, and
  reopen behavior.
- Integration: create/reply/resolve/reopen, notification state, support-to-report
  linkage, and anonymous-contact separation.
- Interface: EJS compilation plus loading, empty, error, permission-denied,
  mobile, keyboard, and screen-reader checks.

**Primary risks**

- Leaking an internal note into the public thread.
- Silently changing support into a report instead of linking two cases.
- Email becoming the system of record.

**Exit criteria**

- An authenticated student and admin complete the support lifecycle entirely in
  UniCycle, while `/contact` remains a safe one-way public path.

### Phase 4 — Contextual reporting, blocking, and evidence

**Implementation status:** Complete for listing, account, and bounded
conversation context, immutable snapshots, separate blocking, and withdrawal.

- **Release:** B
- **Owner:** Student safety and evidence capture
- **Depends on:** Release A exit gate.

**Deliverables**

- Add report entry points on listings, public profiles, conversation headers,
  received messages, account security, and applicable sale/meetup context.
- Build the object-aware report wizard with normalized reasons, incident
  answers, evidence review, privacy explanation, and emergency guidance.
- Capture immutable listing, account, conversation, or message snapshots in the
  same transaction as the case.
- Add user blocking as a separate action. A block preserves history and evidence,
  prevents new direct contact between the pair, and does not create a report.
- Disable new marketplace messages when a case-linked restriction requires it,
  while preserving readable history where policy permits.

**Targeted tests**

- Unit: object-specific reasons, ownership/participant checks, priority
  suggestion, blocking rules, and report withdrawal eligibility.
- Integration: source edit/deletion after capture, message context boundaries,
  block and report as independent actions, duplicate submission idempotency, and
  unauthorized target rejection.
- Privacy: reporter identity does not leak to the reported student.

**Primary risks**

- Capturing excessive chat history.
- Trusting a message or listing ID supplied by the browser.
- Blocking that deletes or hides evidence needed by an existing case.

**Exit criteria**

- Every report has a verified subject, normalized reason, immutable snapshot,
  reporter statement, suggested priority, participant set, and creation event.

### Phase 5 — Reports queue, investigation, and reversible enforcement

**Implementation status:** Complete with human-reviewed case controls,
restricted evidence, written rationale, reversible actions, and audit events.

- **Release:** B
- **Owner:** Admin moderation workflow
- **Depends on:** Phase 4.

**Deliverables**

- Add separate report queue filters for status, priority, assignee/unassigned,
  and search, with URL-backed query state and service-deadline visibility.
- Build an investigation workspace with reporter statement, structured answers,
  subject-specific evidence, snapshot/current comparison, related-case
  suggestions, complete timeline, and case controls.
- Support assignment, priority changes with reason, internal notes, information
  requests to an explicit participant, links/duplicates, escalation, resolution,
  closure, and reopening.
- Implement warnings, listing hide/remove/restore, and temporary account or
  messaging restrictions. Require policy reason, duration, internal explanation,
  student explanation, notification decision, and audit event.
- Keep permanent suspension disabled.

**Targeted tests**

- Unit: queue filters, recipient selection, action eligibility/duration,
  required reasons, and duplicate/link rules.
- Integration: action plus case event plus notice in one transaction, reversal
  without history edits, listing/message evidence access, and failed
  notification recovery.
- Interface: responsive table/card views, filter sheet, safe sticky actions,
  confirmation focus management, and icon accessibility.

**Primary risks**

- Allowing action from report count or unreviewed automated signals.
- Sending the reporter's identity or allegation text to the reported student.
- A moderation action succeeding without its audit event.

**Exit criteria**

- An admin can triage, investigate, communicate, take a reversible action,
  notify safely, resolve, and reconstruct listing, account, and message cases.

### Phase 6 — Appeals, staff roles, and moderation history

**Implementation status:** Complete with granular staff permissions, a separate
Appeals queue, permanent-action dual control, independent review, audited
reversal, and searchable moderation history.

- **Release:** C
- **Owner:** Procedural fairness and operations
- **Depends on:** Release B exit gate.

**Deliverables**

- Add `staff_role` beneath the existing `admin` account role: support agent,
  moderator, senior moderator, and administrator. Existing admins backfill as
  administrator.
- Enforce the action matrix in use cases and middleware; UI visibility is not an
  authorization boundary.
- Add 30-day appeals for eligible listing and temporary/permanent restrictions.
- Build the Appeals queue and side-by-side original-case/action/evidence/appeal
  review.
- Add permanent-action proposal and separate approval, no self-approval, and
  distinct appeal reviewer enforcement.
- Add searchable moderation history, assignment/team filters, service targets,
  overdue indicators, and student action notices. Response templates and a
  consolidated Action Center require usage evidence before becoming separate
  product surfaces.

**Targeted tests**

- Unit: staff permissions, appeal eligibility/window, self-approval rejection,
  reviewer separation, and outcome transitions.
- Integration: appeal creation, more-information request, uphold/modify/reverse,
  second approval, and audited restoration.
- Security: support agents cannot access restricted safety evidence or perform
  moderator actions.

**Primary risks**

- Expanding `users.role` and breaking existing student/admin routing.
- Editing the original action during appeal instead of creating a new action.
- Treating operational signals as guilt scores.

**Exit criteria**

- Every eligible action has a traceable appeal path, and supervisors can
  reconstruct every view, change, communication, approval, and reversal.

### Phase 7 — Production hardening, accessibility, and analytics

**Implementation status:** Engineering foundation complete. Deployment-specific
scanner/SMTP scheduling, backup/restore exercises, and the full manual
accessibility/security acceptance matrix remain mandatory release gates.
Durable draft recovery beyond the implemented validation-error recovery remains
pre-production follow-up work and requires a privacy review before sensitive
report narratives are stored in a browser or long-lived server session.

- **Release:** C
- **Owner:** Platform security, reliability, and operations
- **Depends on:** Phase 6.

**Deliverables**

- Add server-side authorization coverage, CSRF protection, input validation,
  output encoding, rate limits with an urgent-report fallback, and least
  privilege evidence access.
- Add PDF quarantine, malware scanning, protected rendering, and scan retry
  state before accepting PDFs.
- Add idempotent submissions, notification retry/dead-letter handling, draft
  recovery, retention/hold jobs, and backup/restore verification.
- Monitor ingestion, snapshot failures, notification failures, unauthorized
  evidence attempts, overdue urgent cases, and retention jobs.
- Complete keyboard, screen-reader, focus, contrast, reduced-motion, touch,
  responsive, exact/relative timestamp, error, and partial-data coverage.
- Add privacy-safe analytics for search gaps, article usefulness, volume,
  response/resolution time, reopen, appeal, reversal, duplicate, overdue, and
  workload trends.

**Targeted tests**

- End-to-end authenticated student, support, report, moderator, appeal, and
  unauthorized-user journeys.
- Abuse tests for retaliation, coordinated duplicates, rate limits, identity
  leaks, and conversation expansion.
- Failure tests for uploads, snapshots, notification retries, duplicate form
  submissions, retention, backup, and restoration.
- Accessibility checks on all public, student, and admin workflows at desktop
  and mobile breakpoints in light and dark modes.

**Primary risks**

- Treating production hardening as optional after moderation data exists.
- Analytics exposing private content or becoming a student-reputation system.
- Retention jobs deleting held or audited records.

**Exit criteria**

- Authorization, privacy, accessibility, failure recovery, monitoring, and
  runbook exercises pass before production Trust & Support is declared ready.

### Phase 8 — Evidence-led advanced features

**Implementation status:** Intentionally gated and disabled. No candidate may be
enabled until it satisfies every evidence, privacy, bias, human-control, notice,
appeal, and rollback criterion in this phase.

- **Release:** D
- **Owner:** Product review with privacy, security, and policy approval
- **Depends on:** Production data and Release C operating maturity.

**Deliverables**

- Evaluate optional safe-swap locations and low-precision, consent-based meetup
  scheduling without mandatory tracking.
- Evaluate FAQ trend suggestions, duplicate-evidence suggestions, workload
  forecasting, and human-reviewed triage assistance.
- Record need, data inputs, false-positive impact, privacy limits, human
  override, notice, retention, and appeal behavior for every candidate.

**Targeted tests**

- Bias and false-positive evaluation with representative fixtures.
- Permission, privacy, retention, human-override, and appeal-path tests.
- Controlled rollout comparison against manual workflows.

**Primary risks**

- Automation becoming enforcement.
- Precise location collection without a necessary product purpose.
- Operational signals leaking into public reputation or punishment.

**Exit criteria**

- A candidate has demonstrated need, documented legal/privacy/security review,
  acceptable error impact, human control, clear notice, and a tested rollback.

## 8. Release packages and ownership

| Release | Phases | Primary owner | Product outcome |
| --- | --- | --- | --- |
| **A — Support Foundation** | 0–3 | Support/Foundation workstream | Help, Safety, shared cases, migration, student tracking, communication, and admin support handling. |
| **B — Moderation MVP** | 4–5 | Trust/Moderation workstream | Contextual reporting, immutable evidence, blocking, investigation, and reversible enforcement. |
| **C — Production Trust System** | 6–7 | Platform/Operations workstream | Appeals, staff permissions, permanent-action controls, security, accessibility, analytics, and monitoring. |
| **D — Evidence-led Enhancements** | 8 | Product Review workstream | Only approved safe-meetup and human-reviewed operational intelligence. |

For a smaller portfolio demonstration, complete this vertical slice before
adding breadth:

> Report listing → capture immutable snapshot → admin triage → hide listing →
> privacy-safe resolution → complete audit timeline.

Message reporting is the second vertical slice because it demonstrates limited,
permission-gated evidence from UniCycle's internal messaging system.

## 9. Inquiry-to-case migration and rollback

Schema work requires explicit approval before execution. The migration must be
idempotent in `database/migrate.js`, represented in `database/schema.sql`, and
captured in the next numbered migration file.

### 9.1 Backfill mapping

| Legacy source | Case destination |
| --- | --- |
| General Info inquiry | `support` case |
| Technical Support inquiry | `technical_issue` case, except validated legacy conversation-report format |
| Listing Report inquiry | `report` case with listing subject |
| Subject/message | Support details plus initial public case message |
| `user_id` | Requester or reporter participant according to case type |
| `listing_id` | Listing case subject |
| Inquiry reply | Public case message preserving author and timestamp |
| `admin_note` | Internal note preserving resolver attribution where available |
| Inquiry status | `Unresolved → new`, `In Progress → in_progress`, `Resolved → resolved` |
| Inquiry notifications | Case-target notifications using the new case ID |

Each migrated case stores a unique `legacy_inquiry_id` for reconciliation.
Legacy conversation reports are recognized only by the exact historical subject
and transcript shape. Extracted thread IDs are validated against the existing
thread and reporter participation before a conversation subject is created.

### 9.2 Cutover sequence

1. Create new tables and indexes without changing current reads.
2. Backfill cases, participants, subjects, messages, notes, events, and mappings
   in a test database.
3. Reconcile totals, types, statuses, reply counts, listing links, notification
   targets, and orphan reports. Produce an exception report; do not silently
   discard rows.
4. Deploy Release A with transactional dual writes for compatible support and
   listing/conversation report submissions while case reads are validated.
5. Switch student/admin Support reads and notifications to cases only after the
   reconciliation and full lifecycle gates pass.
6. Stop legacy writes after one stable release. Retain `inquiries` and
   `inquiry_replies` read-only for rollback and audit comparison.
7. Never drop legacy tables as part of Releases A–C. Removal is a separate,
   destructive change requiring explicit approval and a verified backup.

### 9.3 Rollback

- Before case reads switch, rollback uses the existing inquiry workflow.
- During the dual-write release, rollback returns reads to inquiries after
  verifying the mirrored write count.
- After legacy writes stop, rollback means restoring the prior application and
  replaying case submissions through an approved reconciliation procedure; it
  must not discard new cases.
- Every migration and rollback rehearsal uses a non-production database first.

## 10. Cross-cutting requirements

### UI and responsive behavior

- Follow UniCycle semantic tokens and the established public-board versus
  authenticated-workspace distinction.
- Use borders and surface shifts, not gradients, glows, glass, or decorative
  portal shadows.
- Preserve the split-pane Support/Messages pattern on desktop. On mobile,
  present one list or detail context at a time with a clear Back action.
- Keep one primary action per area and retain full confirmation for destructive
  or permanent actions.
- Design loading, empty, filtered-empty, error, permission-denied, upload-failed,
  partial-data, and retry states before a screen is complete.

### Accessibility

- All workflows must be keyboard complete with visible focus and logical focus
  restoration after modals, errors, list/detail transitions, and submissions.
- Status never relies on color alone. Use visible text and accessible control
  names; decorative Bootstrap icons use `aria-hidden="true"`.
- Errors are associated with fields, summaries receive focus, touch targets meet
  the design-system minimum, and reduced motion is respected.
- Students are not repeatedly asked to re-describe traumatic content already
  preserved as evidence.

### Security and privacy

- Authorize every case, subject, message, attachment, queue, note, evidence
  expansion, action, and export on the server.
- Store private attachments outside the public web root and use random storage
  keys rather than user filenames.
- Log sensitive evidence access without logging private evidence content.
- Use neutral notification subjects and authenticated deep links. Do not place
  allegations, report narratives, or sensitive evidence in email.
- Validate state-changing requests, rate limit abuse, encode output, and avoid
  arbitrary polymorphic target IDs.

### Notifications and monitoring

- In-app notifications remain the immediate source of unread state.
- Email is a delivery channel, not the case record. Store delivery attempt,
  success/failure, retry count, and final failure state in Release C.
- Monitor urgent unassigned cases, case/evidence transaction failures,
  unauthorized evidence access, notification dead letters, and retention jobs.
- Runbooks define acknowledgement, investigation, escalation, recovery, and
  verification for each alert.

## 11. Features requiring redesign or rejection

| Proposal | Decision | Safe direction |
| --- | --- | --- |
| Automatic AI takedown | Reject automatic enforcement. | AI may create a human-review suggestion with evidence and confidence; narrowly defined imminent-risk hiding requires separate approved policy. |
| Automatic penalties after a report/no-show count | Reject. | Require evidence, human review, proportional action, notice, and appeal. |
| Mandatory geolocation/check-ins | Reject. | Optional campus safe-swap locations or consent-based low-precision scheduling with minimal retention. |
| Shadow banning | Reject. | Use explicit restrictions with notice, reason, duration, and appeal. |
| Public reliability or risk score | Reject. | Keep reviewed operational context private; consider positive transaction feedback only after anti-abuse design. |
| Unrestricted administrator chat access | Reject. | Show preserved limited context first; permission-gate and audit any expansion. |
| Report-count guilt scoring | Reject. | Show prior related cases as context with fairness language; never infer guilt automatically. |

## 12. Verification expectations for implementation

Start with the smallest targeted checks for the phase, then run the complete
gate required by its risk. Do not run migrations or broad suites without the
approval required by `AGENTS.md`.

- Domain/application changes: focused `node --test` files for the affected use
  cases and rules.
- Repository/migration changes: integration tests against a disposable MySQL
  database, migration/backfill reconciliation, and rollback rehearsal.
- View changes: compile touched EJS templates and manually review light/dark,
  keyboard, mobile, empty, error, and permission states.
- Icon/SVG changes: `npm run check:icons`.
- Architecture boundary changes: `npm run check:architecture`.
- Before finishing any phase: `git diff --check`; run `npm test` when the phase
  changes application behavior or a release gate requires the full suite.

## 13. Complete-system definition of done

The Trust & Support system is complete only when:

- Students can find help, review safety guidance, submit tracked support,
  contextually report every supported object, follow cases, reply securely, add
  approved evidence, withdraw eligible reports, and appeal eligible actions.
- Admins have distinct Support, Reports, Appeals, and Moderation History
  workflows built on one case foundation.
- Source edits or deletion do not change captured listing or message evidence.
- Public replies, staff notes, internal status, and evidence access are
  technically separated and permission tested.
- Actions are reasoned, permission checked, confirmed, notified, reversible when
  appropriate, and reconstructable from append-only events.
- Reporter privacy, attachment safety, retention, accessibility, responsive
  behavior, failure recovery, backup/restore, monitoring, and runbooks are
  verified.
- No advanced automation can punish a student without human review,
  transparency, and an appeal path.
