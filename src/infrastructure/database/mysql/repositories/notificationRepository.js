import { db } from '../mysqlConnection.js';

const mapNotification = (row) => ({
    _id: row.id,
    id: row.id,
    userId: row.user_id,
    type: row.type,
    actorId: row.actor_id,
    targetType: row.target_type,
    targetId: row.target_id,
    message: row.message,
    readAt: row.read_at,
    createdAt: row.created_at,
    actor: row.actor_id ? {
        _id: row.actor_id,
        id: row.actor_id,
        firstName: row.actor_first_name,
        lastName: row.actor_last_name,
        username: row.actor_username
    } : null
});

const notificationSelect = `
    n.*,
    actor.first_name AS actor_first_name,
    actor.last_name AS actor_last_name,
    actor.username AS actor_username
`;

const notificationJoins = `
    LEFT JOIN users actor ON actor.id = n.actor_id
`;

export const createNotificationRepository = (dbClient) => ({
    async createForUsers({ userIds, type, actorId = null, targetType, targetId, message }) {
        const recipients = [...new Set((userIds || []).filter(Boolean))];
        if (recipients.length === 0) return [];

        const values = recipients.map((userId) => [
            userId,
            type,
            actorId,
            targetType,
            targetId,
            message
        ]);

        const [result] = await dbClient.query(
            `INSERT INTO notifications (
                user_id,
                type,
                actor_id,
                target_type,
                target_id,
                message
             ) VALUES ?`,
            [values]
        );

        if (['case', 'moderation_action'].includes(targetType)) {
            const [users] = await dbClient.query(
                'SELECT id, email FROM users WHERE id IN (?)',
                [recipients]
            );
            const emailByUserId = new Map(users.map((user) => [String(user.id), user.email]));
            const deliveryValues = recipients.flatMap((userId, index) => {
                const email = emailByUserId.get(String(userId));
                return email ? [[result.insertId + index, email]] : [];
            });
            if (deliveryValues.length) {
                await dbClient.query(
                    `INSERT IGNORE INTO notification_deliveries (notification_id, recipient)
                     VALUES ?`,
                    [deliveryValues]
                );
            }
        }

        return recipients.map((userId, index) => ({
            id: result.insertId + index,
            userId,
            type,
            actorId,
            targetType,
            targetId,
            message
        }));
    },

    async countUnreadForUser(userId) {
        const [rows] = await dbClient.query(
            'SELECT COUNT(*) AS total FROM notifications WHERE user_id = ? AND read_at IS NULL',
            [userId]
        );
        return Number(rows[0].total || 0);
    },

    async listLatestForUser(userId, limit = 5) {
        const [rows] = await dbClient.query(
            `SELECT ${notificationSelect}
             FROM notifications n
             ${notificationJoins}
             WHERE n.user_id = ?
             ORDER BY n.created_at DESC, n.id DESC
             LIMIT ?`,
            [userId, limit]
        );
        return rows.map(mapNotification);
    },

    async listForUser(userId, { page = 1, pageSize = 12 } = {}) {
        const safePage = Number.isInteger(page) && page > 0 ? page : 1;
        const safePageSize = Number.isInteger(pageSize) && pageSize > 0 ? pageSize : 12;
        const offset = (safePage - 1) * safePageSize;

        const [countRows] = await dbClient.query(
            'SELECT COUNT(*) AS total FROM notifications WHERE user_id = ?',
            [userId]
        );
        const total = Number(countRows[0].total || 0);

        const [rows] = await dbClient.query(
            `SELECT ${notificationSelect}
             FROM notifications n
             ${notificationJoins}
             WHERE n.user_id = ?
             ORDER BY n.created_at DESC, n.id DESC
             LIMIT ? OFFSET ?`,
            [userId, safePageSize, offset]
        );

        return {
            notifications: rows.map(mapNotification),
            total,
            page: safePage,
            pageSize: safePageSize
        };
    },

    async markReadForUser(id, userId) {
        const [result] = await dbClient.query(
            `UPDATE notifications
             SET read_at = COALESCE(read_at, NOW())
             WHERE id = ? AND user_id = ?`,
            [id, userId]
        );
        return result.affectedRows > 0;
    },

    async markAllReadForUser(userId) {
        await dbClient.query(
            `UPDATE notifications
             SET read_at = COALESCE(read_at, NOW())
             WHERE user_id = ? AND read_at IS NULL`,
            [userId]
        );
    },

    async markThreadReadForUser(userId, threadId) {
        await dbClient.query(
            `UPDATE notifications
             SET read_at = COALESCE(read_at, NOW())
             WHERE user_id = ?
               AND target_type = 'thread'
               AND target_id = ?
               AND read_at IS NULL`,
            [userId, threadId]
        );
    },

    async markLatestThreadUnreadForUser(userId, threadId) {
        const [result] = await dbClient.query(
            `UPDATE notifications
             SET read_at = NULL
             WHERE id = (
                 SELECT latest.id
                 FROM (
                     SELECT id
                     FROM notifications
                     WHERE user_id = ?
                       AND target_type = 'thread'
                       AND target_id = ?
                     ORDER BY created_at DESC, id DESC
                     LIMIT 1
                 ) latest
             )`,
            [userId, threadId]
        );
        return result.affectedRows > 0;
    },

    async deleteForUser(id, userId) {
        const [result] = await dbClient.query(
            'DELETE FROM notifications WHERE id = ? AND user_id = ?',
            [id, userId]
        );
        return result.affectedRows > 0;
    }
});

export const notificationRepository = createNotificationRepository(db);
