import '../src/infrastructure/config/env.js';
import { db } from '../src/infrastructure/database/mysql/mysqlConnection.js';
import { runTrustSupportMigration } from './migrations/008_trust_support_cases.js';
import { runCategoryLifecycleMigration } from './migrations/009_simplify_category_lifecycle.js';

const databaseName = process.env.MYSQL_DATABASE || 'unicycle_marketplace';

const columnExists = async (tableName, columnName) => {
    const [rows] = await db.query(
        `SELECT COUNT(*) AS total
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = ?
           AND TABLE_NAME = ?
           AND COLUMN_NAME = ?`,
        [databaseName, tableName, columnName]
    );

    return Number(rows[0].total || 0) > 0;
};

const indexExists = async (tableName, indexName) => {
    const [rows] = await db.query(
        `SELECT COUNT(*) AS total
         FROM INFORMATION_SCHEMA.STATISTICS
         WHERE TABLE_SCHEMA = ?
           AND TABLE_NAME = ?
           AND INDEX_NAME = ?`,
        [databaseName, tableName, indexName]
    );

    return Number(rows[0].total || 0) > 0;
};

const tableExists = async (tableName) => {
    const [rows] = await db.query(
        `SELECT COUNT(*) AS total
         FROM INFORMATION_SCHEMA.TABLES
         WHERE TABLE_SCHEMA = ?
           AND TABLE_NAME = ?`,
        [databaseName, tableName]
    );

    return Number(rows[0].total || 0) > 0;
};

const constraintExists = async (tableName, constraintName) => {
    const [rows] = await db.query(
        `SELECT COUNT(*) AS total
         FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
         WHERE CONSTRAINT_SCHEMA = ?
           AND TABLE_NAME = ?
           AND CONSTRAINT_NAME = ?`,
        [databaseName, tableName, constraintName]
    );

    return Number(rows[0].total || 0) > 0;
};

try {
    const hasSessionsTable = await tableExists('sessions');

    if (!hasSessionsTable) {
        await db.query(
            `CREATE TABLE sessions (
                sid VARCHAR(128) PRIMARY KEY,
                expires_at DATETIME NOT NULL,
                data TEXT NOT NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )`
        );
        console.log('Added sessions table.');
    } else {
        console.log('Skipped sessions table. Table already exists.');
    }

    const hasSessionExpiryIndex = await indexExists('sessions', 'idx_sessions_expires_at');

    if (!hasSessionExpiryIndex) {
        await db.query('CREATE INDEX idx_sessions_expires_at ON sessions(expires_at)');
        console.log('Added idx_sessions_expires_at.');
    } else {
        console.log('Skipped idx_sessions_expires_at. Index already exists.');
    }

    const hasAccountStatus = await columnExists('users', 'account_status');

    if (!hasAccountStatus) {
        await db.query(
            `ALTER TABLE users
             ADD COLUMN account_status ENUM('Active', 'Blocked', 'Deactivated') NOT NULL DEFAULT 'Active' AFTER role`
        );
        console.log('Added users.account_status.');
    } else {
        console.log('Skipped users.account_status. Column already exists.');
    }

    const hasAccountStatusIndex = await indexExists('users', 'idx_users_account_status');

    if (!hasAccountStatusIndex) {
        await db.query('CREATE INDEX idx_users_account_status ON users(account_status)');
        console.log('Added idx_users_account_status.');
    } else {
        console.log('Skipped idx_users_account_status. Index already exists.');
    }

    const hasInquiriesTable = await tableExists('inquiries');

    if (!hasInquiriesTable) {
        await db.query(
            `CREATE TABLE inquiries (
                id INT AUTO_INCREMENT PRIMARY KEY,
                email VARCHAR(120) NOT NULL,
                subject VARCHAR(120) NOT NULL,
                message TEXT NOT NULL,
                inquiry_type ENUM('General Info', 'Technical Support') NOT NULL DEFAULT 'General Info',
                status ENUM('Unresolved', 'In Progress', 'Resolved') NOT NULL DEFAULT 'Unresolved',
                user_id INT NULL,
                admin_note VARCHAR(1000) NOT NULL DEFAULT '',
                resolved_by INT NULL,
                resolved_at DATETIME NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                CONSTRAINT fk_inquiries_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
                CONSTRAINT fk_inquiries_resolved_by FOREIGN KEY (resolved_by) REFERENCES users(id) ON DELETE SET NULL
            )`
        );
        console.log('Added inquiries table.');
    } else {
        console.log('Skipped inquiries table. Table already exists.');
    }

    // Migration 005 — listing-linked reports + two-way support replies.
    const [inquiryTypeRows] = await db.query(
        `SELECT COLUMN_TYPE
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = ?
           AND TABLE_NAME = 'inquiries'
           AND COLUMN_NAME = 'inquiry_type'`,
        [databaseName]
    );
    const inquiryTypeDef = inquiryTypeRows[0] ? inquiryTypeRows[0].COLUMN_TYPE : '';

    if (inquiryTypeDef && !inquiryTypeDef.includes('Listing Report')) {
        await db.query(
            `ALTER TABLE inquiries
             MODIFY COLUMN inquiry_type ENUM('General Info', 'Technical Support', 'Listing Report') NOT NULL DEFAULT 'General Info'`
        );
        console.log("Updated inquiries.inquiry_type ENUM (added 'Listing Report').");
    } else {
        console.log('Skipped inquiries.inquiry_type ENUM. Already up to date.');
    }

    const hasInquiryListingId = await columnExists('inquiries', 'listing_id');

    if (!hasInquiryListingId) {
        await db.query(
            `ALTER TABLE inquiries
             ADD COLUMN listing_id INT NULL,
             ADD CONSTRAINT fk_inquiries_listing FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE SET NULL`
        );
        console.log('Added inquiries.listing_id.');
    } else {
        console.log('Skipped inquiries.listing_id. Column already exists.');
    }

    const hasInquiryRepliesTable = await tableExists('inquiry_replies');

    if (!hasInquiryRepliesTable) {
        await db.query(
            `CREATE TABLE inquiry_replies (
                id INT AUTO_INCREMENT PRIMARY KEY,
                inquiry_id INT NOT NULL,
                sender_id INT NOT NULL,
                is_admin TINYINT(1) NOT NULL DEFAULT 0,
                body VARCHAR(2000) NOT NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT fk_inquiry_replies_inquiry FOREIGN KEY (inquiry_id) REFERENCES inquiries(id) ON DELETE CASCADE,
                CONSTRAINT fk_inquiry_replies_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
            )`
        );
        console.log('Added inquiry_replies table.');
    } else {
        console.log('Skipped inquiry_replies table. Table already exists.');
    }

    if (await tableExists('inquiry_replies') && !(await indexExists('inquiry_replies', 'idx_inquiry_replies_inquiry'))) {
        await db.query('CREATE INDEX idx_inquiry_replies_inquiry ON inquiry_replies(inquiry_id, created_at)');
        console.log('Added idx_inquiry_replies_inquiry.');
    } else {
        console.log('Skipped idx_inquiry_replies_inquiry. Index already exists or table is missing.');
    }

    const hasMessageThreadsTable = await tableExists('message_threads');

    if (!hasMessageThreadsTable) {
        await db.query(
            `CREATE TABLE message_threads (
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
            )`
        );
        console.log('Added message_threads table.');
    } else {
        console.log('Skipped message_threads table. Table already exists.');
    }

    const hasMessagesTable = await tableExists('messages');

    if (!hasMessagesTable) {
        await db.query(
            `CREATE TABLE messages (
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
            )`
        );
        console.log('Added messages table.');
    } else {
        console.log('Skipped messages table. Table already exists.');
    }

    const hasMessageThreadHidesTable = await tableExists('message_thread_hides');

    if (!hasMessageThreadHidesTable) {
        await db.query(
            `CREATE TABLE message_thread_hides (
                thread_id INT NOT NULL,
                user_id INT NOT NULL,
                hidden_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (thread_id, user_id),
                CONSTRAINT fk_message_thread_hides_thread FOREIGN KEY (thread_id) REFERENCES message_threads(id) ON DELETE CASCADE,
                CONSTRAINT fk_message_thread_hides_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )`
        );
        console.log('Added message_thread_hides table.');
    } else {
        console.log('Skipped message_thread_hides table. Table already exists.');
    }

    const hasMessageThreadPinsTable = await tableExists('message_thread_pins');

    if (!hasMessageThreadPinsTable) {
        await db.query(
            `CREATE TABLE message_thread_pins (
                thread_id INT NOT NULL,
                user_id INT NOT NULL,
                pinned_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (thread_id, user_id),
                CONSTRAINT fk_message_thread_pins_thread FOREIGN KEY (thread_id) REFERENCES message_threads(id) ON DELETE CASCADE,
                CONSTRAINT fk_message_thread_pins_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )`
        );
        console.log('Added message_thread_pins table.');
    } else {
        console.log('Skipped message_thread_pins table. Table already exists.');
    }

    const hasNotificationsTable = await tableExists('notifications');

    if (!hasNotificationsTable) {
        await db.query(
            `CREATE TABLE notifications (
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
            )`
        );
        console.log('Added notifications table.');
    } else {
        console.log('Skipped notifications table. Table already exists.');
    }

    const supportIndexes = [
        ['inquiries', 'idx_inquiries_status_created_at', 'CREATE INDEX idx_inquiries_status_created_at ON inquiries(status, created_at)'],
        ['message_threads', 'idx_message_threads_buyer_last', 'CREATE INDEX idx_message_threads_buyer_last ON message_threads(buyer_id, last_message_at)'],
        ['message_threads', 'idx_message_threads_seller_last', 'CREATE INDEX idx_message_threads_seller_last ON message_threads(seller_id, last_message_at)'],
        ['messages', 'idx_messages_thread_created_at', 'CREATE INDEX idx_messages_thread_created_at ON messages(thread_id, created_at)'],
        ['messages', 'idx_messages_recipient_read', 'CREATE INDEX idx_messages_recipient_read ON messages(recipient_id, read_at)'],
        ['notifications', 'idx_notifications_user_read_created', 'CREATE INDEX idx_notifications_user_read_created ON notifications(user_id, read_at, created_at)'],
        ['notifications', 'idx_notifications_target', 'CREATE INDEX idx_notifications_target ON notifications(target_type, target_id)']
    ];

    for (const [tableName, indexName, statement] of supportIndexes) {
        if (await tableExists(tableName) && !(await indexExists(tableName, indexName))) {
            await db.query(statement);
            console.log(`Added ${indexName}.`);
        } else {
            console.log(`Skipped ${indexName}. Index already exists or table is missing.`);
        }
    }

    const hasPasswordResetTokensTable = await tableExists('password_reset_tokens');

    if (!hasPasswordResetTokensTable) {
        await db.query(
            `CREATE TABLE password_reset_tokens (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                token_hash CHAR(64) NOT NULL,
                expires_at DATETIME NOT NULL,
                used_at DATETIME NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT fk_prt_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                CONSTRAINT uq_prt_token_hash UNIQUE (token_hash)
            )`
        );
        console.log('Added password_reset_tokens table.');
    } else {
        console.log('Skipped password_reset_tokens table. Table already exists.');
    }

    const resetTokenIndexes = [
        ['password_reset_tokens', 'idx_prt_user', 'CREATE INDEX idx_prt_user ON password_reset_tokens(user_id)'],
        ['password_reset_tokens', 'idx_prt_expires', 'CREATE INDEX idx_prt_expires ON password_reset_tokens(expires_at)']
    ];

    for (const [tableName, indexName, statement] of resetTokenIndexes) {
        if (await tableExists(tableName) && !(await indexExists(tableName, indexName))) {
            await db.query(statement);
            console.log(`Added ${indexName}.`);
        } else {
            console.log(`Skipped ${indexName}. Index already exists or table is missing.`);
        }
    }

    // Migration 006 — accurate sale prices + trustworthy seller activity.
    if (!(await columnExists('listings', 'sale_price'))) {
        await db.query(
            `ALTER TABLE listings
             ADD COLUMN sale_price DECIMAL(10, 2) NULL AFTER asking_price`
        );
        console.log('Added listings.sale_price.');
    } else {
        console.log('Skipped listings.sale_price. Column already exists.');
    }

    if (!(await columnExists('listings', 'sold_at'))) {
        await db.query(
            `ALTER TABLE listings
             ADD COLUMN sold_at DATETIME NULL AFTER status`
        );
        console.log('Added listings.sold_at.');
    } else {
        console.log('Skipped listings.sold_at. Column already exists.');
    }

    if (!(await constraintExists('listings', 'chk_listings_sale_price'))) {
        await db.query(
            `ALTER TABLE listings
             ADD CONSTRAINT chk_listings_sale_price
             CHECK (sale_price IS NULL OR sale_price >= 0)`
        );
        console.log('Added chk_listings_sale_price.');
    } else {
        console.log('Skipped chk_listings_sale_price. Constraint already exists.');
    }

    if (!(await tableExists('listing_status_events'))) {
        await db.query(
            `CREATE TABLE listing_status_events (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                listing_id INT NOT NULL,
                from_status ENUM('Draft', 'Pending', 'Active', 'Sold', 'Private', 'Rejected') NOT NULL,
                to_status ENUM('Draft', 'Pending', 'Active', 'Sold', 'Private', 'Rejected') NOT NULL,
                changed_by INT NULL,
                sale_price DECIMAL(10, 2) NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT fk_listing_status_events_listing FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE,
                CONSTRAINT fk_listing_status_events_user FOREIGN KEY (changed_by) REFERENCES users(id) ON DELETE SET NULL,
                CONSTRAINT chk_listing_status_event_sale_price CHECK (sale_price IS NULL OR sale_price >= 0)
            )`
        );
        console.log('Added listing_status_events table.');
    } else {
        console.log('Skipped listing_status_events table. Table already exists.');
    }

    if (!(await tableExists('listing_activity_events'))) {
        await db.query(
            `CREATE TABLE listing_activity_events (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                listing_id INT NOT NULL,
                event_type ENUM('View', 'Save', 'Inquiry') NOT NULL,
                actor_id INT NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT fk_listing_activity_events_listing FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE,
                CONSTRAINT fk_listing_activity_events_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
            )`
        );
        console.log('Added listing_activity_events table.');
    } else {
        console.log('Skipped listing_activity_events table. Table already exists.');
    }

    const sellerAnalyticsIndexes = [
        ['listing_status_events', 'idx_listing_status_events_listing_created', 'CREATE INDEX idx_listing_status_events_listing_created ON listing_status_events(listing_id, created_at)'],
        ['listing_status_events', 'idx_listing_status_events_status_created', 'CREATE INDEX idx_listing_status_events_status_created ON listing_status_events(to_status, created_at)'],
        ['listing_activity_events', 'idx_listing_activity_events_listing_created', 'CREATE INDEX idx_listing_activity_events_listing_created ON listing_activity_events(listing_id, created_at)'],
        ['listing_activity_events', 'idx_listing_activity_events_type_created', 'CREATE INDEX idx_listing_activity_events_type_created ON listing_activity_events(event_type, created_at)']
    ];

    for (const [tableName, indexName, statement] of sellerAnalyticsIndexes) {
        if (await tableExists(tableName) && !(await indexExists(tableName, indexName))) {
            await db.query(statement);
            console.log(`Added ${indexName}.`);
        } else {
            console.log(`Skipped ${indexName}. Index already exists or table is missing.`);
        }
    }

    // Migration 007 — explicit buyer and payment details for completed sales.
    const saleDetailColumns = [
        ['sold_to_user_id', 'ADD COLUMN sold_to_user_id INT NULL AFTER sold_at'],
        ['payment_status', "ADD COLUMN payment_status ENUM('Paid', 'Pending') NULL AFTER sold_to_user_id"],
        ['payment_method', "ADD COLUMN payment_method ENUM('Cash', 'E-Transfer', 'Venmo', 'Cash App', 'Trade / Swap', 'Other') NULL AFTER payment_status"],
        ['payment_method_other', 'ADD COLUMN payment_method_other VARCHAR(60) NULL AFTER payment_method']
    ];

    for (const [columnName, definition] of saleDetailColumns) {
        if (!(await columnExists('listings', columnName))) {
            await db.query(`ALTER TABLE listings ${definition}`);
            console.log(`Added listings.${columnName}.`);
        } else {
            console.log(`Skipped listings.${columnName}. Column already exists.`);
        }
    }

    if (!(await constraintExists('listings', 'fk_listings_sold_to_user'))) {
        await db.query(
            `ALTER TABLE listings
             ADD CONSTRAINT fk_listings_sold_to_user
             FOREIGN KEY (sold_to_user_id) REFERENCES users(id) ON DELETE SET NULL`
        );
        console.log('Added fk_listings_sold_to_user.');
    } else {
        console.log('Skipped fk_listings_sold_to_user. Constraint already exists.');
    }

    if (!(await indexExists('listings', 'idx_listings_sold_to_user'))) {
        await db.query('CREATE INDEX idx_listings_sold_to_user ON listings(sold_to_user_id)');
        console.log('Added idx_listings_sold_to_user.');
    } else {
        console.log('Skipped idx_listings_sold_to_user. Index already exists.');
    }

    const statusEventSaleDetailColumns = [
        ['buyer_id', 'ADD COLUMN buyer_id INT NULL AFTER sale_price'],
        ['payment_status', "ADD COLUMN payment_status ENUM('Paid', 'Pending') NULL AFTER buyer_id"],
        ['payment_method', "ADD COLUMN payment_method ENUM('Cash', 'E-Transfer', 'Venmo', 'Cash App', 'Trade / Swap', 'Other') NULL AFTER payment_status"],
        ['payment_method_other', 'ADD COLUMN payment_method_other VARCHAR(60) NULL AFTER payment_method']
    ];

    for (const [columnName, definition] of statusEventSaleDetailColumns) {
        if (!(await columnExists('listing_status_events', columnName))) {
            await db.query(`ALTER TABLE listing_status_events ${definition}`);
            console.log(`Added listing_status_events.${columnName}.`);
        } else {
            console.log(`Skipped listing_status_events.${columnName}. Column already exists.`);
        }
    }

    if (!(await constraintExists('listing_status_events', 'fk_listing_status_events_buyer'))) {
        await db.query(
            `ALTER TABLE listing_status_events
             ADD CONSTRAINT fk_listing_status_events_buyer
             FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE SET NULL`
        );
        console.log('Added fk_listing_status_events_buyer.');
    } else {
        console.log('Skipped fk_listing_status_events_buyer. Constraint already exists.');
    }

    // Migration 008 — unified Trust & Support cases, evidence, moderation, and legacy backfill.
    await runTrustSupportMigration({ db, databaseName });

    // Migration 009 — direct Administrator-managed category lifecycle.
    await runCategoryLifecycleMigration({ db, databaseName });

    // Enforce unique category names at the data layer (backs the app-level
    // duplicate check + closes the create race window). Relies on the column's
    // case-insensitive collation, matching the LOWER(name) app check.
    if (!(await indexExists('categories', 'uq_categories_name'))) {
        await db.query('ALTER TABLE categories ADD CONSTRAINT uq_categories_name UNIQUE (name)');
        console.log('Added uq_categories_name (unique category name).');
    } else {
        console.log('Skipped uq_categories_name. Constraint already exists.');
    }

    console.log('Database migrations complete.');
} catch (error) {
    console.error(`Database migration failed: ${error.message}`);
    process.exitCode = 1;
} finally {
    await db.end();
}
