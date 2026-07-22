import { db } from '../mysqlConnection.js';
import { derivePublicCaseStatus } from '../../../../domain/cases/caseRules.js';

const mapUserSummary = (row, prefix) => {
    const id = row[`${prefix}_id`];
    if (!id) return null;

    return {
        id,
        _id: id,
        firstName: row[`${prefix}_first_name`],
        lastName: row[`${prefix}_last_name`],
        email: row[`${prefix}_email`] || undefined,
        staffRole: row[`${prefix}_staff_role`] || null
    };
};

const mapCase = (row) => ({
    id: row.id,
    _id: row.id,
    reference: row.case_reference,
    caseReference: row.case_reference,
    caseType: row.case_type,
    internalStatus: row.internal_status,
    publicStatus: derivePublicCaseStatus(row.internal_status),
    subject: row.subject,
    suggestedPriority: row.suggested_priority,
    finalPriority: row.final_priority,
    priority: row.final_priority || row.suggested_priority,
    createdById: row.created_by,
    assignedToId: row.assigned_to,
    legacyInquiryId: row.legacy_inquiry_id,
    dueAt: row.due_at,
    firstResponseAt: row.first_response_at,
    resolvedAt: row.resolved_at,
    closedAt: row.closed_at,
    lastPublicActivityAt: row.last_public_activity_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    creator: mapUserSummary(row, 'creator'),
    assignee: mapUserSummary(row, 'assignee'),
    supportDetails: row.support_topic ? {
        topic: row.support_topic,
        preferredResponseMethod: row.preferred_response_method,
        contactEmail: row.support_contact_email || null,
        diagnostics: row.support_diagnostics
    } : null,
    reportDetails: row.report_reason ? {
        reason: row.report_reason,
        incidentAnswers: row.incident_answers,
        immediateDanger: Boolean(row.immediate_danger),
        withdrawnAt: row.withdrawn_at,
        withdrawnBy: row.withdrawn_by
    } : null,
    appealDetails: row.moderation_action_id ? {
        moderationActionId: row.moderation_action_id,
        statement: row.appeal_statement,
        reviewerId: row.appeal_reviewer_id,
        outcome: row.appeal_outcome,
        decidedAt: row.appeal_decided_at
    } : null
});

const mapMessage = (row) => ({
    id: row.id,
    _id: row.id,
    caseId: row.case_id,
    senderId: row.sender_id,
    authorType: row.author_type,
    messageKind: row.message_kind,
    body: row.body,
    createdAt: row.created_at,
    sender: mapUserSummary(row, 'sender')
});

const mapNote = (row) => ({
    id: row.id,
    caseId: row.case_id,
    authorId: row.author_id,
    body: row.body,
    createdAt: row.created_at,
    author: mapUserSummary(row, 'author')
});

const mapSubject = (row) => ({
    id: row.id,
    caseId: row.case_id,
    subjectType: row.subject_type,
    subjectId: row.subject_id,
    label: row.label,
    createdAt: row.created_at,
    listing: row.subject_type === 'listing' && row.listing_id ? {
        id: row.listing_id,
        _id: row.listing_id,
        title: row.listing_title,
        status: row.listing_status,
        image: row.listing_image_path || null,
        owner: row.listing_owner_id ? {
            id: row.listing_owner_id,
            _id: row.listing_owner_id,
            firstName: row.listing_owner_first_name,
            lastName: row.listing_owner_last_name
        } : null
    } : null,
    conversation: row.subject_type === 'conversation' && row.thread_id ? {
        id: row.thread_id,
        listingId: row.thread_listing_id,
        buyerId: row.thread_buyer_id,
        sellerId: row.thread_seller_id
    } : null
});

const mapEvent = (row) => ({
    id: row.id,
    caseId: row.case_id,
    actorId: row.actor_id,
    eventType: row.event_type,
    targetType: row.target_type,
    targetId: row.target_id,
    beforeData: row.before_data,
    afterData: row.after_data,
    reason: row.reason,
    createdAt: row.created_at,
    actor: mapUserSummary(row, 'actor')
});

const mapEvidence = (row) => ({
    id: row.id,
    caseId: row.case_id,
    subjectType: row.subject_type,
    subjectId: row.subject_id,
    evidenceType: row.evidence_type,
    snapshot: row.snapshot,
    capturedBy: row.captured_by,
    createdAt: row.created_at
});

const mapAttachment = (row) => ({
    id: row.id,
    caseId: row.case_id,
    messageId: row.message_id,
    uploadedBy: row.uploaded_by,
    storageKey: row.storage_key,
    originalFilename: row.original_filename,
    mimeType: row.mime_type,
    byteSize: row.byte_size,
    signatureType: row.signature_type,
    storageStatus: row.storage_status,
    createdAt: row.created_at
});

const mapModerationAction = (row) => ({
    id: row.id,
    caseId: row.case_id,
    actionType: row.action_type,
    targetType: row.target_type,
    targetId: row.target_id,
    policyReason: row.policy_reason,
    internalExplanation: row.internal_explanation,
    studentExplanation: row.student_explanation,
    actorId: row.actor_id,
    approvedBy: row.approved_by,
    actionStatus: row.action_status,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    reversalOfId: row.reversal_of_id,
    createdAt: row.created_at,
    actor: mapUserSummary(row, 'actor'),
    approver: mapUserSummary(row, 'approver')
});

const caseSelect = `
    c.*,
    creator.id AS creator_id,
    creator.first_name AS creator_first_name,
    creator.last_name AS creator_last_name,
    creator.email AS creator_email,
    creator.staff_role AS creator_staff_role,
    assignee.id AS assignee_id,
    assignee.first_name AS assignee_first_name,
    assignee.last_name AS assignee_last_name,
    assignee.email AS assignee_email,
    assignee.staff_role AS assignee_staff_role,
    scd.topic AS support_topic,
    scd.preferred_response_method,
    scd.contact_email AS support_contact_email,
    scd.diagnostics AS support_diagnostics,
    rcd.reason AS report_reason,
    rcd.incident_answers,
    rcd.immediate_danger,
    rcd.withdrawn_at,
    rcd.withdrawn_by,
    acd.moderation_action_id,
    acd.statement AS appeal_statement,
    acd.reviewer_id AS appeal_reviewer_id,
    acd.outcome AS appeal_outcome,
    acd.decided_at AS appeal_decided_at
`;

const caseJoins = `
    LEFT JOIN users creator ON creator.id = c.created_by
    LEFT JOIN users assignee ON assignee.id = c.assigned_to
    LEFT JOIN support_case_details scd ON scd.case_id = c.id
    LEFT JOIN report_case_details rcd ON rcd.case_id = c.id
    LEFT JOIN appeal_case_details acd ON acd.case_id = c.id
`;

const findCaseById = async (dbClient, caseId) => {
    const [rows] = await dbClient.query(
        `SELECT ${caseSelect}
         FROM cases c
         ${caseJoins}
         WHERE c.id = ?
         LIMIT 1`,
        [caseId]
    );
    return rows[0] ? mapCase(rows[0]) : null;
};

const findModerationActionById = async (dbClient, actionId) => {
    const [rows] = await dbClient.query(
        `SELECT action.*,
                actor.id AS actor_id,
                actor.first_name AS actor_first_name,
                actor.last_name AS actor_last_name,
                actor.email AS actor_email,
                actor.staff_role AS actor_staff_role,
                approver.id AS approver_id,
                approver.first_name AS approver_first_name,
                approver.last_name AS approver_last_name,
                approver.email AS approver_email,
                approver.staff_role AS approver_staff_role
         FROM moderation_actions action
         LEFT JOIN users actor ON actor.id = action.actor_id
         LEFT JOIN users approver ON approver.id = action.approved_by
         WHERE action.id = ?
         LIMIT 1`,
        [actionId]
    );
    return rows[0] ? mapModerationAction(rows[0]) : null;
};

export const createCaseRepository = (dbClient) => ({
    async createCase(data) {
        let result;
        try {
            [result] = await dbClient.query(
                `INSERT INTO cases (
                    case_type,
                    internal_status,
                    subject,
                    suggested_priority,
                    final_priority,
                    created_by,
                    assigned_to,
                    legacy_inquiry_id,
                    submission_key,
                    due_at,
                    last_public_activity_at
                 ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
                [
                    data.caseType,
                    data.internalStatus,
                    data.subject,
                    data.suggestedPriority,
                    data.finalPriority || null,
                    data.createdBy || null,
                    data.assignedTo || null,
                    data.legacyInquiryId || null,
                    data.submissionKey || null,
                    data.dueAt || null
                ]
            );
        } catch (error) {
            if (error.code !== 'ER_DUP_ENTRY' || !data.submissionKey) throw error;
            const [duplicateRows] = await dbClient.query(
                'SELECT id FROM cases WHERE submission_key = ? LIMIT 1 FOR UPDATE',
                [data.submissionKey]
            );
            if (!duplicateRows[0]) throw error;
            return { ...(await findCaseById(dbClient, duplicateRows[0].id)), wasDuplicate: true };
        }

        const caseId = result.insertId;
        if (caseId > 999999) {
            throw new Error('Case sequence exceeded the six-digit public reference contract.');
        }

        await dbClient.query(
            `UPDATE cases
             SET case_reference = CONCAT('UC-', YEAR(created_at), '-', LPAD(id, 6, '0'))
             WHERE id = ?`,
            [caseId]
        );

        return { ...(await findCaseById(dbClient, caseId)), wasDuplicate: false };
    },

    async findById(caseId) {
        return findCaseById(dbClient, caseId);
    },

    async findBySubmissionKeyForUser(submissionKey, userId) {
        if (!submissionKey || !userId) return null;
        const [rows] = await dbClient.query(
            `SELECT ${caseSelect}
             FROM cases c
             ${caseJoins}
             WHERE c.submission_key = ? AND c.created_by = ?
             LIMIT 1`,
            [submissionKey, userId]
        );
        return rows[0] ? mapCase(rows[0]) : null;
    },

    async findBySubmissionKey(submissionKey) {
        if (!submissionKey) return null;
        const [rows] = await dbClient.query(
            `SELECT ${caseSelect}
             FROM cases c
             ${caseJoins}
             WHERE c.submission_key = ?
             LIMIT 1`,
            [submissionKey]
        );
        return rows[0] ? mapCase(rows[0]) : null;
    },

    async findForParticipant(caseId, userId) {
        const [rows] = await dbClient.query(
            `SELECT DISTINCT ${caseSelect}
             FROM cases c
             ${caseJoins}
             INNER JOIN case_participants participant
               ON participant.case_id = c.id
              AND participant.user_id = ?
              AND participant.can_view_public_messages = 1
             WHERE c.id = ?
             LIMIT 1`,
            [userId, caseId]
        );
        return rows[0] ? mapCase(rows[0]) : null;
    },

    async listForUser(userId) {
        const [rows] = await dbClient.query(
            `SELECT DISTINCT ${caseSelect}
             FROM cases c
             ${caseJoins}
             INNER JOIN case_participants participant
               ON participant.case_id = c.id
              AND participant.user_id = ?
              AND participant.can_view_public_messages = 1
             ORDER BY c.last_public_activity_at DESC, c.id DESC`,
            [userId]
        );
        return rows.map(mapCase);
    },

    async countNeedsStudentAttention(userId) {
        const [rows] = await dbClient.query(
            `SELECT COUNT(DISTINCT c.id) AS total
             FROM cases c
             INNER JOIN case_participants participant
               ON participant.case_id = c.id
              AND participant.user_id = ?
              AND participant.can_view_public_messages = 1
             LEFT JOIN notifications notification
               ON notification.target_type = 'case'
              AND notification.target_id = c.id
              AND notification.user_id = ?
              AND notification.read_at IS NULL
             WHERE c.internal_status = 'waiting_on_requester'
                OR notification.id IS NOT NULL`,
            [userId, userId]
        );
        return Number(rows[0]?.total || 0);
    },

    async listForAdmin(filters = {}) {
        const where = [];
        const params = [];

        if (filters.caseTypes?.length) {
            where.push(`c.case_type IN (${filters.caseTypes.map(() => '?').join(', ')})`);
            params.push(...filters.caseTypes);
        }
        if (filters.status) {
            where.push('c.internal_status = ?');
            params.push(filters.status);
        }
        if (filters.priority) {
            where.push('COALESCE(c.final_priority, c.suggested_priority) = ?');
            params.push(filters.priority);
        }
        if (filters.assignedTo === 'unassigned') {
            where.push('c.assigned_to IS NULL');
        } else if (filters.assignedTo) {
            where.push('c.assigned_to = ?');
            params.push(filters.assignedTo);
        }
        if (filters.subjectType) {
            if (filters.subjectType === 'messages') {
                where.push("EXISTS (SELECT 1 FROM case_subjects filter_subject WHERE filter_subject.case_id = c.id AND filter_subject.subject_type IN ('message', 'conversation'))");
            } else {
                where.push('EXISTS (SELECT 1 FROM case_subjects filter_subject WHERE filter_subject.case_id = c.id AND filter_subject.subject_type = ?)');
                params.push(filters.subjectType);
            }
        }
        if (filters.reason) {
            where.push('rcd.reason = ?');
            params.push(filters.reason);
        }
        if (filters.dateFrom) {
            where.push('DATE(c.created_at) >= ?');
            params.push(filters.dateFrom);
        }
        if (filters.dateTo) {
            where.push('DATE(c.created_at) <= ?');
            params.push(filters.dateTo);
        }
        if (filters.overdueOnly) {
            where.push("c.due_at < NOW() AND c.internal_status NOT IN ('resolved', 'closed', 'withdrawn')");
        }
        if (filters.context === 'transactions') {
            where.push("JSON_EXTRACT(rcd.incident_answers, '$.transactionRelated') = true");
        }
        if (filters.context === 'safety') {
            where.push("(rcd.immediate_danger = 1 OR rcd.reason = 'unsafe_meetup')");
        }
        if (filters.attention === 'needs_review') {
            where.push("c.internal_status IN ('new', 'triaged')");
        } else if (filters.attention === 'waiting') {
            where.push("c.internal_status IN ('waiting_on_requester', 'waiting_on_reported_student')");
        } else if (filters.attention === 'resolved_week') {
            where.push('c.resolved_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)');
        }
        if (filters.search) {
            where.push(`(
                c.case_reference LIKE ?
                OR c.subject LIKE ?
                OR creator.email LIKE ?
                OR scd.contact_email LIKE ?
                OR creator.first_name LIKE ?
                OR creator.last_name LIKE ?
            )`);
            const searchTerm = `%${filters.search}%`;
            params.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
        }

        const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
        const [rows] = await dbClient.query(
            `SELECT ${caseSelect}
             FROM cases c
             ${caseJoins}
             ${whereSql}
             ORDER BY
                FIELD(COALESCE(c.final_priority, c.suggested_priority), 'urgent', 'high', 'normal', 'low'),
                FIELD(c.internal_status, 'new', 'triaged', 'assigned', 'in_progress', 'investigating', 'waiting_on_requester', 'waiting_on_reported_student', 'escalated', 'action_taken', 'reopened', 'resolved', 'closed', 'withdrawn'),
                c.last_public_activity_at DESC,
                c.id DESC`,
            params
        );
        return rows.map(mapCase);
    },

    async addSupportDetails({ caseId, topic, preferredResponseMethod = 'in_app', contactEmail = null, diagnostics = null }) {
        await dbClient.query(
            `INSERT INTO support_case_details (case_id, topic, preferred_response_method, contact_email, diagnostics)
             VALUES (?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                topic = VALUES(topic),
                preferred_response_method = VALUES(preferred_response_method),
                contact_email = VALUES(contact_email),
                diagnostics = VALUES(diagnostics)`,
            [caseId, topic, preferredResponseMethod, contactEmail, diagnostics ? JSON.stringify(diagnostics) : null]
        );
    },

    async addReportDetails({ caseId, reason, incidentAnswers = null, immediateDanger = false }) {
        await dbClient.query(
            `INSERT INTO report_case_details (case_id, reason, incident_answers, immediate_danger)
             VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                reason = VALUES(reason),
                incident_answers = VALUES(incident_answers),
                immediate_danger = VALUES(immediate_danger)`,
            [caseId, reason, incidentAnswers ? JSON.stringify(incidentAnswers) : null, immediateDanger ? 1 : 0]
        );
    },

    async addParticipant({ caseId, userId, participantRole, canViewPublicMessages = true }) {
        await dbClient.query(
            `INSERT INTO case_participants (case_id, user_id, participant_role, can_view_public_messages)
             VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE can_view_public_messages = VALUES(can_view_public_messages)`,
            [caseId, userId, participantRole, canViewPublicMessages ? 1 : 0]
        );
    },

    async listParticipants(caseId) {
        const [rows] = await dbClient.query(
            `SELECT cp.*, u.first_name, u.last_name, u.email, u.staff_role
             FROM case_participants cp
             INNER JOIN users u ON u.id = cp.user_id
             WHERE cp.case_id = ?
             ORDER BY cp.created_at ASC, cp.id ASC`,
            [caseId]
        );
        return rows.map((row) => ({
            id: row.id,
            caseId: row.case_id,
            userId: row.user_id,
            participantRole: row.participant_role,
            canViewPublicMessages: Boolean(row.can_view_public_messages),
            user: {
                id: row.user_id,
                firstName: row.first_name,
                lastName: row.last_name,
                email: row.email,
                staffRole: row.staff_role
            }
        }));
    },

    async getAccountModerationContext(userId, currentCaseId) {
        const [[accountRows], [restrictionRows], [relatedRows]] = await Promise.all([
            dbClient.query(
                `SELECT id, email, account_status, created_at
                 FROM users
                 WHERE id = ?
                 LIMIT 1`,
                [userId]
            ),
            dbClient.query(
                `SELECT
                    SUM(CASE WHEN action_status = 'active' AND (ends_at IS NULL OR ends_at > NOW()) THEN 1 ELSE 0 END) AS active_restrictions,
                    SUM(CASE WHEN action_status IN ('reversed', 'expired') OR (ends_at IS NOT NULL AND ends_at <= NOW()) THEN 1 ELSE 0 END) AS completed_actions
                 FROM moderation_actions
                 WHERE target_type = 'account' AND target_id = ?`,
                [userId]
            ),
            dbClient.query(
                `SELECT COUNT(DISTINCT c.id) AS related_open_cases
                 FROM cases c
                 INNER JOIN case_subjects subject ON subject.case_id = c.id
                 WHERE subject.subject_type = 'account'
                   AND subject.subject_id = ?
                   AND c.id <> ?
                   AND c.internal_status NOT IN ('resolved', 'closed', 'withdrawn')`,
                [userId, currentCaseId]
            )
        ]);
        const account = accountRows[0];
        if (!account) return null;
        return {
            userId: account.id,
            verificationStatus: String(account.email || '').toLowerCase().endsWith('.edu') ? 'Campus email verified' : 'Account verified',
            accountStatus: account.account_status,
            createdAt: account.created_at,
            activeRestrictions: Number(restrictionRows[0]?.active_restrictions || 0),
            completedActions: Number(restrictionRows[0]?.completed_actions || 0),
            relatedOpenCases: Number(relatedRows[0]?.related_open_cases || 0)
        };
    },

    async listRelatedCasesForSubjects(caseId, subjects) {
        const accountIds = subjects
            .filter((subject) => subject.subjectType === 'account')
            .map((subject) => subject.subjectId);
        if (!accountIds.length) return [];
        const [rows] = await dbClient.query(
            `SELECT DISTINCT c.id, c.case_reference, c.case_type, c.internal_status, c.subject, c.created_at
             FROM cases c
             INNER JOIN case_subjects subject ON subject.case_id = c.id
             WHERE c.id <> ?
               AND subject.subject_type = 'account'
               AND subject.subject_id IN (${accountIds.map(() => '?').join(', ')})
             ORDER BY c.created_at DESC
             LIMIT 10`,
            [caseId, ...accountIds]
        );
        return rows.map((row) => ({
            id: row.id,
            reference: row.case_reference,
            caseType: row.case_type,
            internalStatus: row.internal_status,
            subject: row.subject,
            createdAt: row.created_at
        }));
    },

    async addSubject({ caseId, subjectType, subjectId = null, label = '' }) {
        const [result] = await dbClient.query(
            `INSERT INTO case_subjects (case_id, subject_type, subject_id, label)
             VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE label = VALUES(label)`,
            [caseId, subjectType, subjectId, label]
        );
        return result.insertId || null;
    },

    async listSubjects(caseId) {
        const [rows] = await dbClient.query(
            `SELECT
                cs.*,
                l.id AS listing_id,
                l.title AS listing_title,
                l.status AS listing_status,
                owner.id AS listing_owner_id,
                owner.first_name AS listing_owner_first_name,
                owner.last_name AS listing_owner_last_name,
                image.path AS listing_image_path,
                mt.id AS thread_id,
                mt.listing_id AS thread_listing_id,
                mt.buyer_id AS thread_buyer_id,
                mt.seller_id AS thread_seller_id
             FROM case_subjects cs
             LEFT JOIN listings l ON cs.subject_type = 'listing' AND l.id = cs.subject_id
             LEFT JOIN users owner ON owner.id = l.owner_id
             LEFT JOIN listing_images image ON image.id = (
                SELECT li.id FROM listing_images li
                WHERE li.listing_id = l.id
                  AND li.is_pending = FALSE
                  AND (li.is_approved = TRUE OR l.status NOT IN ('Active', 'Sold'))
                ORDER BY li.uploaded_at ASC
                LIMIT 1
             )
             LEFT JOIN message_threads mt ON cs.subject_type = 'conversation' AND mt.id = cs.subject_id
             WHERE cs.case_id = ?
             ORDER BY cs.created_at ASC, cs.id ASC`,
            [caseId]
        );
        return rows.map(mapSubject);
    },

    async addMessage({ caseId, senderId = null, authorType, messageKind = 'reply', body }) {
        const [result] = await dbClient.query(
            `INSERT INTO case_messages (case_id, sender_id, author_type, message_kind, body)
             VALUES (?, ?, ?, ?, ?)`,
            [caseId, senderId, authorType, messageKind, body]
        );
        await dbClient.query(
            `UPDATE cases
             SET last_public_activity_at = NOW(),
                 first_response_at = CASE
                    WHEN ? = 'staff' THEN COALESCE(first_response_at, NOW())
                    ELSE first_response_at
                 END
             WHERE id = ?`,
            [authorType, caseId]
        );

        const [rows] = await dbClient.query(
            `SELECT cm.*,
                    sender.id AS sender_id,
                    sender.first_name AS sender_first_name,
                    sender.last_name AS sender_last_name,
                    sender.email AS sender_email,
                    sender.staff_role AS sender_staff_role
             FROM case_messages cm
             LEFT JOIN users sender ON sender.id = cm.sender_id
             WHERE cm.id = ?
             LIMIT 1`,
            [result.insertId]
        );
        return mapMessage(rows[0]);
    },

    async listMessages(caseId) {
        const [rows] = await dbClient.query(
            `SELECT cm.*,
                    sender.id AS sender_id,
                    sender.first_name AS sender_first_name,
                    sender.last_name AS sender_last_name,
                    sender.email AS sender_email,
                    sender.staff_role AS sender_staff_role
             FROM case_messages cm
             LEFT JOIN users sender ON sender.id = cm.sender_id
             WHERE cm.case_id = ?
             ORDER BY cm.created_at ASC, cm.id ASC`,
            [caseId]
        );
        return rows.map(mapMessage);
    },

    async addInternalNote({ caseId, authorId, body }) {
        const [result] = await dbClient.query(
            `INSERT INTO case_internal_notes (case_id, author_id, body)
             VALUES (?, ?, ?)`,
            [caseId, authorId, body]
        );
        return result.insertId;
    },

    async listInternalNotes(caseId) {
        const [rows] = await dbClient.query(
            `SELECT note.*,
                    author.id AS author_id,
                    author.first_name AS author_first_name,
                    author.last_name AS author_last_name,
                    author.email AS author_email,
                    author.staff_role AS author_staff_role
             FROM case_internal_notes note
             LEFT JOIN users author ON author.id = note.author_id
             WHERE note.case_id = ?
             ORDER BY note.created_at ASC, note.id ASC`,
            [caseId]
        );
        return rows.map(mapNote);
    },

    async addEvidence({ caseId, subjectType, subjectId = null, evidenceType, snapshot, capturedBy = null }) {
        const [result] = await dbClient.query(
            `INSERT INTO case_evidence_snapshots (
                case_id, subject_type, subject_id, evidence_type, snapshot, captured_by
             ) VALUES (?, ?, ?, ?, ?, ?)`,
            [caseId, subjectType, subjectId, evidenceType, JSON.stringify(snapshot), capturedBy]
        );
        return result.insertId;
    },

    async listEvidence(caseId) {
        const [rows] = await dbClient.query(
            `SELECT * FROM case_evidence_snapshots
             WHERE case_id = ?
             ORDER BY created_at ASC, id ASC`,
            [caseId]
        );
        return rows.map(mapEvidence);
    },

    async addAttachment(data) {
        const [result] = await dbClient.query(
            `INSERT INTO case_attachments (
                case_id, message_id, uploaded_by, storage_key, original_filename,
                mime_type, byte_size, signature_type, storage_status,
                scan_next_attempt_at
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                data.caseId,
                data.messageId || null,
                data.uploadedBy,
                data.storageKey,
                data.originalFilename,
                data.mimeType,
                data.byteSize,
                data.signatureType,
                data.storageStatus || 'active',
                data.storageStatus === 'quarantined' ? new Date() : null
            ]
        );
        return this.findAttachmentById(result.insertId);
    },

    async findAttachmentById(attachmentId) {
        const [rows] = await dbClient.query(
            `SELECT * FROM case_attachments
             WHERE id = ? AND storage_status = 'active'
             LIMIT 1`,
            [attachmentId]
        );
        const row = rows[0];
        return row ? mapAttachment(row) : null;
    },

    async findAttachmentRecordById(attachmentId) {
        const [rows] = await dbClient.query(
            `SELECT * FROM case_attachments
             WHERE id = ? AND storage_status IN ('active', 'quarantined')
             LIMIT 1`,
            [attachmentId]
        );
        return rows[0] ? mapAttachment(rows[0]) : null;
    },

    async listAttachments(caseId) {
        const [rows] = await dbClient.query(
            `SELECT * FROM case_attachments
             WHERE case_id = ? AND storage_status IN ('active', 'quarantined')
             ORDER BY created_at ASC, id ASC`,
            [caseId]
        );
        return rows.map(mapAttachment);
    },

    async countAttachments(caseId) {
        const [rows] = await dbClient.query(
            `SELECT COUNT(*) AS total FROM case_attachments
             WHERE case_id = ? AND storage_status IN ('active', 'quarantined')`,
            [caseId]
        );
        return Number(rows[0].total || 0);
    },

    async countUnconfirmedAttachments(caseId) {
        const [rows] = await dbClient.query(
            `SELECT COUNT(*) AS total
             FROM case_attachments attachment
             WHERE attachment.case_id = ?
               AND attachment.storage_status IN ('active', 'quarantined')
               AND NOT EXISTS (
                   SELECT 1
                   FROM case_events receipt
                   WHERE receipt.event_type = 'private_attachment_received'
                     AND receipt.target_type = 'case_attachment'
                     AND receipt.target_id = attachment.id
               )`,
            [caseId]
        );
        return Number(rows[0].total || 0);
    },

    async markAttachmentPendingDeletion(attachmentId) {
        const [result] = await dbClient.query(
            `UPDATE case_attachments
             SET storage_status = 'pending_deletion', scan_next_attempt_at = NULL
             WHERE id = ? AND storage_status IN ('active', 'quarantined')`,
            [attachmentId]
        );
        return result.affectedRows === 1;
    },

    async markAttachmentPendingDeletionIfUnconfirmed(attachmentId, uploadedBy) {
        const [result] = await dbClient.query(
            `UPDATE case_attachments attachment
             SET storage_status = 'pending_deletion',
                 scan_next_attempt_at = NULL
             WHERE attachment.id = ?
               AND attachment.uploaded_by = ?
               AND attachment.storage_status IN ('active', 'quarantined')
               AND NOT EXISTS (
                   SELECT 1
                   FROM case_events receipt
                   WHERE receipt.event_type = 'private_attachment_received'
                     AND receipt.target_type = 'case_attachment'
                     AND receipt.target_id = attachment.id
               )`,
            [attachmentId, uploadedBy]
        );
        return result.affectedRows === 1;
    },

    async recordAttachmentReceipt({ caseId, attachmentId, actorId }) {
        const [result] = await dbClient.query(
            `INSERT INTO case_events (
                case_id, actor_id, event_type, target_type, target_id, reason
             )
             SELECT attachment.case_id, ?, 'private_attachment_received',
                    'case_attachment', attachment.id,
                    'Staff confirmed receipt of private evidence.'
             FROM case_attachments attachment
             WHERE attachment.id = ?
               AND attachment.case_id = ?
               AND attachment.storage_status IN ('active', 'quarantined')
               AND NOT EXISTS (
                   SELECT 1
                   FROM case_events receipt
                   WHERE receipt.event_type = 'private_attachment_received'
                     AND receipt.target_type = 'case_attachment'
                     AND receipt.target_id = attachment.id
               )`,
            [actorId, attachmentId, caseId]
        );
        return result.affectedRows === 1;
    },

    async restoreAttachmentStorageStatus(attachmentId, storageStatus) {
        if (!['active', 'quarantined'].includes(storageStatus)) return false;
        const [result] = await dbClient.query(
            `UPDATE case_attachments
             SET storage_status = ?
             WHERE id = ? AND storage_status = 'pending_deletion'`,
            [storageStatus, attachmentId]
        );
        return result.affectedRows === 1;
    },

    async markAttachmentDeleted(attachmentId) {
        const [result] = await dbClient.query(
            `UPDATE case_attachments
             SET storage_status = 'deleted', deleted_at = NOW()
             WHERE id = ? AND storage_status = 'pending_deletion'`,
            [attachmentId]
        );
        return result.affectedRows === 1;
    },

    async addEvent({
        caseId,
        actorId = null,
        eventType,
        targetType = null,
        targetId = null,
        beforeData = null,
        afterData = null,
        reason = ''
    }) {
        const [result] = await dbClient.query(
            `INSERT INTO case_events (
                case_id, actor_id, event_type, target_type, target_id,
                before_data, after_data, reason
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                caseId,
                actorId,
                eventType,
                targetType,
                targetId,
                beforeData ? JSON.stringify(beforeData) : null,
                afterData ? JSON.stringify(afterData) : null,
                reason
            ]
        );
        return result.insertId;
    },

    async listEvents(caseId) {
        const [rows] = await dbClient.query(
            `SELECT ce.*,
                    actor.id AS actor_id,
                    actor.first_name AS actor_first_name,
                    actor.last_name AS actor_last_name,
                    actor.email AS actor_email,
                    actor.staff_role AS actor_staff_role
             FROM case_events ce
             LEFT JOIN users actor ON actor.id = ce.actor_id
             WHERE ce.case_id = ?
             ORDER BY ce.created_at ASC, ce.id ASC`,
            [caseId]
        );
        return rows.map(mapEvent);
    },

    async updateStatus(caseId, status) {
        await dbClient.query(
            `UPDATE cases
             SET internal_status = ?,
                 resolved_at = CASE
                    WHEN ? = 'resolved' THEN COALESCE(resolved_at, NOW())
                    WHEN ? = 'reopened' THEN NULL
                    ELSE resolved_at
                 END,
                 closed_at = CASE
                    WHEN ? = 'closed' THEN COALESCE(closed_at, NOW())
                    WHEN ? = 'reopened' THEN NULL
                    ELSE closed_at
                 END
             WHERE id = ?`,
            [status, status, status, status, status, caseId]
        );
        return findCaseById(dbClient, caseId);
    },

    async assignCase(caseId, staffUserId) {
        await dbClient.query('UPDATE cases SET assigned_to = ? WHERE id = ?', [staffUserId || null, caseId]);
        return findCaseById(dbClient, caseId);
    },

    async updatePriority(caseId, priority) {
        await dbClient.query('UPDATE cases SET final_priority = ? WHERE id = ?', [priority, caseId]);
        return findCaseById(dbClient, caseId);
    },

    async markReportWithdrawn(caseId, userId) {
        await dbClient.query(
            `UPDATE report_case_details
             SET withdrawn_at = NOW(), withdrawn_by = ?
             WHERE case_id = ?`,
            [userId, caseId]
        );
        await dbClient.query(
            `UPDATE cases
             SET internal_status = 'withdrawn'
             WHERE id = ?`,
            [caseId]
        );
        return findCaseById(dbClient, caseId);
    },

    async createModerationAction(data) {
        const [result] = await dbClient.query(
            `INSERT INTO moderation_actions (
                case_id,
                action_type,
                target_type,
                target_id,
                policy_reason,
                internal_explanation,
                student_explanation,
                actor_id,
                approved_by,
                ends_at,
                reversal_of_id
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                data.caseId,
                data.actionType,
                data.targetType,
                data.targetId,
                data.policyReason,
                data.internalExplanation,
                data.studentExplanation,
                data.actorId,
                data.approvedBy || null,
                data.endsAt || null,
                data.reversalOfId || null
            ]
        );
        return findModerationActionById(dbClient, result.insertId);
    },

    async findModerationActionById(actionId) {
        return findModerationActionById(dbClient, actionId);
    },

    async listModerationActions(caseId) {
        const [rows] = await dbClient.query(
            `SELECT action.*,
                    actor.id AS actor_id,
                    actor.first_name AS actor_first_name,
                    actor.last_name AS actor_last_name,
                    actor.email AS actor_email,
                    actor.staff_role AS actor_staff_role,
                    approver.id AS approver_id,
                    approver.first_name AS approver_first_name,
                    approver.last_name AS approver_last_name,
                    approver.email AS approver_email,
                    approver.staff_role AS approver_staff_role
             FROM moderation_actions action
             LEFT JOIN users actor ON actor.id = action.actor_id
             LEFT JOIN users approver ON approver.id = action.approved_by
             WHERE action.case_id = ?
             ORDER BY action.created_at ASC, action.id ASC`,
            [caseId]
        );
        return rows.map(mapModerationAction);
    },

    async listModerationHistory(filters = {}) {
        const where = [];
        const params = [];
        if (filters.actionType) {
            where.push('action.action_type = ?');
            params.push(filters.actionType);
        }
        if (filters.status) {
            where.push('action.action_status = ?');
            params.push(filters.status);
        }
        if (filters.search) {
            where.push('(c.case_reference LIKE ? OR c.subject LIKE ? OR action.policy_reason LIKE ?)');
            const term = `%${filters.search}%`;
            params.push(term, term, term);
        }
        const [rows] = await dbClient.query(
            `SELECT action.*,
                    c.case_reference, c.subject AS case_subject,
                    actor.id AS actor_id,
                    actor.first_name AS actor_first_name,
                    actor.last_name AS actor_last_name,
                    actor.email AS actor_email,
                    actor.staff_role AS actor_staff_role,
                    approver.id AS approver_id,
                    approver.first_name AS approver_first_name,
                    approver.last_name AS approver_last_name,
                    approver.email AS approver_email,
                    approver.staff_role AS approver_staff_role
             FROM moderation_actions action
             INNER JOIN cases c ON c.id = action.case_id
             LEFT JOIN users actor ON actor.id = action.actor_id
             LEFT JOIN users approver ON approver.id = action.approved_by
             ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
             ORDER BY action.created_at DESC, action.id DESC
             LIMIT 200`,
            params
        );
        return rows.map((row) => ({
            ...mapModerationAction(row),
            caseReference: row.case_reference,
            caseSubject: row.case_subject
        }));
    },

    async markModerationActionReversed(actionId) {
        await dbClient.query(
            `UPDATE moderation_actions
             SET action_status = 'reversed'
             WHERE id = ? AND action_status = 'active'`,
            [actionId]
        );
        return findModerationActionById(dbClient, actionId);
    },

    async hasEnforcementAction(caseId) {
        const [rows] = await dbClient.query(
            `SELECT COUNT(*) AS total
             FROM moderation_actions
             WHERE case_id = ? AND action_status = 'active'`,
            [caseId]
        );
        return Number(rows[0].total || 0) > 0;
    },

    async hasActiveRestriction(targetType, targetId, actionType) {
        const [rows] = await dbClient.query(
            `SELECT COUNT(*) AS total
             FROM moderation_actions
             WHERE target_type = ?
               AND target_id = ?
               AND action_type = ?
               AND action_status = 'active'
               AND (ends_at IS NULL OR ends_at > NOW())`,
            [targetType, targetId, actionType]
        );
        return Number(rows[0].total || 0) > 0;
    },

    async findLatestActiveAccountRestriction(userId) {
        const [rows] = await dbClient.query(
            `SELECT action.*,
                    actor.id AS actor_id,
                    actor.first_name AS actor_first_name,
                    actor.last_name AS actor_last_name,
                    actor.email AS actor_email,
                    actor.staff_role AS actor_staff_role,
                    approver.id AS approver_id,
                    approver.first_name AS approver_first_name,
                    approver.last_name AS approver_last_name,
                    approver.email AS approver_email,
                    approver.staff_role AS approver_staff_role
             FROM moderation_actions action
             LEFT JOIN users actor ON actor.id = action.actor_id
             LEFT JOIN users approver ON approver.id = action.approved_by
             WHERE action.target_type = 'account'
               AND action.target_id = ?
               AND action.action_status = 'active'
               AND action.action_type IN ('temporary_account_restriction', 'permanent_suspension')
               AND (action.ends_at IS NULL OR action.ends_at > NOW())
             ORDER BY action.created_at DESC, action.id DESC
             LIMIT 1`,
            [userId]
        );
        return rows[0] ? mapModerationAction(rows[0]) : null;
    },

    async createAppealDetails({ caseId, moderationActionId, statement }) {
        await dbClient.query(
            `INSERT INTO appeal_case_details (case_id, moderation_action_id, statement)
             VALUES (?, ?, ?)`,
            [caseId, moderationActionId, statement]
        );
    },

    async findAppealByActionId(moderationActionId) {
        const [rows] = await dbClient.query(
            `SELECT c.id, c.case_reference, c.internal_status
             FROM appeal_case_details appeal
             INNER JOIN cases c ON c.id = appeal.case_id
             WHERE appeal.moderation_action_id = ?
             LIMIT 1`,
            [moderationActionId]
        );
        return rows[0] ? {
            id: rows[0].id,
            reference: rows[0].case_reference,
            internalStatus: rows[0].internal_status
        } : null;
    },

    async decideAppeal({ caseId, reviewerId, outcome }) {
        await dbClient.query(
            `UPDATE appeal_case_details
             SET reviewer_id = ?, outcome = ?, decided_at = NOW()
             WHERE case_id = ?`,
            [reviewerId, outcome, caseId]
        );
    },

    async createCaseLink({ sourceCaseId, targetCaseId, linkType, createdBy }) {
        await dbClient.query(
            `INSERT INTO case_links (source_case_id, target_case_id, link_type, created_by)
             VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE created_by = VALUES(created_by)`,
            [sourceCaseId, targetCaseId, linkType, createdBy || null]
        );
    },

    async createUserBlock(blockerId, blockedId) {
        await dbClient.query(
            `INSERT INTO user_blocks (blocker_id, blocked_id)
             VALUES (?, ?)
             ON DUPLICATE KEY UPDATE created_at = created_at`,
            [blockerId, blockedId]
        );
    },

    async removeUserBlock(blockerId, blockedId) {
        const [result] = await dbClient.query(
            'DELETE FROM user_blocks WHERE blocker_id = ? AND blocked_id = ?',
            [blockerId, blockedId]
        );
        return result.affectedRows > 0;
    },

    async isUserBlockedBetween(firstUserId, secondUserId) {
        const [rows] = await dbClient.query(
            `SELECT COUNT(*) AS total
             FROM user_blocks
             WHERE (blocker_id = ? AND blocked_id = ?)
                OR (blocker_id = ? AND blocked_id = ?)`,
            [firstUserId, secondUserId, secondUserId, firstUserId]
        );
        return Number(rows[0].total || 0) > 0;
    },

    async countOpenByType() {
        const [rows] = await dbClient.query(
            `SELECT case_type, COUNT(*) AS total
             FROM cases
             WHERE internal_status NOT IN ('resolved', 'closed', 'withdrawn')
             GROUP BY case_type`
        );
        return rows.reduce((counts, row) => ({
            ...counts,
            [row.case_type]: Number(row.total || 0)
        }), {});
    },

    async countCreatedSince(days = 7) {
        const [rows] = await dbClient.query(
            'SELECT COUNT(*) AS total FROM cases WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)',
            [days]
        );
        return Number(rows[0].total || 0);
    },

    // Weekly inflow grouped by case_type (report / appeal / support types), for the
    // admin dashboard "N new this week" queue signals. Mirrors countOpenByType().
    async countCreatedSinceByType(days = 7) {
        const [rows] = await dbClient.query(
            `SELECT case_type, COUNT(*) AS total
             FROM cases
             WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
             GROUP BY case_type`,
            [days]
        );
        return rows.reduce((counts, row) => ({
            ...counts,
            [row.case_type]: Number(row.total || 0)
        }), {});
    },

    async getOperationalMetrics() {
        const [[summaryRows], [timingRows], [eventRows]] = await Promise.all([
            dbClient.query(
                `SELECT
                    COUNT(*) AS total,
                    SUM(internal_status NOT IN ('resolved', 'closed', 'withdrawn')) AS open_total,
                    SUM(case_type = 'report' AND internal_status NOT IN ('resolved', 'closed', 'withdrawn')) AS open_reports,
                    SUM(case_type = 'appeal' AND internal_status NOT IN ('resolved', 'closed', 'withdrawn')) AS open_appeals,
                    SUM(COALESCE(final_priority, suggested_priority) = 'urgent'
                        AND internal_status NOT IN ('resolved', 'closed', 'withdrawn')) AS urgent_open,
                    SUM(due_at < NOW() AND internal_status NOT IN ('resolved', 'closed', 'withdrawn')) AS overdue
                 FROM cases`
            ),
            dbClient.query(
                `SELECT
                    AVG(CASE WHEN first_response_at IS NOT NULL
                        THEN TIMESTAMPDIFF(MINUTE, created_at, first_response_at) END) AS avg_first_response_minutes,
                    AVG(CASE WHEN resolved_at IS NOT NULL
                        THEN TIMESTAMPDIFF(MINUTE, created_at, resolved_at) END) AS avg_resolution_minutes
                 FROM cases`
            ),
            dbClient.query(
                `SELECT
                    SUM(event_type = 'case_reopened') AS reopened,
                    SUM(event_type = 'moderation_action_reversed') AS reversals
                 FROM case_events`
            )
        ]);
        const summary = summaryRows[0] || {};
        const timing = timingRows[0] || {};
        const events = eventRows[0] || {};
        return {
            total: Number(summary.total || 0),
            open: Number(summary.open_total || 0),
            openReports: Number(summary.open_reports || 0),
            openAppeals: Number(summary.open_appeals || 0),
            urgentOpen: Number(summary.urgent_open || 0),
            overdue: Number(summary.overdue || 0),
            averageFirstResponseMinutes: Math.round(Number(timing.avg_first_response_minutes || 0)),
            averageResolutionMinutes: Math.round(Number(timing.avg_resolution_minutes || 0)),
            reopened: Number(events.reopened || 0),
            reversals: Number(events.reversals || 0)
        };
    },

    async listActiveAdminUsers() {
        const [rows] = await dbClient.query(
            `SELECT id, first_name, last_name, email, staff_role
             FROM users
             WHERE role = 'admin' AND account_status = 'Active'
             ORDER BY first_name, last_name, id`
        );
        return rows.map((row) => ({
            id: row.id,
            firstName: row.first_name,
            lastName: row.last_name,
            email: row.email,
            staffRole: row.staff_role
        }));
    }
});

export const caseRepository = createCaseRepository(db);
