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
