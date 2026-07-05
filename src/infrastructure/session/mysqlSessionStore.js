import session from 'express-session';
import { db } from '../database/mysql/mysqlConnection.js';

const ONE_DAY_MS = 1000 * 60 * 60 * 24;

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

export const mysqlSessionStore = new MySQLSessionStore();
