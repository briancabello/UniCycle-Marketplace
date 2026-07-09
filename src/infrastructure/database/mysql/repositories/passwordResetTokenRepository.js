import { db } from '../mysqlConnection.js';

export const createPasswordResetTokenRepository = (dbClient) => ({
    async create({ userId, tokenHash, expiresAt }) {
        await dbClient.query(
            'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
            [userId, tokenHash, expiresAt]
        );
    },

    // Returns the token row only if it exists, is unused, and is not expired.
    async findValidByHash(tokenHash) {
        const [rows] = await dbClient.query(
            `SELECT id, user_id, expires_at
             FROM password_reset_tokens
             WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW()
             LIMIT 1`,
            [tokenHash]
        );

        const row = rows[0];
        if (!row) return null;
        return { id: row.id, userId: row.user_id, expiresAt: row.expires_at };
    },

    async markUsed(id) {
        await dbClient.query(
            'UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ?',
            [id]
        );
    },

    // Invalidate any outstanding unused tokens for a user (called before issuing
    // a fresh one, so an old link can't be used after a new request).
    async invalidateForUser(userId) {
        await dbClient.query(
            'UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL',
            [userId]
        );
    }
});

export const passwordResetTokenRepository = createPasswordResetTokenRepository(db);
