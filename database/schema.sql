CREATE DATABASE IF NOT EXISTS unicycle_marketplace;
USE unicycle_marketplace;

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    first_name VARCHAR(50) NOT NULL,
    middle_name VARCHAR(50) NULL,
    last_name VARCHAR(50) NOT NULL,
    username VARCHAR(20) NOT NULL UNIQUE,
    email VARCHAR(120) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('student', 'admin') NOT NULL DEFAULT 'student',
    staff_role ENUM('support_agent', 'moderator', 'senior_moderator', 'administrator') NULL,
    account_status ENUM('Active', 'Blocked', 'Deactivated') NOT NULL DEFAULT 'Active',
    date_of_birth DATE NOT NULL,
    phone_number VARCHAR(20) NOT NULL,
    street VARCHAR(100) NOT NULL,
    city VARCHAR(50) NOT NULL,
    state VARCHAR(50) NOT NULL,
    zip_code VARCHAR(10) NOT NULL,
    avatar VARCHAR(255) NOT NULL DEFAULT '/img/default-avatar.png',
    bio VARCHAR(500) NOT NULL DEFAULT '',
    last_login DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(300) NOT NULL DEFAULT '',
    icon VARCHAR(100) NOT NULL DEFAULT 'bi bi-tag',
    status ENUM('Active', 'Proposed', 'Hidden') NOT NULL DEFAULT 'Active',
    created_by INT NOT NULL,
    approved_by INT NULL,
    approved_at DATETIME NULL,
    pending_name VARCHAR(50) NULL UNIQUE,
    pending_description VARCHAR(300) NULL,
    pending_icon VARCHAR(100) NULL,
    pending_status ENUM('None', 'Pending Review', 'Rejected') NOT NULL DEFAULT 'None',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_categories_created_by FOREIGN KEY (created_by) REFERENCES users(id),
    CONSTRAINT fk_categories_approved_by FOREIGN KEY (approved_by) REFERENCES users(id)
);

CREATE TABLE listings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    category_id INT NOT NULL,
    owner_id INT NOT NULL,
    retail_price DECIMAL(10, 2) NOT NULL,
    asking_price DECIMAL(10, 2) NOT NULL,
    sale_price DECIMAL(10, 2) NULL,
    item_condition ENUM('New', 'Like New', 'Good', 'Fair', 'Poor') NOT NULL DEFAULT 'Good',
    status ENUM('Draft', 'Pending', 'Active', 'Sold', 'Private', 'Rejected') NOT NULL DEFAULT 'Draft',
    sold_at DATETIME NULL,
    sold_to_user_id INT NULL,
    payment_status ENUM('Paid', 'Pending') NULL,
    payment_method ENUM('Cash', 'E-Transfer', 'Venmo', 'Cash App', 'Trade / Swap', 'Other') NULL,
    payment_method_other VARCHAR(60) NULL,
    views INT NOT NULL DEFAULT 0,
    meetup_location VARCHAR(200) NOT NULL DEFAULT 'Campus Center',
    moderated_by INT NULL,
    moderated_at DATETIME NULL,
    rejection_reason VARCHAR(500) NULL,
    pending_title VARCHAR(100) NULL,
    pending_description TEXT NULL,
    pending_category_id INT NULL,
    pending_retail_price DECIMAL(10, 2) NULL,
    pending_asking_price DECIMAL(10, 2) NULL,
    pending_condition ENUM('New', 'Like New', 'Good', 'Fair', 'Poor') NULL,
    pending_meetup_location VARCHAR(200) NULL,
    pending_status ENUM('None', 'Pending Review', 'Rejected') NOT NULL DEFAULT 'None',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_listings_category FOREIGN KEY (category_id) REFERENCES categories(id),
    CONSTRAINT fk_listings_owner FOREIGN KEY (owner_id) REFERENCES users(id),
    CONSTRAINT fk_listings_sold_to_user FOREIGN KEY (sold_to_user_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_listings_moderated_by FOREIGN KEY (moderated_by) REFERENCES users(id),
    CONSTRAINT fk_listings_pending_category FOREIGN KEY (pending_category_id) REFERENCES categories(id),
    CONSTRAINT chk_listings_retail_price CHECK (retail_price >= 0),
    CONSTRAINT chk_listings_asking_price CHECK (asking_price >= 0),
    CONSTRAINT chk_listings_sale_price CHECK (sale_price IS NULL OR sale_price >= 0)
);

CREATE TABLE listing_status_events (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    listing_id INT NOT NULL,
    from_status ENUM('Draft', 'Pending', 'Active', 'Sold', 'Private', 'Rejected') NOT NULL,
    to_status ENUM('Draft', 'Pending', 'Active', 'Sold', 'Private', 'Rejected') NOT NULL,
    changed_by INT NULL,
    sale_price DECIMAL(10, 2) NULL,
    buyer_id INT NULL,
    payment_status ENUM('Paid', 'Pending') NULL,
    payment_method ENUM('Cash', 'E-Transfer', 'Venmo', 'Cash App', 'Trade / Swap', 'Other') NULL,
    payment_method_other VARCHAR(60) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_listing_status_events_listing FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE,
    CONSTRAINT fk_listing_status_events_user FOREIGN KEY (changed_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_listing_status_events_buyer FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT chk_listing_status_event_sale_price CHECK (sale_price IS NULL OR sale_price >= 0)
);

CREATE INDEX idx_listing_status_events_listing_created
    ON listing_status_events(listing_id, created_at);
CREATE INDEX idx_listing_status_events_status_created
    ON listing_status_events(to_status, created_at);
CREATE INDEX idx_listings_sold_to_user
    ON listings(sold_to_user_id);

CREATE TABLE listing_activity_events (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    listing_id INT NOT NULL,
    event_type ENUM('View', 'Save', 'Inquiry') NOT NULL,
    actor_id INT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_listing_activity_events_listing FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE,
    CONSTRAINT fk_listing_activity_events_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_listing_activity_events_listing_created
    ON listing_activity_events(listing_id, created_at);
CREATE INDEX idx_listing_activity_events_type_created
    ON listing_activity_events(event_type, created_at);

CREATE TABLE listing_images (
    id INT AUTO_INCREMENT PRIMARY KEY,
    listing_id INT NOT NULL,
    path VARCHAR(255) NOT NULL,
    filename VARCHAR(255) NULL,
    is_approved BOOLEAN NOT NULL DEFAULT FALSE,
    is_pending BOOLEAN NOT NULL DEFAULT FALSE,
    uploaded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_listing_images_listing FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE
);

CREATE TABLE listing_favorites (
    listing_id INT NOT NULL,
    user_id INT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (listing_id, user_id),
    CONSTRAINT fk_listing_favorites_listing FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE,
    CONSTRAINT fk_listing_favorites_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE inquiries (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(120) NOT NULL,
    subject VARCHAR(120) NOT NULL,
    message TEXT NOT NULL,
    inquiry_type ENUM('General Info', 'Technical Support', 'Listing Report') NOT NULL DEFAULT 'General Info',
    status ENUM('Unresolved', 'In Progress', 'Resolved') NOT NULL DEFAULT 'Unresolved',
    user_id INT NULL,
    listing_id INT NULL,
    admin_note VARCHAR(1000) NOT NULL DEFAULT '',
    resolved_by INT NULL,
    resolved_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_inquiries_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_inquiries_resolved_by FOREIGN KEY (resolved_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_inquiries_listing FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE SET NULL
);

CREATE TABLE inquiry_replies (
    id INT AUTO_INCREMENT PRIMARY KEY,
    inquiry_id INT NOT NULL,
    sender_id INT NOT NULL,
    is_admin TINYINT(1) NOT NULL DEFAULT 0,
    body VARCHAR(2000) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_inquiry_replies_inquiry FOREIGN KEY (inquiry_id) REFERENCES inquiries(id) ON DELETE CASCADE,
    CONSTRAINT fk_inquiry_replies_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE cases (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    case_reference CHAR(14) NULL UNIQUE,
    case_type ENUM('support', 'technical_issue', 'feedback', 'report', 'appeal') NOT NULL,
    internal_status ENUM(
        'new',
        'triaged',
        'assigned',
        'in_progress',
        'investigating',
        'waiting_on_requester',
        'waiting_on_reported_student',
        'escalated',
        'action_taken',
        'resolved',
        'closed',
        'reopened',
        'withdrawn'
    ) NOT NULL DEFAULT 'new',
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
);

CREATE TABLE support_case_details (
    case_id BIGINT PRIMARY KEY,
    topic VARCHAR(80) NOT NULL DEFAULT 'general',
    preferred_response_method ENUM('in_app', 'email') NOT NULL DEFAULT 'in_app',
    contact_email VARCHAR(120) NULL,
    diagnostics JSON NULL,
    CONSTRAINT fk_support_case_details_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
);

CREATE TABLE report_case_details (
    case_id BIGINT PRIMARY KEY,
    reason VARCHAR(80) NOT NULL,
    incident_answers JSON NULL,
    immediate_danger TINYINT(1) NOT NULL DEFAULT 0,
    withdrawn_at DATETIME NULL,
    withdrawn_by INT NULL,
    CONSTRAINT fk_report_case_details_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
    CONSTRAINT fk_report_case_details_withdrawn_by FOREIGN KEY (withdrawn_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE case_participants (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    case_id BIGINT NOT NULL,
    user_id INT NOT NULL,
    participant_role ENUM(
        'requester',
        'reporter',
        'reported_student',
        'subject_owner',
        'support_agent',
        'moderator',
        'appeal_reviewer'
    ) NOT NULL,
    can_view_public_messages TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_case_participants_role UNIQUE (case_id, user_id, participant_role),
    CONSTRAINT fk_case_participants_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
    CONSTRAINT fk_case_participants_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE case_subjects (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    case_id BIGINT NOT NULL,
    subject_type ENUM('listing', 'account', 'conversation', 'message', 'moderation_action', 'other') NOT NULL,
    subject_id BIGINT NULL,
    label VARCHAR(160) NOT NULL DEFAULT '',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_case_subjects_target UNIQUE (case_id, subject_type, subject_id),
    CONSTRAINT fk_case_subjects_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
);

CREATE TABLE case_messages (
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
);

CREATE TABLE case_internal_notes (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    case_id BIGINT NOT NULL,
    author_id INT NULL,
    body TEXT NOT NULL,
    legacy_inquiry_id INT NULL UNIQUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_case_internal_notes_case FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
    CONSTRAINT fk_case_internal_notes_author FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_case_internal_notes_legacy_inquiry FOREIGN KEY (legacy_inquiry_id) REFERENCES inquiries(id) ON DELETE SET NULL
);

CREATE TABLE case_attachments (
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
);

CREATE TABLE case_evidence_snapshots (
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
);

CREATE TABLE case_events (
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
);

CREATE TABLE case_links (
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
);

CREATE TABLE user_blocks (
    blocker_id INT NOT NULL,
    blocked_id INT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (blocker_id, blocked_id),
    CONSTRAINT fk_user_blocks_blocker FOREIGN KEY (blocker_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_user_blocks_blocked FOREIGN KEY (blocked_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT chk_user_blocks_not_self CHECK (blocker_id <> blocked_id)
);

CREATE TABLE moderation_actions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    case_id BIGINT NOT NULL,
    action_type ENUM(
        'education',
        'warning',
        'listing_hide',
        'listing_remove',
        'listing_restore',
        'temporary_account_restriction',
        'temporary_messaging_restriction',
        'permanent_suspension',
        'reversal'
    ) NOT NULL,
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
);

CREATE TABLE appeal_case_details (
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
);

CREATE INDEX idx_cases_type_status_created ON cases(case_type, internal_status, created_at);
CREATE INDEX idx_cases_creator_updated ON cases(created_by, updated_at);
CREATE INDEX idx_cases_assignee_status ON cases(assigned_to, internal_status);
CREATE INDEX idx_case_participants_user_case ON case_participants(user_id, case_id);
CREATE INDEX idx_case_subjects_target ON case_subjects(subject_type, subject_id);
CREATE INDEX idx_case_messages_case_created ON case_messages(case_id, created_at);
CREATE INDEX idx_case_notes_case_created ON case_internal_notes(case_id, created_at);
CREATE INDEX idx_case_evidence_case_created ON case_evidence_snapshots(case_id, created_at);
CREATE INDEX idx_case_events_case_created ON case_events(case_id, created_at);
CREATE INDEX idx_moderation_actions_target ON moderation_actions(target_type, target_id, action_status);
CREATE INDEX idx_moderation_actions_case ON moderation_actions(case_id, created_at);

CREATE TABLE message_threads (
    id INT AUTO_INCREMENT PRIMARY KEY,
    listing_id INT NOT NULL,
    buyer_id INT NOT NULL,
    seller_id INT NOT NULL,
    status ENUM('Open', 'Archived') NOT NULL DEFAULT 'Open',
    last_message_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_message_threads_listing_buyer_seller UNIQUE (listing_id, buyer_id, seller_id),
    CONSTRAINT fk_message_threads_listing FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE,
    CONSTRAINT fk_message_threads_buyer FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_message_threads_seller FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT chk_message_threads_not_self CHECK (buyer_id <> seller_id)
);

CREATE TABLE messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    thread_id INT NOT NULL,
    sender_id INT NOT NULL,
    recipient_id INT NOT NULL,
    body TEXT NOT NULL,
    read_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_messages_thread FOREIGN KEY (thread_id) REFERENCES message_threads(id) ON DELETE CASCADE,
    CONSTRAINT fk_messages_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_messages_recipient FOREIGN KEY (recipient_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE message_thread_hides (
    thread_id INT NOT NULL,
    user_id INT NOT NULL,
    hidden_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (thread_id, user_id),
    CONSTRAINT fk_message_thread_hides_thread FOREIGN KEY (thread_id) REFERENCES message_threads(id) ON DELETE CASCADE,
    CONSTRAINT fk_message_thread_hides_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE message_thread_pins (
    thread_id INT NOT NULL,
    user_id INT NOT NULL,
    pinned_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (thread_id, user_id),
    CONSTRAINT fk_message_thread_pins_thread FOREIGN KEY (thread_id) REFERENCES message_threads(id) ON DELETE CASCADE,
    CONSTRAINT fk_message_thread_pins_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    type VARCHAR(50) NOT NULL,
    actor_id INT NULL,
    target_type VARCHAR(50) NOT NULL,
    target_id INT NOT NULL,
    message VARCHAR(255) NOT NULL,
    read_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_notifications_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE notification_deliveries (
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
);

CREATE TABLE sessions (
    sid VARCHAR(128) PRIMARY KEY,
    expires_at DATETIME NOT NULL,
    data TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_account_status ON users(account_status);
CREATE INDEX idx_categories_status ON categories(status);
CREATE INDEX idx_listings_status_created_at ON listings(status, created_at);
CREATE INDEX idx_listings_owner_status ON listings(owner_id, status);
CREATE INDEX idx_listings_category_status ON listings(category_id, status);
CREATE INDEX idx_inquiries_status_created_at ON inquiries(status, created_at);
CREATE INDEX idx_message_threads_buyer_last ON message_threads(buyer_id, last_message_at);
CREATE INDEX idx_message_threads_seller_last ON message_threads(seller_id, last_message_at);
CREATE INDEX idx_messages_thread_created_at ON messages(thread_id, created_at);
CREATE INDEX idx_messages_recipient_read ON messages(recipient_id, read_at);
CREATE INDEX idx_notifications_user_read_created ON notifications(user_id, read_at, created_at);
CREATE INDEX idx_notifications_target ON notifications(target_type, target_id);
CREATE INDEX idx_notification_deliveries_queue ON notification_deliveries(delivery_status, next_attempt_at);
CREATE INDEX idx_sessions_expires_at ON sessions(expires_at);

CREATE TABLE password_reset_tokens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    token_hash CHAR(64) NOT NULL,
    expires_at DATETIME NOT NULL,
    used_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_prt_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT uq_prt_token_hash UNIQUE (token_hash)
);

CREATE INDEX idx_prt_user ON password_reset_tokens(user_id);
CREATE INDEX idx_prt_expires ON password_reset_tokens(expires_at);
