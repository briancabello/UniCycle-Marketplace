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

    console.log('Database migrations complete.');
} catch (error) {
    console.error(`Database migration failed: ${error.message}`);
    process.exitCode = 1;
} finally {
    await db.end();
}
