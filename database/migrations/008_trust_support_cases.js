const tableExists = async (db, databaseName, tableName) => {
    const [rows] = await db.query(
        `SELECT COUNT(*) AS total
         FROM INFORMATION_SCHEMA.TABLES
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?`,
        [databaseName, tableName]
    );
    return Number(rows[0].total || 0) > 0;
};

const columnExists = async (db, databaseName, tableName, columnName) => {
    const [rows] = await db.query(
        `SELECT COUNT(*) AS total
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
        [databaseName, tableName, columnName]
    );
    return Number(rows[0].total || 0) > 0;
};

const indexExists = async (db, databaseName, tableName, indexName) => {
    const [rows] = await db.query(
        `SELECT COUNT(*) AS total
         FROM INFORMATION_SCHEMA.STATISTICS
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND INDEX_NAME = ?`,
        [databaseName, tableName, indexName]
    );
    return Number(rows[0].total || 0) > 0;
};

const createTableIfMissing = async (db, databaseName, tableName, statement) => {
    if (await tableExists(db, databaseName, tableName)) {
        console.log(`Skipped ${tableName}. Table already exists.`);
        return;
    }

    await db.query(statement);
    console.log(`Added ${tableName}.`);
};

const createTrustSupportTables = async (db, databaseName) => {
    if (!(await columnExists(db, databaseName, 'users', 'staff_role'))) {
        await db.query(
            `ALTER TABLE users
             ADD COLUMN staff_role ENUM('support_agent', 'moderator', 'senior_moderator', 'administrator') NULL AFTER role`
        );
        console.log('Added users.staff_role.');
    } else {
        console.log('Skipped users.staff_role. Column already exists.');
    }

    await db.query("UPDATE users SET staff_role = 'administrator' WHERE role = 'admin' AND staff_role IS NULL");

    await createTableIfMissing(db, databaseName, 'cases',
        `CREATE TABLE cases (
            id BIGINT AUTO_INCREMENT PRIMARY KEY,
            case_reference CHAR(14) NULL UNIQUE,
            case_type ENUM('support', 'technical_issue', 'feedback', 'report', 'appeal') NOT NULL,
            internal_status ENUM('new', 'triaged', 'assigned', 'in_progress', 'investigating', 'waiting_on_requester', 'waiting_on_reported_student', 'escalated', 'action_taken', 'resolved', 'closed', 'reopened', 'withdrawn') NOT NULL DEFAULT 'new',
            subject VARCHAR(120) NOT NULL,
            suggested_priority ENUM('urgent', 'high', 'normal', 'low') NOT NULL DEFAULT 'normal',
            final_priority ENUM('urgent', 'high', 'normal', 'low') NULL,
            created_by INT NULL,
            assigned_to INT NULL,
            legacy_inquiry_id INT NULL UNIQUE,
            submission_key CHAR(36) NULL,
            due_at DATETIME NULL,
            first_response_at DATETIME NULL,
            resolved_at DATETIME NULL,
            closed_at DATETIME NULL,
            retention_hold_until DATETIME NULL,
            retention_hold_reason VARCHAR(255) NOT NULL DEFAULT '',
            last_public_activity_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            CONSTRAINT fk_cases_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
            CONSTRAINT fk_cases_assigned_to FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL,
            CONSTRAINT fk_cases_legacy_inquiry FOREIGN KEY (legacy_inquiry_id) REFERENCES inquiries(id) ON DELETE SET NULL,
            CONSTRAINT uq_cases_submission_key UNIQUE (submission_key)
        )`);

    if (!(await columnExists(db, databaseName, 'cases', 'submission_key'))) {
        await db.query('ALTER TABLE cases ADD COLUMN submission_key CHAR(36) NULL AFTER legacy_inquiry_id');
        console.log('Added cases.submission_key.');
    } else {
        console.log('Skipped cases.submission_key. Column already exists.');
    }

    if (!(await columnExists(db, databaseName, 'cases', 'retention_hold_until'))) {
        await db.query(
            `ALTER TABLE cases
             ADD COLUMN retention_hold_until DATETIME NULL AFTER closed_at,
             ADD COLUMN retention_hold_reason VARCHAR(255) NOT NULL DEFAULT '' AFTER retention_hold_until`
        );
        console.log('Added case retention hold fields.');
    } else {
        console.log('Skipped case retention hold fields. Columns already exist.');
    }

    await createTableIfMissing(db, databaseName, 'support_case_details',
        `CREATE TABLE support_case_details (
            case_id BIGINT PRIMARY KEY,
            topic VARCHAR(80) NOT NULL DEFAULT 'general',
            preferred_response_method ENUM('in_app', 'email') NOT NULL DEFAULT 'in_app',
            contact_email VARCHAR(120) NULL,
            diagnostics JSON NULL,
            CONSTRAINT fk_support_case_details_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
        )`);

    if (!(await columnExists(db, databaseName, 'support_case_details', 'contact_email'))) {
        await db.query('ALTER TABLE support_case_details ADD COLUMN contact_email VARCHAR(120) NULL AFTER preferred_response_method');
        console.log('Added support_case_details.contact_email.');
    } else {
        console.log('Skipped support_case_details.contact_email. Column already exists.');
    }

    await createTableIfMissing(db, databaseName, 'report_case_details',
        `CREATE TABLE report_case_details (
            case_id BIGINT PRIMARY KEY,
            reason VARCHAR(80) NOT NULL,
            incident_answers JSON NULL,
            immediate_danger TINYINT(1) NOT NULL DEFAULT 0,
            withdrawn_at DATETIME NULL,
            withdrawn_by INT NULL,
            CONSTRAINT fk_report_case_details_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
            CONSTRAINT fk_report_case_details_withdrawn_by FOREIGN KEY (withdrawn_by) REFERENCES users(id) ON DELETE SET NULL
        )`);

    await createTableIfMissing(db, databaseName, 'case_participants',
        `CREATE TABLE case_participants (
            id BIGINT AUTO_INCREMENT PRIMARY KEY,
            case_id BIGINT NOT NULL,
            user_id INT NOT NULL,
            participant_role ENUM('requester', 'reporter', 'reported_student', 'subject_owner', 'support_agent', 'moderator', 'appeal_reviewer') NOT NULL,
            can_view_public_messages TINYINT(1) NOT NULL DEFAULT 1,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT uq_case_participants_role UNIQUE (case_id, user_id, participant_role),
            CONSTRAINT fk_case_participants_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
            CONSTRAINT fk_case_participants_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )`);

    await createTableIfMissing(db, databaseName, 'case_subjects',
        `CREATE TABLE case_subjects (
            id BIGINT AUTO_INCREMENT PRIMARY KEY,
            case_id BIGINT NOT NULL,
            subject_type ENUM('listing', 'account', 'conversation', 'message', 'moderation_action', 'other') NOT NULL,
            subject_id BIGINT NULL,
            label VARCHAR(160) NOT NULL DEFAULT '',
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT uq_case_subjects_target UNIQUE (case_id, subject_type, subject_id),
            CONSTRAINT fk_case_subjects_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
        )`);

    await createTableIfMissing(db, databaseName, 'case_messages',
        `CREATE TABLE case_messages (
            id BIGINT AUTO_INCREMENT PRIMARY KEY,
            case_id BIGINT NOT NULL,
            sender_id INT NULL,
            author_type ENUM('requester', 'staff', 'system') NOT NULL,
            message_kind ENUM('initial', 'reply', 'information_request', 'resolution_summary') NOT NULL DEFAULT 'reply',
            body TEXT NOT NULL,
            legacy_inquiry_id INT NULL UNIQUE,
            legacy_inquiry_reply_id INT NULL UNIQUE,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT fk_case_messages_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
            CONSTRAINT fk_case_messages_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE SET NULL,
            CONSTRAINT fk_case_messages_legacy_inquiry FOREIGN KEY (legacy_inquiry_id) REFERENCES inquiries(id) ON DELETE SET NULL,
            CONSTRAINT fk_case_messages_legacy_reply FOREIGN KEY (legacy_inquiry_reply_id) REFERENCES inquiry_replies(id) ON DELETE SET NULL
        )`);

    await createTableIfMissing(db, databaseName, 'case_internal_notes',
        `CREATE TABLE case_internal_notes (
            id BIGINT AUTO_INCREMENT PRIMARY KEY,
            case_id BIGINT NOT NULL,
            author_id INT NULL,
            body TEXT NOT NULL,
            legacy_inquiry_id INT NULL UNIQUE,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT fk_case_internal_notes_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
            CONSTRAINT fk_case_internal_notes_author FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE SET NULL,
            CONSTRAINT fk_case_internal_notes_legacy_inquiry FOREIGN KEY (legacy_inquiry_id) REFERENCES inquiries(id) ON DELETE SET NULL
        )`);

    await createTableIfMissing(db, databaseName, 'case_attachments',
        `CREATE TABLE case_attachments (
            id BIGINT AUTO_INCREMENT PRIMARY KEY,
            case_id BIGINT NOT NULL,
            message_id BIGINT NULL,
            uploaded_by INT NULL,
            storage_key VARCHAR(255) NOT NULL UNIQUE,
            original_filename VARCHAR(255) NOT NULL,
            mime_type ENUM('image/jpeg', 'image/png', 'image/webp', 'application/pdf') NOT NULL,
            byte_size INT UNSIGNED NOT NULL,
            signature_type ENUM('jpg', 'png', 'webp', 'pdf') NOT NULL,
            storage_status ENUM('active', 'quarantined', 'pending_deletion', 'deleted') NOT NULL DEFAULT 'active',
            scan_attempt_count TINYINT UNSIGNED NOT NULL DEFAULT 0,
            scan_next_attempt_at DATETIME NULL,
            scan_last_error VARCHAR(500) NOT NULL DEFAULT '',
            scanned_at DATETIME NULL,
            deleted_at DATETIME NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT fk_case_attachments_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
            CONSTRAINT fk_case_attachments_message FOREIGN KEY (message_id) REFERENCES case_messages(id) ON DELETE SET NULL,
            CONSTRAINT fk_case_attachments_uploader FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL
        )`);

    if (!(await columnExists(db, databaseName, 'case_attachments', 'scan_attempt_count'))) {
        await db.query(
            `ALTER TABLE case_attachments
             ADD COLUMN scan_attempt_count TINYINT UNSIGNED NOT NULL DEFAULT 0 AFTER storage_status,
             ADD COLUMN scan_next_attempt_at DATETIME NULL AFTER scan_attempt_count,
             ADD COLUMN scan_last_error VARCHAR(500) NOT NULL DEFAULT '' AFTER scan_next_attempt_at,
             ADD COLUMN scanned_at DATETIME NULL AFTER scan_last_error`
        );
        console.log('Added case attachment scan fields.');
    } else {
        console.log('Skipped case attachment scan fields. Columns already exist.');
    }

    const [attachmentStatusRows] = await db.query(
        `SELECT COLUMN_TYPE
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'case_attachments' AND COLUMN_NAME = 'storage_status'`,
        [databaseName]
    );
    if (attachmentStatusRows[0] && !attachmentStatusRows[0].COLUMN_TYPE.includes('pending_deletion')) {
        await db.query(
            `ALTER TABLE case_attachments
             MODIFY COLUMN storage_status ENUM('active', 'quarantined', 'pending_deletion', 'deleted') NOT NULL DEFAULT 'active'`
        );
        console.log('Added pending_deletion case attachment status.');
    } else {
        console.log('Skipped case attachment storage status. Already up to date.');
    }

    await createTableIfMissing(db, databaseName, 'case_evidence_snapshots',
        `CREATE TABLE case_evidence_snapshots (
            id BIGINT AUTO_INCREMENT PRIMARY KEY,
            case_id BIGINT NOT NULL,
            subject_type ENUM('listing', 'account', 'conversation', 'message', 'moderation_action', 'other') NOT NULL,
            subject_id BIGINT NULL,
            evidence_type VARCHAR(80) NOT NULL,
            snapshot JSON NOT NULL,
            captured_by INT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT fk_case_evidence_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
            CONSTRAINT fk_case_evidence_captured_by FOREIGN KEY (captured_by) REFERENCES users(id) ON DELETE SET NULL
        )`);

    await createTableIfMissing(db, databaseName, 'case_events',
        `CREATE TABLE case_events (
            id BIGINT AUTO_INCREMENT PRIMARY KEY,
            case_id BIGINT NOT NULL,
            actor_id INT NULL,
            event_type VARCHAR(80) NOT NULL,
            target_type VARCHAR(80) NULL,
            target_id BIGINT NULL,
            before_data JSON NULL,
            after_data JSON NULL,
            reason VARCHAR(500) NOT NULL DEFAULT '',
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT fk_case_events_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
            CONSTRAINT fk_case_events_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
        )`);

    await createTableIfMissing(db, databaseName, 'case_links',
        `CREATE TABLE case_links (
            id BIGINT AUTO_INCREMENT PRIMARY KEY,
            source_case_id BIGINT NOT NULL,
            target_case_id BIGINT NOT NULL,
            link_type ENUM('duplicate', 'related', 'converted_from_support', 'parent_appeal', 'merged') NOT NULL,
            created_by INT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT uq_case_links UNIQUE (source_case_id, target_case_id, link_type),
            CONSTRAINT fk_case_links_source FOREIGN KEY (source_case_id) REFERENCES cases(id) ON DELETE CASCADE,
            CONSTRAINT fk_case_links_target FOREIGN KEY (target_case_id) REFERENCES cases(id) ON DELETE CASCADE,
            CONSTRAINT fk_case_links_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
            CONSTRAINT chk_case_links_not_self CHECK (source_case_id <> target_case_id)
        )`);

    await createTableIfMissing(db, databaseName, 'user_blocks',
        `CREATE TABLE user_blocks (
            blocker_id INT NOT NULL,
            blocked_id INT NOT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (blocker_id, blocked_id),
            CONSTRAINT fk_user_blocks_blocker FOREIGN KEY (blocker_id) REFERENCES users(id) ON DELETE CASCADE,
            CONSTRAINT fk_user_blocks_blocked FOREIGN KEY (blocked_id) REFERENCES users(id) ON DELETE CASCADE,
            CONSTRAINT chk_user_blocks_not_self CHECK (blocker_id <> blocked_id)
        )`);

    await createTableIfMissing(db, databaseName, 'moderation_actions',
        `CREATE TABLE moderation_actions (
            id BIGINT AUTO_INCREMENT PRIMARY KEY,
            case_id BIGINT NOT NULL,
            action_type ENUM('education', 'warning', 'listing_hide', 'listing_remove', 'listing_restore', 'temporary_account_restriction', 'temporary_messaging_restriction', 'permanent_suspension', 'reversal') NOT NULL,
            target_type ENUM('listing', 'account', 'conversation', 'message') NOT NULL,
            target_id BIGINT NOT NULL,
            policy_reason VARCHAR(120) NOT NULL,
            internal_explanation TEXT NOT NULL,
            student_explanation TEXT NOT NULL,
            actor_id INT NOT NULL,
            approved_by INT NULL,
            action_status ENUM('active', 'reversed', 'expired') NOT NULL DEFAULT 'active',
            starts_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            ends_at DATETIME NULL,
            reversal_of_id BIGINT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT fk_moderation_actions_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
            CONSTRAINT fk_moderation_actions_actor FOREIGN KEY (actor_id) REFERENCES users(id),
            CONSTRAINT fk_moderation_actions_approved_by FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL,
            CONSTRAINT fk_moderation_actions_reversal FOREIGN KEY (reversal_of_id) REFERENCES moderation_actions(id) ON DELETE SET NULL
        )`);

    await createTableIfMissing(db, databaseName, 'appeal_case_details',
        `CREATE TABLE appeal_case_details (
            case_id BIGINT PRIMARY KEY,
            moderation_action_id BIGINT NOT NULL,
            statement TEXT NOT NULL,
            reviewer_id INT NULL,
            outcome ENUM('upheld', 'modified', 'reversed') NULL,
            decided_at DATETIME NULL,
            CONSTRAINT uq_appeal_moderation_action UNIQUE (moderation_action_id),
            CONSTRAINT fk_appeal_case_details_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
            CONSTRAINT fk_appeal_case_details_action FOREIGN KEY (moderation_action_id) REFERENCES moderation_actions(id),
            CONSTRAINT fk_appeal_case_details_reviewer FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE SET NULL
        )`);

    await createTableIfMissing(db, databaseName, 'notification_deliveries',
        `CREATE TABLE notification_deliveries (
            id BIGINT AUTO_INCREMENT PRIMARY KEY,
            notification_id INT NOT NULL,
            channel ENUM('email') NOT NULL DEFAULT 'email',
            recipient VARCHAR(120) NOT NULL,
            delivery_status ENUM('pending', 'processing', 'sent', 'failed', 'dead_letter') NOT NULL DEFAULT 'pending',
            attempt_count TINYINT UNSIGNED NOT NULL DEFAULT 0,
            next_attempt_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            last_error VARCHAR(500) NOT NULL DEFAULT '',
            sent_at DATETIME NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            CONSTRAINT uq_notification_delivery UNIQUE (notification_id, channel),
            CONSTRAINT fk_notification_deliveries_notification FOREIGN KEY (notification_id) REFERENCES notifications(id) ON DELETE CASCADE
        )`);

    const indexes = [
        ['cases', 'idx_cases_type_status_created', 'CREATE INDEX idx_cases_type_status_created ON cases(case_type, internal_status, created_at)'],
        ['cases', 'idx_cases_creator_updated', 'CREATE INDEX idx_cases_creator_updated ON cases(created_by, updated_at)'],
        ['cases', 'idx_cases_assignee_status', 'CREATE INDEX idx_cases_assignee_status ON cases(assigned_to, internal_status)'],
        ['cases', 'uq_cases_submission_key', 'CREATE UNIQUE INDEX uq_cases_submission_key ON cases(submission_key)'],
        ['case_participants', 'idx_case_participants_user_case', 'CREATE INDEX idx_case_participants_user_case ON case_participants(user_id, case_id)'],
        ['case_subjects', 'idx_case_subjects_target', 'CREATE INDEX idx_case_subjects_target ON case_subjects(subject_type, subject_id)'],
        ['case_messages', 'idx_case_messages_case_created', 'CREATE INDEX idx_case_messages_case_created ON case_messages(case_id, created_at)'],
        ['case_internal_notes', 'idx_case_notes_case_created', 'CREATE INDEX idx_case_notes_case_created ON case_internal_notes(case_id, created_at)'],
        ['case_evidence_snapshots', 'idx_case_evidence_case_created', 'CREATE INDEX idx_case_evidence_case_created ON case_evidence_snapshots(case_id, created_at)'],
        ['case_events', 'idx_case_events_case_created', 'CREATE INDEX idx_case_events_case_created ON case_events(case_id, created_at)'],
        ['moderation_actions', 'idx_moderation_actions_target', 'CREATE INDEX idx_moderation_actions_target ON moderation_actions(target_type, target_id, action_status)'],
        ['moderation_actions', 'idx_moderation_actions_case', 'CREATE INDEX idx_moderation_actions_case ON moderation_actions(case_id, created_at)'],
        ['appeal_case_details', 'uq_appeal_moderation_action', 'CREATE UNIQUE INDEX uq_appeal_moderation_action ON appeal_case_details(moderation_action_id)'],
        ['notification_deliveries', 'idx_notification_deliveries_queue', 'CREATE INDEX idx_notification_deliveries_queue ON notification_deliveries(delivery_status, next_attempt_at)']
    ];

    for (const [tableName, indexName, statement] of indexes) {
        if (!(await indexExists(db, databaseName, tableName, indexName))) {
            await db.query(statement);
            console.log(`Added ${indexName}.`);
        } else {
            console.log(`Skipped ${indexName}. Index already exists.`);
        }
    }
};

const backfillLegacyInquiries = async (db) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        await connection.query(
            `INSERT INTO cases (
                case_type,
                internal_status,
                subject,
                suggested_priority,
                final_priority,
                created_by,
                legacy_inquiry_id,
                resolved_at,
                last_public_activity_at,
                created_at,
                updated_at
             )
             SELECT
                CASE
                    WHEN i.inquiry_type = 'Listing Report' THEN 'report'
                    WHEN i.inquiry_type = 'Technical Support' AND i.message REGEXP 'Conversation:[[:space:]]*#[0-9]+' THEN 'report'
                    WHEN i.inquiry_type = 'Technical Support' THEN 'technical_issue'
                    ELSE 'support'
                END,
                CASE i.status
                    WHEN 'In Progress' THEN 'in_progress'
                    WHEN 'Resolved' THEN 'resolved'
                    ELSE 'new'
                END,
                i.subject,
                'normal',
                CASE WHEN i.status = 'Resolved' THEN 'normal' ELSE NULL END,
                i.user_id,
                i.id,
                i.resolved_at,
                COALESCE((SELECT MAX(ir.created_at) FROM inquiry_replies ir WHERE ir.inquiry_id = i.id), i.updated_at, i.created_at),
                i.created_at,
                i.updated_at
             FROM inquiries i
             LEFT JOIN cases existing_case ON existing_case.legacy_inquiry_id = i.id
             WHERE existing_case.id IS NULL`
        );

        const [referenceOverflow] = await connection.query(
            'SELECT COUNT(*) AS total FROM cases WHERE case_reference IS NULL AND id > 999999'
        );
        if (Number(referenceOverflow[0].total || 0) > 0) {
            throw new Error('Case reference sequence exceeded the six-digit UC reference contract.');
        }

        await connection.query(
            `UPDATE cases
             SET case_reference = CONCAT('UC-', YEAR(created_at), '-', LPAD(id, 6, '0'))
             WHERE case_reference IS NULL`
        );

        await connection.query(
            `INSERT IGNORE INTO support_case_details (case_id, topic, preferred_response_method)
             SELECT c.id,
                    CASE WHEN c.case_type = 'technical_issue' THEN 'technical_issue' ELSE 'general' END,
                    CASE WHEN i.user_id IS NULL THEN 'email' ELSE 'in_app' END
             FROM cases c
             INNER JOIN inquiries i ON i.id = c.legacy_inquiry_id
             WHERE c.case_type IN ('support', 'technical_issue', 'feedback')`
        );

        await connection.query(
            `INSERT IGNORE INTO report_case_details (case_id, reason, incident_answers, immediate_danger)
             SELECT c.id,
                    CASE WHEN i.inquiry_type = 'Listing Report' THEN 'legacy_listing_report' ELSE 'legacy_conversation_report' END,
                    JSON_OBJECT('legacyInquiryType', i.inquiry_type),
                    0
             FROM cases c
             INNER JOIN inquiries i ON i.id = c.legacy_inquiry_id
             WHERE c.case_type = 'report'`
        );

        await connection.query(
            `INSERT IGNORE INTO case_participants (case_id, user_id, participant_role)
             SELECT c.id,
                    i.user_id,
                    CASE WHEN c.case_type = 'report' THEN 'reporter' ELSE 'requester' END
             FROM cases c
             INNER JOIN inquiries i ON i.id = c.legacy_inquiry_id
             WHERE i.user_id IS NOT NULL`
        );

        await connection.query(
            `INSERT IGNORE INTO case_subjects (case_id, subject_type, subject_id, label)
             SELECT c.id, 'listing', i.listing_id, COALESCE(l.title, CONCAT('Listing #', i.listing_id))
             FROM cases c
             INNER JOIN inquiries i ON i.id = c.legacy_inquiry_id
             LEFT JOIN listings l ON l.id = i.listing_id
             WHERE i.listing_id IS NOT NULL`
        );

        await connection.query(
            `INSERT IGNORE INTO case_messages (
                case_id,
                sender_id,
                author_type,
                message_kind,
                body,
                legacy_inquiry_id,
                created_at
             )
             SELECT c.id, i.user_id, 'requester', 'initial', i.message, i.id, i.created_at
             FROM cases c
             INNER JOIN inquiries i ON i.id = c.legacy_inquiry_id`
        );

        await connection.query(
            `INSERT IGNORE INTO case_messages (
                case_id,
                sender_id,
                author_type,
                message_kind,
                body,
                legacy_inquiry_reply_id,
                created_at
             )
             SELECT c.id,
                    ir.sender_id,
                    CASE WHEN ir.is_admin = 1 THEN 'staff' ELSE 'requester' END,
                    'reply',
                    ir.body,
                    ir.id,
                    ir.created_at
             FROM inquiry_replies ir
             INNER JOIN cases c ON c.legacy_inquiry_id = ir.inquiry_id`
        );

        await connection.query(
            `INSERT IGNORE INTO case_internal_notes (
                case_id,
                author_id,
                body,
                legacy_inquiry_id,
                created_at
             )
             SELECT c.id, i.resolved_by, i.admin_note, i.id, i.updated_at
             FROM cases c
             INNER JOIN inquiries i ON i.id = c.legacy_inquiry_id
             WHERE TRIM(i.admin_note) <> ''`
        );

        await connection.query(
            `INSERT INTO case_events (case_id, actor_id, event_type, target_type, target_id, after_data, reason, created_at)
             SELECT c.id,
                    NULL,
                    'legacy_backfilled',
                    'inquiry',
                    i.id,
                    JSON_OBJECT('legacyStatus', i.status, 'legacyType', i.inquiry_type),
                    'Imported from legacy inquiry tables.',
                    i.created_at
             FROM cases c
             INNER JOIN inquiries i ON i.id = c.legacy_inquiry_id
             WHERE NOT EXISTS (
                SELECT 1 FROM case_events ce
                WHERE ce.case_id = c.id AND ce.event_type = 'legacy_backfilled'
             )`
        );

        await connection.query(
            `INSERT INTO case_evidence_snapshots (
                case_id,
                subject_type,
                subject_id,
                evidence_type,
                snapshot,
                captured_by,
                created_at
             )
             SELECT c.id,
                    'listing',
                    l.id,
                    'legacy_backfill_current_listing_state',
                    JSON_OBJECT(
                        'title', l.title,
                        'description', l.description,
                        'askingPrice', l.asking_price,
                        'retailPrice', l.retail_price,
                        'condition', l.item_condition,
                        'status', l.status,
                        'ownerId', l.owner_id,
                        'capturedDuringBackfill', TRUE
                    ),
                    NULL,
                    NOW()
             FROM cases c
             INNER JOIN inquiries i ON i.id = c.legacy_inquiry_id
             INNER JOIN listings l ON l.id = i.listing_id
             WHERE c.case_type = 'report'
               AND NOT EXISTS (
                    SELECT 1 FROM case_evidence_snapshots evidence
                    WHERE evidence.case_id = c.id
                      AND evidence.evidence_type = 'legacy_backfill_current_listing_state'
               )`
        );

        const [legacyConversationReports] = await connection.query(
            `SELECT c.id AS case_id, i.id AS inquiry_id, i.user_id, i.message
             FROM cases c
             INNER JOIN inquiries i ON i.id = c.legacy_inquiry_id
             WHERE c.case_type = 'report'
               AND i.message REGEXP 'Conversation:[[:space:]]*#[0-9]+'`
        );

        for (const report of legacyConversationReports) {
            const extractedId = /Conversation:\s*#(\d+)/i.exec(report.message)?.[1];
            const threadId = Number.parseInt(extractedId, 10);
            let verifiedThread = null;

            if (Number.isInteger(threadId) && report.user_id) {
                const [threadRows] = await connection.query(
                    `SELECT id, listing_id, buyer_id, seller_id
                     FROM message_threads
                     WHERE id = ? AND (buyer_id = ? OR seller_id = ?)
                     LIMIT 1`,
                    [threadId, report.user_id, report.user_id]
                );
                verifiedThread = threadRows[0] || null;
            }

            if (verifiedThread) {
                await connection.query(
                    `INSERT IGNORE INTO case_subjects (case_id, subject_type, subject_id, label)
                     VALUES (?, 'conversation', ?, ?)`,
                    [report.case_id, verifiedThread.id, `Conversation #${verifiedThread.id}`]
                );
            }

            const [evidenceRows] = await connection.query(
                `SELECT id FROM case_evidence_snapshots
                 WHERE case_id = ? AND evidence_type = 'legacy_transcript'
                 LIMIT 1`,
                [report.case_id]
            );
            if (evidenceRows.length === 0) {
                await connection.query(
                    `INSERT INTO case_evidence_snapshots (
                        case_id,
                        subject_type,
                        subject_id,
                        evidence_type,
                        snapshot,
                        captured_by,
                        created_at
                     ) VALUES (?, ?, ?, 'legacy_transcript', ?, ?, NOW())`,
                    [
                        report.case_id,
                        verifiedThread ? 'conversation' : 'other',
                        verifiedThread?.id || null,
                        JSON.stringify({
                            legacyText: report.message,
                            extractedConversationId: Number.isInteger(threadId) ? threadId : null,
                            participantRelationshipVerified: Boolean(verifiedThread)
                        }),
                        report.user_id || null
                    ]
                );
            }
        }

        await connection.query(
            `UPDATE notifications n
             INNER JOIN cases c ON c.legacy_inquiry_id = n.target_id
             SET n.target_type = 'case', n.target_id = c.id
             WHERE n.target_type = 'inquiry'`
        );

        await connection.commit();
        console.log(`Reconciled ${legacyConversationReports.length} legacy conversation report(s).`);
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

export const runTrustSupportMigration = async ({ db, databaseName }) => {
    await createTrustSupportTables(db, databaseName);
    await backfillLegacyInquiries(db);
    console.log('Trust & Support case migration complete.');
};
