import session from 'express-session';
import { db } from '../database/mysql/mysqlConnection.js';

const ONE_DAY_MS = 1000 * 60 * 60 * 24;
const databaseName = process.env.MYSQL_DATABASE || 'unicycle_marketplace';

const getExpiresAt = (sessionData) => {
    const maxAge = sessionData?.cookie?.maxAge || ONE_DAY_MS;
    return new Date(Date.now() + maxAge);
};

export class MySQLSessionStore extends session.Store {
    get(sid, callback) {
        db.query(
            `SELECT data
             FROM sessions
             WHERE sid = ? AND expires_at > NOW()
             LIMIT 1`,
            [sid]
        )
            .then(([rows]) => {
                if (!rows[0]) return callback(null, null);
                callback(null, JSON.parse(rows[0].data));
            })
            .catch(callback);
    }

    set(sid, sessionData, callback) {
        db.query(
            `REPLACE INTO sessions (sid, expires_at, data)
             VALUES (?, ?, ?)`,
            [sid, getExpiresAt(sessionData), JSON.stringify(sessionData)]
        )
            .then(() => callback(null))
            .catch(callback);
    }

    destroy(sid, callback) {
        db.query('DELETE FROM sessions WHERE sid = ?', [sid])
            .then(() => callback(null))
            .catch(callback);
    }

    touch(sid, sessionData, callback) {
        db.query(
            `UPDATE sessions
             SET expires_at = ?
             WHERE sid = ?`,
            [getExpiresAt(sessionData), sid]
        )
            .then(() => callback(null))
            .catch(callback);
    }
}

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

export const ensureSessionTable = async () => {
    if (!await tableExists('sessions')) {
        await db.query(
            `CREATE TABLE sessions (
                sid VARCHAR(128) PRIMARY KEY,
                expires_at DATETIME NOT NULL,
                data TEXT NOT NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )`
        );
    }

    if (!await indexExists('sessions', 'idx_sessions_expires_at')) {
        await db.query('CREATE INDEX idx_sessions_expires_at ON sessions(expires_at)');
    }
};

export const mysqlSessionStore = new MySQLSessionStore();
