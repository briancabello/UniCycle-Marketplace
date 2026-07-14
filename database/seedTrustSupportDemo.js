// Development-only Trust & Support fixtures.
// Idempotently recreates only the .test accounts and fixed UC-2026-90xxxx cases below.
import fs from 'node:fs/promises';
import path from 'node:path';
import '../src/infrastructure/config/env.js';
import { db } from '../src/infrastructure/database/mysql/mysqlConnection.js';
import { bcryptPasswordHasher } from '../src/infrastructure/security/bcryptPasswordHasher.js';

const DEMO_PASSWORD = process.env.SEED_TRUST_SUPPORT_PASSWORD || 'TrustDemo123!';
const FIXTURE_REFERENCES = [
    'UC-2026-900009',
    'UC-2026-900008',
    'UC-2026-900007',
    'UC-2026-900006',
    'UC-2026-900005',
    'UC-2026-900004',
    'UC-2026-900003',
    'UC-2026-900002',
    'UC-2026-900001'
];

const accounts = [
    { key: 'student', firstName: 'Taylor', lastName: 'Student', username: 'truststudent', email: 'trust.student@unicycle.test', role: 'student', staffRole: null },
    { key: 'reported', firstName: 'Morgan', lastName: 'Seller', username: 'trustseller', email: 'reported.student@unicycle.test', role: 'student', staffRole: null },
    { key: 'support', firstName: 'Casey', lastName: 'Support', username: 'trustsupport', email: 'support.agent@unicycle.test', role: 'admin', staffRole: 'support_agent' },
    { key: 'moderator', firstName: 'Riley', lastName: 'Moderator', username: 'trustmoderator', email: 'moderator@unicycle.test', role: 'admin', staffRole: 'moderator' },
    { key: 'senior', firstName: 'Avery', lastName: 'Senior', username: 'trustsenior', email: 'senior.moderator@unicycle.test', role: 'admin', staffRole: 'senior_moderator' },
    { key: 'admin', firstName: 'Jordan', lastName: 'Administrator', username: 'trustadmin', email: 'administrator@unicycle.test', role: 'admin', staffRole: 'administrator' }
];

const ago = ({ days = 0, hours = 0 } = {}) => new Date(Date.now() - (((days * 24) + hours) * 60 * 60 * 1000));
const ahead = ({ days = 0, hours = 0 } = {}) => new Date(Date.now() + (((days * 24) + hours) * 60 * 60 * 1000));

const upsertAccount = async (connection, account, passwordHash) => {
    await connection.query(
        `INSERT INTO users (
            first_name, last_name, username, email, password, role, staff_role,
            account_status, date_of_birth, phone_number, street, city, state, zip_code, bio
         ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Active', '2002-09-15', '(555) 010-9000',
            '90 Demo Campus Way', 'Campus City', 'NB', 'E1A 1A1', ?)
         ON DUPLICATE KEY UPDATE
            first_name = VALUES(first_name),
            last_name = VALUES(last_name),
            username = VALUES(username),
            password = VALUES(password),
            role = VALUES(role),
            staff_role = VALUES(staff_role),
            account_status = 'Active',
            bio = VALUES(bio)`,
        [
            account.firstName,
            account.lastName,
            account.username,
            account.email,
            passwordHash,
            account.role,
            account.staffRole,
            account.role === 'student'
                ? 'Trust & Support development fixture account.'
                : `${account.staffRole.replaceAll('_', ' ')} development fixture.`
        ]
    );
    const [rows] = await connection.query('SELECT id FROM users WHERE email = ? LIMIT 1', [account.email]);
    return rows[0].id;
};

const createCase = async (connection, fixture) => {
    await connection.query(
        `INSERT INTO cases (
            case_reference, case_type, internal_status, subject, suggested_priority,
            final_priority, created_by, assigned_to, due_at, first_response_at,
            resolved_at, last_public_activity_at, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            fixture.reference,
            fixture.caseType,
            fixture.status,
            fixture.subject,
            fixture.suggestedPriority || fixture.priority,
            fixture.priority,
            fixture.createdBy,
            fixture.assignedTo || null,
            fixture.dueAt,
            fixture.firstResponseAt || null,
            fixture.resolvedAt || null,
            fixture.lastActivityAt || fixture.createdAt,
            fixture.createdAt,
            fixture.updatedAt || fixture.lastActivityAt || fixture.createdAt
        ]
    );
    const [rows] = await connection.query('SELECT id FROM cases WHERE case_reference = ? LIMIT 1', [fixture.reference]);
    return rows[0].id;
};

const addParticipant = (connection, caseId, userId, role, canView = true) => connection.query(
    `INSERT INTO case_participants (case_id, user_id, participant_role, can_view_public_messages)
     VALUES (?, ?, ?, ?)`,
    [caseId, userId, role, canView ? 1 : 0]
);

const addMessage = (connection, caseId, senderId, authorType, kind, body, createdAt) => connection.query(
    `INSERT INTO case_messages (case_id, sender_id, author_type, message_kind, body, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [caseId, senderId, authorType, kind, body, createdAt]
);

const addEvent = (connection, caseId, actorId, eventType, createdAt, afterData = null) => connection.query(
    `INSERT INTO case_events (case_id, actor_id, event_type, after_data, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [caseId, actorId, eventType, afterData ? JSON.stringify(afterData) : null, createdAt]
);

const addReportDetails = (connection, caseId, reason, answers = {}, immediateDanger = false) => connection.query(
    `INSERT INTO report_case_details (case_id, reason, incident_answers, immediate_danger)
     VALUES (?, ?, ?, ?)`,
    [caseId, reason, JSON.stringify(answers), immediateDanger ? 1 : 0]
);

const addEvidence = (connection, caseId, subjectType, subjectId, evidenceType, snapshot, capturedBy, createdAt) => connection.query(
    `INSERT INTO case_evidence_snapshots (
        case_id, subject_type, subject_id, evidence_type, snapshot, captured_by, created_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [caseId, subjectType, subjectId, evidenceType, JSON.stringify(snapshot), capturedBy, createdAt]
);

const seed = async () => {
    const connection = await db.getConnection();
    const passwordHash = await bcryptPasswordHasher.hash(DEMO_PASSWORD);
    const evidenceRoot = path.join(process.cwd(), 'storage', 'private', 'case-evidence');
    const evidenceKey = 'trust-support-demo-evidence.png';
    const evidenceBuffer = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
        'base64'
    );

    try {
        await connection.beginTransaction();

        const ids = {};
        for (const account of accounts) ids[account.key] = await upsertAccount(connection, account, passwordHash);

        for (const reference of FIXTURE_REFERENCES) {
            await connection.query('DELETE FROM cases WHERE case_reference = ?', [reference]);
        }

        const [categoryRows] = await connection.query("SELECT id FROM categories WHERE status = 'Active' ORDER BY id LIMIT 1");
        if (!categoryRows.length) throw new Error('Run `npm run db:seed:demo` before the Trust & Support seeder.');
        const categoryId = categoryRows[0].id;

        const listingTitle = 'Trust Demo · Graphing Calculator';
        const [existingListings] = await connection.query('SELECT id FROM listings WHERE title = ? ORDER BY id LIMIT 1', [listingTitle]);
        let listingId = existingListings[0]?.id;
        if (!listingId) {
            const [listingResult] = await connection.query(
                `INSERT INTO listings (
                    title, description, category_id, owner_id, retail_price, asking_price,
                    item_condition, status, meetup_location, views
                 ) VALUES (?, ?, ?, ?, 160, 70, 'Like New', 'Active', 'Student Centre information desk', 24)`,
                [listingTitle, 'Development fixture listing used to verify contextual reports and immutable evidence.', categoryId, ids.reported]
            );
            listingId = listingResult.insertId;
        } else {
            await connection.query(
                `UPDATE listings SET owner_id = ?, category_id = ?, status = 'Active',
                    description = ?, asking_price = 70, retail_price = 160,
                    meetup_location = 'Student Centre information desk'
                 WHERE id = ?`,
                [ids.reported, categoryId, 'Development fixture listing used to verify contextual reports and immutable evidence.', listingId]
            );
        }

        await connection.query(
            `INSERT INTO message_threads (listing_id, buyer_id, seller_id, status, last_message_at)
             VALUES (?, ?, ?, 'Open', ?)
             ON DUPLICATE KEY UPDATE status = 'Open', last_message_at = VALUES(last_message_at)`,
            [listingId, ids.student, ids.reported, ago({ hours: 2 })]
        );
        const [threadRows] = await connection.query(
            'SELECT id FROM message_threads WHERE listing_id = ? AND buyer_id = ? AND seller_id = ? LIMIT 1',
            [listingId, ids.student, ids.reported]
        );
        const threadId = threadRows[0].id;
        await connection.query('DELETE FROM messages WHERE thread_id = ?', [threadId]);
        await connection.query(
            `INSERT INTO messages (thread_id, sender_id, recipient_id, body, read_at, created_at)
             VALUES
                (?, ?, ?, 'Is the calculator still available?', ?, ?),
                (?, ?, ?, 'Yes. Send me your campus password so I can verify you before we meet.', NULL, ?),
                (?, ?, ?, 'I will not share credentials. Please keep the conversation about the listing.', ?, ?)`,
            [
                threadId, ids.student, ids.reported, ago({ hours: 4 }), ago({ hours: 4 }),
                threadId, ids.reported, ids.student, ago({ hours: 3 }),
                threadId, ids.student, ids.reported, ago({ hours: 2 }), ago({ hours: 2 })
            ]
        );
        const [messageRows] = await connection.query(
            'SELECT id, sender_id, recipient_id, body, created_at FROM messages WHERE thread_id = ? ORDER BY created_at ASC, id ASC',
            [threadId]
        );
        const reportedMessage = messageRows.find((message) => Number(message.sender_id) === Number(ids.reported));

        const supportOpen = await createCase(connection, {
            reference: 'UC-2026-900001', caseType: 'support', status: 'in_progress',
            subject: 'Unable to update campus pickup preference', priority: 'normal',
            createdBy: ids.student, assignedTo: ids.support,
            createdAt: ago({ days: 2 }), lastActivityAt: ago({ hours: 10 }),
            dueAt: ahead({ days: 1 }), firstResponseAt: ago({ days: 1, hours: 18 })
        });
        await connection.query("INSERT INTO support_case_details (case_id, topic, diagnostics) VALUES (?, 'account', ?)", [supportOpen, JSON.stringify({ page: '/profile/edit', browser: 'Trust demo browser' })]);
        await addParticipant(connection, supportOpen, ids.student, 'requester');
        await addParticipant(connection, supportOpen, ids.support, 'support_agent');
        await addMessage(connection, supportOpen, ids.student, 'requester', 'initial', 'My saved pickup preference resets after I submit the profile form.', ago({ days: 2 }));
        await addMessage(connection, supportOpen, ids.support, 'staff', 'reply', 'Thanks for the details. We reproduced the issue and are checking the profile update path.', ago({ days: 1, hours: 18 }));
        await connection.query(
            'INSERT INTO case_internal_notes (case_id, author_id, body, created_at) VALUES (?, ?, ?, ?)',
            [supportOpen, ids.support, 'Internal: reproduction confirmed in the development environment. No account data was exposed.', ago({ days: 1 })]
        );
        await addEvent(connection, supportOpen, ids.student, 'case_created', ago({ days: 2 }), { status: 'new' });
        await addEvent(connection, supportOpen, ids.support, 'staff_replied', ago({ days: 1, hours: 18 }), { status: 'in_progress' });

        const supportWaiting = await createCase(connection, {
            reference: 'UC-2026-900002', caseType: 'technical_issue', status: 'waiting_on_requester',
            subject: 'Listing photo upload stops at the final step', priority: 'normal',
            createdBy: ids.student, assignedTo: ids.support,
            createdAt: ago({ days: 4 }), lastActivityAt: ago({ days: 1 }),
            dueAt: ago({ days: 1 }), firstResponseAt: ago({ days: 3 })
        });
        await connection.query("INSERT INTO support_case_details (case_id, topic, diagnostics) VALUES (?, 'technical_issue', ?)", [supportWaiting, JSON.stringify({ page: '/listings/upload/demo', browser: 'Trust demo browser' })]);
        await addParticipant(connection, supportWaiting, ids.student, 'requester');
        await addParticipant(connection, supportWaiting, ids.support, 'support_agent');
        await addMessage(connection, supportWaiting, ids.student, 'requester', 'initial', 'The progress indicator stops after I select the last image.', ago({ days: 4 }));
        await addMessage(connection, supportWaiting, ids.support, 'staff', 'information_request', 'Please reply with the image type and approximate file size. Do not include private account information.', ago({ days: 1 }));
        await addEvent(connection, supportWaiting, ids.support, 'information_requested', ago({ days: 1 }), { status: 'waiting_on_requester' });

        const listingReport = await createCase(connection, {
            reference: 'UC-2026-900003', caseType: 'report', status: 'new',
            subject: `Report: ${listingTitle}`, priority: 'normal', createdBy: ids.student,
            createdAt: ago({ hours: 8 }), lastActivityAt: ago({ hours: 8 }), dueAt: ahead({ days: 2 })
        });
        await addReportDetails(connection, listingReport, 'misleading_listing', { transactionRelated: false, occurredOffline: false });
        await addParticipant(connection, listingReport, ids.student, 'reporter');
        await addParticipant(connection, listingReport, ids.reported, 'reported_student', false);
        await connection.query("INSERT INTO case_subjects (case_id, subject_type, subject_id, label) VALUES (?, 'listing', ?, ?), (?, 'account', ?, ?)", [listingReport, listingId, listingTitle, listingReport, ids.reported, 'Morgan Seller']);
        await addMessage(connection, listingReport, ids.student, 'requester', 'initial', 'The photos show a different calculator model than the description.', ago({ hours: 8 }));
        await addEvidence(connection, listingReport, 'listing', listingId, 'listing_snapshot', {
            id: listingId, title: listingTitle, description: 'Preserved report-time description: includes charger and protective case.',
            askingPrice: 70, retailPrice: 160, condition: 'Like New', meetupLocation: 'Student Centre information desk', capturedAt: ago({ hours: 8 })
        }, ids.student, ago({ hours: 8 }));
        await addEvent(connection, listingReport, ids.student, 'report_created', ago({ hours: 8 }), { reason: 'misleading_listing' });

        const accountReport = await createCase(connection, {
            reference: 'UC-2026-900004', caseType: 'report', status: 'investigating',
            subject: 'Report: Morgan Seller account', priority: 'high', createdBy: ids.student, assignedTo: ids.moderator,
            createdAt: ago({ days: 1 }), lastActivityAt: ago({ hours: 6 }), dueAt: ahead({ hours: 18 }), firstResponseAt: ago({ hours: 20 })
        });
        await addReportDetails(connection, accountReport, 'impersonation', { contactedElsewhere: true, transactionRelated: false });
        await addParticipant(connection, accountReport, ids.student, 'reporter');
        await addParticipant(connection, accountReport, ids.reported, 'reported_student', false);
        await addParticipant(connection, accountReport, ids.moderator, 'moderator', false);
        await connection.query("INSERT INTO case_subjects (case_id, subject_type, subject_id, label) VALUES (?, 'account', ?, ?)", [accountReport, ids.reported, 'Morgan Seller']);
        await addMessage(connection, accountReport, ids.student, 'requester', 'initial', 'The account used another student’s name in an off-platform message.', ago({ days: 1 }));
        await connection.query('INSERT INTO case_internal_notes (case_id, author_id, body, created_at) VALUES (?, ?, ?, ?)', [accountReport, ids.moderator, 'Compare the public profile and message evidence before contacting the account holder.', ago({ hours: 6 })]);
        await addEvent(connection, accountReport, ids.moderator, 'investigation_started', ago({ hours: 20 }), { status: 'investigating' });

        const messageReport = await createCase(connection, {
            reference: 'UC-2026-900005', caseType: 'report', status: 'waiting_on_reported_student',
            subject: `Reported message: ${listingTitle}`, priority: 'high', createdBy: ids.student, assignedTo: ids.moderator,
            createdAt: ago({ hours: 5 }), lastActivityAt: ago({ hours: 2 }), dueAt: ahead({ hours: 19 }), firstResponseAt: ago({ hours: 4 })
        });
        await addReportDetails(connection, messageReport, 'phishing', { occurredOffline: false, contactedElsewhere: false, transactionRelated: false });
        await addParticipant(connection, messageReport, ids.student, 'reporter');
        await addParticipant(connection, messageReport, ids.reported, 'reported_student', false);
        await addParticipant(connection, messageReport, ids.moderator, 'moderator', false);
        await connection.query(
            `INSERT INTO case_subjects (case_id, subject_type, subject_id, label)
             VALUES (?, 'message', ?, ?), (?, 'conversation', ?, ?), (?, 'listing', ?, ?), (?, 'account', ?, ?)`,
            [messageReport, reportedMessage.id, 'Credential request message', messageReport, threadId, `Conversation about ${listingTitle}`, messageReport, listingId, listingTitle, messageReport, ids.reported, 'Morgan Seller']
        );
        await addMessage(connection, messageReport, ids.student, 'requester', 'initial', 'The seller asked for my campus password to “verify” my identity.', ago({ hours: 5 }));
        await addEvidence(connection, messageReport, 'message', reportedMessage.id, 'message_context', {
            thread: { id: threadId, listingId, buyerId: ids.student, sellerId: ids.reported },
            selectedMessageId: reportedMessage.id,
            messages: messageRows.map((message) => ({
                id: message.id, senderId: message.sender_id, recipientId: message.recipient_id,
                body: message.body, createdAt: message.created_at
            })),
            capturedAt: ago({ hours: 5 })
        }, ids.student, ago({ hours: 5 }));
        await addEvent(connection, messageReport, ids.student, 'report_created', ago({ hours: 5 }), { reason: 'phishing', selectedMessageId: reportedMessage.id });

        const urgentReport = await createCase(connection, {
            reference: 'UC-2026-900006', caseType: 'report', status: 'escalated',
            subject: 'Urgent safety concern at proposed meetup', priority: 'urgent', createdBy: ids.student, assignedTo: ids.senior,
            createdAt: ago({ hours: 3 }), lastActivityAt: ago({ hours: 1 }), dueAt: ahead({ hours: 1 }), firstResponseAt: ago({ hours: 2 })
        });
        await addReportDetails(connection, urgentReport, 'unsafe_meetup', { occurredOffline: true, transactionRelated: true, locationVerified: false }, true);
        await addParticipant(connection, urgentReport, ids.student, 'reporter');
        await addParticipant(connection, urgentReport, ids.reported, 'reported_student', false);
        await addParticipant(connection, urgentReport, ids.senior, 'moderator', false);
        await connection.query("INSERT INTO case_subjects (case_id, subject_type, subject_id, label) VALUES (?, 'conversation', ?, ?), (?, 'account', ?, ?)", [urgentReport, threadId, `Conversation about ${listingTitle}`, urgentReport, ids.reported, 'Morgan Seller']);
        await addMessage(connection, urgentReport, ids.student, 'requester', 'initial', 'The meetup location changed to an isolated parking area after campus buildings closed.', ago({ hours: 3 }));
        await connection.query(
            `INSERT INTO case_attachments (
                case_id, uploaded_by, storage_key, original_filename, mime_type,
                byte_size, signature_type, storage_status, scanned_at, created_at
             ) VALUES (?, ?, ?, 'private-context-placeholder.png', 'image/png', ?, 'png', 'active', ?, ?)`,
            [urgentReport, ids.student, evidenceKey, evidenceBuffer.length, ago({ hours: 2 }), ago({ hours: 2 })]
        );
        await connection.query('INSERT INTO case_internal_notes (case_id, author_id, body, created_at) VALUES (?, ?, ?, ?)', [urgentReport, ids.senior, 'Safety escalation acknowledged. Keep the reporter identity restricted and review only the preserved context.', ago({ hours: 1 })]);
        await addEvent(connection, urgentReport, ids.senior, 'case_escalated', ago({ hours: 2 }), { status: 'escalated', priority: 'urgent' });

        const resolvedReport = await createCase(connection, {
            reference: 'UC-2026-900007', caseType: 'report', status: 'resolved',
            subject: 'Resolved unavailable listing report', priority: 'low', createdBy: ids.student, assignedTo: ids.moderator,
            createdAt: ago({ days: 10 }), lastActivityAt: ago({ days: 2 }), dueAt: ago({ days: 7 }), firstResponseAt: ago({ days: 9 }), resolvedAt: ago({ days: 2 })
        });
        await addReportDetails(connection, resolvedReport, 'unavailable_item', { transactionRelated: true, moneyExchanged: false });
        await addParticipant(connection, resolvedReport, ids.student, 'reporter');
        await addParticipant(connection, resolvedReport, ids.reported, 'reported_student', false);
        await connection.query("INSERT INTO case_subjects (case_id, subject_type, subject_id, label) VALUES (?, 'listing', ?, ?)", [resolvedReport, listingId, listingTitle]);
        await addMessage(connection, resolvedReport, ids.student, 'requester', 'initial', 'The seller confirmed this item is unavailable but the listing stayed active.', ago({ days: 10 }));
        await addMessage(connection, resolvedReport, ids.moderator, 'staff', 'resolution_summary', 'The listing state was corrected. No account violation was inferred from the report count.', ago({ days: 2 }));
        await connection.query(
            `INSERT INTO moderation_actions (
                case_id, action_type, target_type, target_id, policy_reason,
                internal_explanation, student_explanation, actor_id, action_status,
                starts_at, ends_at, created_at
             ) VALUES (?, 'education', 'listing', ?, 'Keep listing availability current', ?, ?, ?, 'expired', ?, ?, ?)`,
            [resolvedReport, listingId, 'A corrective reminder was issued after verifying the listing state.', 'Please keep listing availability current so students can rely on search results.', ids.moderator, ago({ days: 3 }), ago({ days: 2 }), ago({ days: 3 })]
        );
        await addEvent(connection, resolvedReport, ids.moderator, 'case_resolved', ago({ days: 2 }), { status: 'resolved' });

        const actionReport = await createCase(connection, {
            reference: 'UC-2026-900008', caseType: 'report', status: 'action_taken',
            subject: 'Verified credential request in marketplace messages', priority: 'high', createdBy: ids.student, assignedTo: ids.moderator,
            createdAt: ago({ days: 8 }), lastActivityAt: ago({ days: 5 }), dueAt: ago({ days: 7 }), firstResponseAt: ago({ days: 8 })
        });
        await addReportDetails(connection, actionReport, 'phishing', { contactedElsewhere: false, transactionRelated: false });
        await addParticipant(connection, actionReport, ids.student, 'reporter');
        await addParticipant(connection, actionReport, ids.reported, 'reported_student', false);
        await addParticipant(connection, actionReport, ids.moderator, 'moderator', false);
        await connection.query("INSERT INTO case_subjects (case_id, subject_type, subject_id, label) VALUES (?, 'message', ?, ?), (?, 'account', ?, ?)", [actionReport, reportedMessage.id, 'Credential request message', actionReport, ids.reported, 'Morgan Seller']);
        await addMessage(connection, actionReport, ids.student, 'requester', 'initial', 'This report preserves the credential request and surrounding conversation.', ago({ days: 8 }));
        const [actionResult] = await connection.query(
            `INSERT INTO moderation_actions (
                case_id, action_type, target_type, target_id, policy_reason,
                internal_explanation, student_explanation, actor_id, action_status,
                starts_at, ends_at, created_at
             ) VALUES (?, 'temporary_messaging_restriction', 'account', ?, 'Credential solicitation', ?, ?, ?, 'active', ?, ?, ?)`,
            [
                actionReport, ids.reported,
                'The preserved message explicitly requested a campus password. A seven-day messaging restriction is proportionate and reversible.',
                'Your marketplace messaging access is temporarily restricted because a reviewed message requested another student’s campus password.',
                ids.moderator, ago({ days: 5 }), ahead({ days: 2 }), ago({ days: 5 })
            ]
        );
        const actionId = actionResult.insertId;
        await addEvent(connection, actionReport, ids.moderator, 'moderation_action_applied', ago({ days: 5 }), { actionType: 'temporary_messaging_restriction' });

        const [eligibleActionResult] = await connection.query(
            `INSERT INTO moderation_actions (
                case_id, action_type, target_type, target_id, policy_reason,
                internal_explanation, student_explanation, actor_id, action_status,
                starts_at, ends_at, created_at
             ) VALUES (?, 'temporary_messaging_restriction', 'account', ?, 'Repeated credential solicitation', ?, ?, ?, 'active', ?, ?, ?)`,
            [
                actionReport, ids.reported,
                'A separate reviewed message supports a short, reversible messaging restriction. No appeal has been submitted for this fixture action.',
                'Your marketplace messaging access is temporarily restricted after staff reviewed a credential request. You may appeal within 30 days.',
                ids.moderator, ago({ hours: 12 }), ahead({ days: 6 }), ago({ hours: 12 })
            ]
        );
        const eligibleActionId = eligibleActionResult.insertId;

        const appeal = await createCase(connection, {
            reference: 'UC-2026-900009', caseType: 'appeal', status: 'new',
            subject: 'Appeal: temporary messaging restriction', priority: 'normal', createdBy: ids.reported, assignedTo: ids.senior,
            createdAt: ago({ days: 1 }), lastActivityAt: ago({ days: 1 }), dueAt: ahead({ days: 4 })
        });
        await connection.query(
            `INSERT INTO appeal_case_details (case_id, moderation_action_id, statement, reviewer_id)
             VALUES (?, ?, ?, ?)`,
            [appeal, actionId, 'I understand the concern, but I believe my wording was misunderstood and would like the preserved context reviewed.', ids.senior]
        );
        await addParticipant(connection, appeal, ids.reported, 'requester');
        await addParticipant(connection, appeal, ids.senior, 'appeal_reviewer', false);
        await connection.query("INSERT INTO case_subjects (case_id, subject_type, subject_id, label) VALUES (?, 'moderation_action', ?, ?), (?, 'account', ?, ?)", [appeal, actionId, 'Temporary messaging restriction', appeal, ids.reported, 'Morgan Seller']);
        await addMessage(connection, appeal, ids.reported, 'requester', 'initial', 'I am asking for an independent review of the messaging restriction.', ago({ days: 1 }));
        await connection.query("INSERT INTO case_links (source_case_id, target_case_id, link_type, created_by) VALUES (?, ?, 'parent_appeal', ?)", [appeal, actionReport, ids.reported]);
        await addEvent(connection, appeal, ids.reported, 'appeal_created', ago({ days: 1 }), { moderationActionId: actionId });

        await connection.query(
            `DELETE FROM notifications
             WHERE user_id IN (?, ?, ?, ?, ?, ?)
               AND target_type IN ('case', 'moderation_action')`,
            [ids.student, ids.reported, ids.support, ids.moderator, ids.senior, ids.admin]
        );
        await connection.query(
            `INSERT INTO notifications (user_id, type, actor_id, target_type, target_id, message, read_at, created_at)
             VALUES
                (?, 'case_reply', ?, 'case', ?, 'Support replied to UC-2026-900001.', NULL, ?),
                (?, 'case_updated', ?, 'case', ?, 'UC-2026-900002 needs your response.', NULL, ?),
                (?, 'moderation_action', ?, 'moderation_action', ?, 'A moderation action is eligible for appeal.', NULL, ?)`,
            [ids.student, ids.support, supportOpen, ago({ hours: 10 }), ids.student, ids.support, supportWaiting, ago({ days: 1 }), ids.reported, ids.moderator, eligibleActionId, ago({ hours: 12 })]
        );

        await fs.mkdir(evidenceRoot, { recursive: true, mode: 0o700 });
        await fs.writeFile(path.join(evidenceRoot, evidenceKey), evidenceBuffer, { mode: 0o600 });

        await connection.commit();

        console.log('Trust & Support development fixtures are ready.');
        console.log(`Shared password: ${DEMO_PASSWORD}`);
        for (const account of accounts) {
            console.log(`${account.staffRole || 'student'}: ${account.email}`);
        }
        console.log(`Context listing: /listings/${listingId}`);
        console.log(`Context conversation: /dashboard/messages?thread=${threadId}`);
        console.log(`Received message id: ${reportedMessage.id}`);
        console.log(`Eligible appeal: /support/actions/${eligibleActionId}`);
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

try {
    await seed();
} catch (error) {
    console.error(`Trust & Support seed failed: ${error.message}`);
    process.exitCode = 1;
} finally {
    await db.end();
}
