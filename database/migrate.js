import '../src/infrastructure/config/env.js';
import { db } from '../src/infrastructure/database/mysql/mysqlConnection.js';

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

    console.log('Database migrations complete.');
} catch (error) {
    console.error(`Database migration failed: ${error.message}`);
    process.exitCode = 1;
} finally {
    await db.end();
}
