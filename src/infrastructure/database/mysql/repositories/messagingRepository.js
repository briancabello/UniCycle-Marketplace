import { db } from '../mysqlConnection.js';

const mapInquiry = (row) => ({
    _id: row.id,
    id: row.id,
    email: row.email,
    subject: row.subject,
    message: row.message,
    inquiryType: row.inquiry_type,
    status: row.status,
    userId: row.user_id,
    adminNote: row.admin_note || '',
    resolvedBy: row.resolved_by,
    resolvedAt: row.resolved_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    user: row.user_id ? {
        _id: row.user_id,
        id: row.user_id,
        firstName: row.user_first_name,
        lastName: row.user_last_name
    } : null,
    resolvedByUser: row.resolved_by ? {
        _id: row.resolved_by,
        id: row.resolved_by,
        firstName: row.resolver_first_name,
        lastName: row.resolver_last_name
    } : null,
    listingId: row.listing_id || null,
    listing: (row.listing_id && row.listing_title) ? {
        _id: row.listing_id,
        id: row.listing_id,
        title: row.listing_title,
        status: row.listing_status,
        image: row.listing_image_path || null,
        owner: row.listing_owner_id ? {
            _id: row.listing_owner_id,
            id: row.listing_owner_id,
            firstName: row.listing_owner_first_name,
            lastName: row.listing_owner_last_name
        } : null
    } : null
});

const mapInquiryReply = (row) => ({
    _id: row.id,
    id: row.id,
    inquiryId: row.inquiry_id,
    senderId: row.sender_id,
    isAdmin: Boolean(row.is_admin),
    body: row.body,
    createdAt: row.created_at,
    sender: {
        _id: row.sender_id,
        id: row.sender_id,
        firstName: row.sender_first_name,
        lastName: row.sender_last_name
    }
});

const mapThread = (row) => ({
    _id: row.id,
    id: row.id,
    listingId: row.listing_id,
    buyerId: row.buyer_id,
    sellerId: row.seller_id,
    status: row.status,
    lastMessageAt: row.last_message_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    unreadCount: Number(row.unread_count || 0),
    isPinned: Boolean(row.is_pinned),
    listing: {
        _id: row.listing_id,
        id: row.listing_id,
        title: row.listing_title,
        status: row.listing_status,
        price: {
            asking: Number(row.listing_asking_price || 0),
            retail: Number(row.listing_retail_price || 0)
        },
        condition: row.listing_condition,
        image: row.listing_image_path || '/img/placeholder.svg'
    },
    buyer: {
        _id: row.buyer_id,
        id: row.buyer_id,
        firstName: row.buyer_first_name,
        lastName: row.buyer_last_name
    },
    seller: {
        _id: row.seller_id,
        id: row.seller_id,
        firstName: row.seller_first_name,
        lastName: row.seller_last_name
    },
    lastMessage: row.last_message_id ? {
        _id: row.last_message_id,
        id: row.last_message_id,
        body: row.last_message_body,
        senderId: row.last_message_sender_id,
        createdAt: row.last_message_created_at
    } : null
});

const mapMessage = (row) => ({
    _id: row.id,
    id: row.id,
    threadId: row.thread_id,
    senderId: row.sender_id,
    recipientId: row.recipient_id,
    body: row.body,
    readAt: row.read_at,
    createdAt: row.created_at,
    sender: {
        _id: row.sender_id,
        id: row.sender_id,
        firstName: row.sender_first_name,
        lastName: row.sender_last_name,
        avatar: row.sender_avatar || '/img/default-avatar.png'
    }
});

const inquirySelect = `
    i.*,
    u.first_name AS user_first_name,
    u.last_name AS user_last_name,
    r.first_name AS resolver_first_name,
    r.last_name AS resolver_last_name,
    l.title AS listing_title,
    l.status AS listing_status,
    lo.id AS listing_owner_id,
    lo.first_name AS listing_owner_first_name,
    lo.last_name AS listing_owner_last_name,
    limg.path AS listing_image_path
`;

const inquiryJoins = `
    LEFT JOIN users u ON u.id = i.user_id
    LEFT JOIN users r ON r.id = i.resolved_by
    LEFT JOIN listings l ON l.id = i.listing_id
    LEFT JOIN users lo ON lo.id = l.owner_id
    LEFT JOIN listing_images limg ON limg.id = (
        SELECT li.id FROM listing_images li
        WHERE li.listing_id = l.id
          AND li.is_pending = FALSE
          AND (li.is_approved = TRUE OR l.status NOT IN ('Active', 'Sold'))
        ORDER BY li.uploaded_at ASC
        LIMIT 1
    )
`;

const threadSelect = `
    mt.*,
    l.title AS listing_title,
    l.status AS listing_status,
    l.asking_price AS listing_asking_price,
    l.retail_price AS listing_retail_price,
    l.item_condition AS listing_condition,
    img.path AS listing_image_path,
    buyer.first_name AS buyer_first_name,
    buyer.last_name AS buyer_last_name,
    seller.first_name AS seller_first_name,
    seller.last_name AS seller_last_name,
    last_msg.id AS last_message_id,
    last_msg.body AS last_message_body,
    last_msg.sender_id AS last_message_sender_id,
    last_msg.created_at AS last_message_created_at
`;

const threadJoins = `
    INNER JOIN listings l ON l.id = mt.listing_id
    INNER JOIN users buyer ON buyer.id = mt.buyer_id
    INNER JOIN users seller ON seller.id = mt.seller_id
    LEFT JOIN listing_images img ON img.id = (
        SELECT li.id FROM listing_images li
        WHERE li.listing_id = l.id
          AND li.is_pending = FALSE
          AND (li.is_approved = TRUE OR l.status NOT IN ('Active', 'Sold'))
        ORDER BY li.uploaded_at ASC
        LIMIT 1
    )
    LEFT JOIN messages last_msg ON last_msg.id = (
        SELECT m.id FROM messages m
        WHERE m.thread_id = mt.id
        ORDER BY m.created_at DESC, m.id DESC
        LIMIT 1
    )
`;

const getThreadById = async (dbClient, threadId) => {
    const [rows] = await dbClient.query(
        `SELECT ${threadSelect}, 0 AS unread_count
         FROM message_threads mt
         ${threadJoins}
         WHERE mt.id = ?
         LIMIT 1`,
        [threadId]
    );
    return rows[0] ? mapThread(rows[0]) : null;
};

export const createMessagingRepository = (dbClient) => ({
    async listBuyerCandidatesForListings(listingIds, sellerId) {
        const ids = [...new Set(listingIds.map(Number).filter(Number.isInteger))];
        if (ids.length === 0) return [];

        const placeholders = ids.map(() => '?').join(', ');
        const [rows] = await dbClient.query(
            `SELECT
                mt.id AS thread_id,
                mt.listing_id,
                mt.buyer_id,
                buyer.first_name AS buyer_first_name,
                buyer.last_name AS buyer_last_name
             FROM message_threads mt
             INNER JOIN users buyer ON buyer.id = mt.buyer_id
             WHERE mt.seller_id = ?
               AND mt.listing_id IN (${placeholders})
               AND buyer.account_status = 'Active'
               AND EXISTS (
                   SELECT 1 FROM messages candidate_message
                   WHERE candidate_message.thread_id = mt.id
               )
             ORDER BY COALESCE(mt.last_message_at, mt.created_at) DESC, mt.id DESC`,
            [sellerId, ...ids]
        );

        return rows.map(row => ({
            listingId: row.listing_id,
            threadId: row.thread_id,
            buyer: {
                _id: row.buyer_id,
                id: row.buyer_id,
                firstName: row.buyer_first_name,
                lastName: row.buyer_last_name
            }
        }));
    },

    async findBuyerThreadForListing({ listingId, buyerId, sellerId }) {
        const [rows] = await dbClient.query(
            `SELECT mt.id, mt.listing_id, mt.buyer_id, mt.seller_id
             FROM message_threads mt
             INNER JOIN users buyer ON buyer.id = mt.buyer_id
             WHERE mt.listing_id = ?
               AND mt.buyer_id = ?
               AND mt.seller_id = ?
               AND buyer.account_status = 'Active'
               AND EXISTS (
                   SELECT 1 FROM messages candidate_message
                   WHERE candidate_message.thread_id = mt.id
               )
             LIMIT 1`,
            [listingId, buyerId, sellerId]
        );
        return rows[0] || null;
    },

    async countUnreadForUser(userId) {
        const [rows] = await dbClient.query(
            'SELECT COUNT(*) AS total FROM messages WHERE recipient_id = ? AND read_at IS NULL',
            [userId]
        );
        return Number(rows[0].total || 0);
    },

    async createInquiry(data) {
        const [result] = await dbClient.query(
            `INSERT INTO inquiries (
                email,
                subject,
                message,
                inquiry_type,
                status,
                user_id,
                listing_id
             ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                data.email,
                data.subject,
                data.message,
                data.inquiryType,
                data.status,
                data.userId,
                data.listingId || null
            ]
        );

        const [rows] = await dbClient.query(
            `SELECT ${inquirySelect}
             FROM inquiries i
             ${inquiryJoins}
             WHERE i.id = ?
             LIMIT 1`,
            [result.insertId]
        );
        return mapInquiry(rows[0]);
    },

    async listInquiries(filters = {}) {
        const where = [];
        const params = [];

        if (filters.status) {
            where.push('i.status = ?');
            params.push(filters.status);
        }

        if (filters.search) {
            where.push('(i.email LIKE ? OR i.subject LIKE ? OR i.message LIKE ?)');
            const keyword = `%${filters.search}%`;
            params.push(keyword, keyword, keyword);
        }

        const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

        const [rows] = await dbClient.query(
            `SELECT ${inquirySelect}
             FROM inquiries i
             ${inquiryJoins}
             ${whereSql}
             ORDER BY
                FIELD(i.status, 'Unresolved', 'In Progress', 'Resolved'),
                i.created_at DESC`,
            params
        );
        return rows.map(mapInquiry);
    },

    async findInquiryById(id) {
        const [rows] = await dbClient.query(
            `SELECT ${inquirySelect}
             FROM inquiries i
             ${inquiryJoins}
             WHERE i.id = ?
             LIMIT 1`,
            [id]
        );
        return rows[0] ? mapInquiry(rows[0]) : null;
    },

    async listInquiriesForUser(userId) {
        const [rows] = await dbClient.query(
            `SELECT ${inquirySelect}
             FROM inquiries i
             ${inquiryJoins}
             WHERE i.user_id = ?
             ORDER BY i.created_at DESC`,
            [userId]
        );
        return rows.map(mapInquiry);
    },

    async setInquiryStatus(id, status) {
        await dbClient.query(
            `UPDATE inquiries
             SET status = ?,
                 resolved_by = CASE WHEN ? = 'Resolved' THEN resolved_by ELSE NULL END,
                 resolved_at = CASE WHEN ? = 'Resolved' THEN COALESCE(resolved_at, NOW()) ELSE NULL END
             WHERE id = ?`,
            [status, status, status, id]
        );
    },

    async addInquiryReply({ inquiryId, senderId, isAdmin, body }) {
        const [result] = await dbClient.query(
            `INSERT INTO inquiry_replies (inquiry_id, sender_id, is_admin, body)
             VALUES (?, ?, ?, ?)`,
            [inquiryId, senderId, isAdmin ? 1 : 0, body]
        );
        const [rows] = await dbClient.query(
            `SELECT r.*, s.first_name AS sender_first_name, s.last_name AS sender_last_name
             FROM inquiry_replies r
             INNER JOIN users s ON s.id = r.sender_id
             WHERE r.id = ?
             LIMIT 1`,
            [result.insertId]
        );
        return mapInquiryReply(rows[0]);
    },

    async listRepliesForInquiries(inquiryIds) {
        if (!inquiryIds || inquiryIds.length === 0) return [];
        const [rows] = await dbClient.query(
            `SELECT r.*, s.first_name AS sender_first_name, s.last_name AS sender_last_name
             FROM inquiry_replies r
             INNER JOIN users s ON s.id = r.sender_id
             WHERE r.inquiry_id IN (?)
             ORDER BY r.created_at ASC, r.id ASC`,
            [inquiryIds]
        );
        return rows.map(mapInquiryReply);
    },

    async countInquiriesByStatus() {
        const [rows] = await dbClient.query(
            'SELECT status, COUNT(*) AS total FROM inquiries GROUP BY status'
        );
        const counts = { 'Unresolved': 0, 'In Progress': 0, 'Resolved': 0 };
        for (const row of rows) {
            if (row.status in counts) counts[row.status] = Number(row.total || 0);
        }
        return counts;
    },

    async countInquiriesSince(days = 7) {
        const [rows] = await dbClient.query(
            'SELECT COUNT(*) AS total FROM inquiries WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)',
            [days]
        );
        return Number(rows[0]?.total || 0);
    },

    async countUnresolvedInquiries() {
        const [rows] = await dbClient.query(
            "SELECT COUNT(*) AS total FROM inquiries WHERE status = 'Unresolved'"
        );
        return Number(rows[0]?.total || 0);
    },

    async updateInquiry(id, data) {
        await dbClient.query(
            `UPDATE inquiries
             SET status = ?,
                 admin_note = ?,
                 resolved_by = ?,
                 resolved_at = CASE WHEN ? = 'Resolved' THEN COALESCE(resolved_at, NOW()) ELSE NULL END
             WHERE id = ?`,
            [
                data.status,
                data.adminNote,
                data.resolvedBy,
                data.status,
                id
            ]
        );

        const [rows] = await dbClient.query(
            `SELECT ${inquirySelect}
             FROM inquiries i
             ${inquiryJoins}
             WHERE i.id = ?
             LIMIT 1`,
            [id]
        );
        return rows[0] ? mapInquiry(rows[0]) : null;
    },

    async findOrCreateThread(data) {
        const [insertResult] = await dbClient.query(
            `INSERT INTO message_threads (
                listing_id,
                buyer_id,
                seller_id,
                status,
                last_message_at
             ) VALUES (?, ?, ?, 'Open', NULL)
             ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP`,
            [data.listingId, data.buyerId, data.sellerId]
        );

        const [rows] = await dbClient.query(
            `SELECT ${threadSelect}, 0 AS unread_count
             FROM message_threads mt
             ${threadJoins}
             WHERE mt.listing_id = ? AND mt.buyer_id = ? AND mt.seller_id = ?
             LIMIT 1`,
            [data.listingId, data.buyerId, data.sellerId]
        );
        return {
            ...mapThread(rows[0]),
            isNew: insertResult.affectedRows === 1
        };
    },

    async findThreadForUser(threadId, userId) {
        const [rows] = await dbClient.query(
            `SELECT ${threadSelect},
                    (
                        SELECT COUNT(*)
                        FROM messages unread
                        WHERE unread.thread_id = mt.id
                          AND unread.recipient_id = ?
                          AND unread.read_at IS NULL
                    ) AS unread_count,
                    EXISTS (
                        SELECT 1
                        FROM message_thread_pins pinned
                        WHERE pinned.thread_id = mt.id
                          AND pinned.user_id = ?
                    ) AS is_pinned
             FROM message_threads mt
             ${threadJoins}
             LEFT JOIN message_thread_hides hidden
               ON hidden.thread_id = mt.id AND hidden.user_id = ?
             WHERE mt.id = ?
               AND hidden.user_id IS NULL
               AND (
                   mt.buyer_id = ?
                   OR (mt.seller_id = ? AND last_msg.id IS NOT NULL)
               )
             LIMIT 1`,
            [userId, userId, userId, threadId, userId, userId]
        );
        return rows[0] ? mapThread(rows[0]) : null;
    },

    async findReceivedMessageForUser(messageId, userId) {
        const [rows] = await dbClient.query(
            `SELECT
                m.*,
                sender.first_name AS sender_first_name,
                sender.last_name AS sender_last_name,
                sender.avatar AS sender_avatar
             FROM messages m
             INNER JOIN message_threads mt ON mt.id = m.thread_id
             INNER JOIN users sender ON sender.id = m.sender_id
             WHERE m.id = ?
               AND m.recipient_id = ?
               AND (mt.buyer_id = ? OR mt.seller_id = ?)
             LIMIT 1`,
            [messageId, userId, userId, userId]
        );
        return rows[0] ? mapMessage(rows[0]) : null;
    },

    async listThreadsForUser(userId) {
        const [rows] = await dbClient.query(
            `SELECT ${threadSelect},
                    (
                        SELECT COUNT(*)
                        FROM messages unread
                        WHERE unread.thread_id = mt.id
                          AND unread.recipient_id = ?
                          AND unread.read_at IS NULL
                    ) AS unread_count,
                    EXISTS (
                        SELECT 1
                        FROM message_thread_pins pinned
                        WHERE pinned.thread_id = mt.id
                          AND pinned.user_id = ?
                    ) AS is_pinned
             FROM message_threads mt
             ${threadJoins}
             LEFT JOIN message_thread_hides hidden
               ON hidden.thread_id = mt.id AND hidden.user_id = ?
             WHERE hidden.user_id IS NULL
               AND (
                   mt.buyer_id = ?
                   OR (mt.seller_id = ? AND last_msg.id IS NOT NULL)
               )
             ORDER BY is_pinned DESC, COALESCE(mt.last_message_at, mt.created_at) DESC, mt.id DESC`,
            [userId, userId, userId, userId, userId]
        );
        return rows.map(mapThread);
    },

    async listMessagesForThread(threadId) {
        const [rows] = await dbClient.query(
            `SELECT
                m.*,
                sender.first_name AS sender_first_name,
                sender.last_name AS sender_last_name,
                sender.avatar AS sender_avatar
             FROM messages m
             INNER JOIN users sender ON sender.id = m.sender_id
             WHERE m.thread_id = ?
             ORDER BY m.created_at ASC, m.id ASC`,
            [threadId]
        );
        return rows.map(mapMessage);
    },

    async createMessage(data) {
        const [result] = await dbClient.query(
            `INSERT INTO messages (
                thread_id,
                sender_id,
                recipient_id,
                body
             ) VALUES (?, ?, ?, ?)`,
            [data.threadId, data.senderId, data.recipientId, data.body]
        );

        const [rows] = await dbClient.query(
            `SELECT
                m.*,
                sender.first_name AS sender_first_name,
                sender.last_name AS sender_last_name,
                sender.avatar AS sender_avatar
             FROM messages m
             INNER JOIN users sender ON sender.id = m.sender_id
             WHERE m.id = ?
             LIMIT 1`,
            [result.insertId]
        );
        return mapMessage(rows[0]);
    },

    async touchThread(threadId) {
        await dbClient.query(
            `UPDATE message_threads
             SET last_message_at = NOW()
             WHERE id = ?`,
            [threadId]
        );
        return getThreadById(dbClient, threadId);
    },

    async hideThreadForUser(threadId, userId) {
        await dbClient.query(
            `INSERT INTO message_thread_hides (thread_id, user_id, hidden_at)
             VALUES (?, ?, NOW())
             ON DUPLICATE KEY UPDATE hidden_at = CURRENT_TIMESTAMP`,
            [threadId, userId]
        );
    },

    async restoreThreadForUser(threadId, userId) {
        await dbClient.query(
            `DELETE FROM message_thread_hides
             WHERE thread_id = ? AND user_id = ?`,
            [threadId, userId]
        );
    },

    async setThreadPinned(threadId, userId, isPinned) {
        if (isPinned) {
            await dbClient.query(
                `INSERT INTO message_thread_pins (thread_id, user_id, pinned_at)
                 VALUES (?, ?, NOW())
                 ON DUPLICATE KEY UPDATE pinned_at = CURRENT_TIMESTAMP`,
                [threadId, userId]
            );
            return;
        }

        await dbClient.query(
            `DELETE FROM message_thread_pins
             WHERE thread_id = ? AND user_id = ?`,
            [threadId, userId]
        );
    },

    async markThreadRead(threadId, userId) {
        await dbClient.query(
            `UPDATE messages
             SET read_at = COALESCE(read_at, NOW())
             WHERE thread_id = ?
               AND recipient_id = ?
               AND read_at IS NULL`,
            [threadId, userId]
        );
    },

    async markThreadUnread(threadId, userId) {
        const [result] = await dbClient.query(
            `UPDATE messages
             SET read_at = NULL
             WHERE id = (
                 SELECT latest.id
                 FROM (
                     SELECT id
                     FROM messages
                     WHERE thread_id = ?
                       AND recipient_id = ?
                     ORDER BY created_at DESC, id DESC
                     LIMIT 1
                 ) latest
             )`,
            [threadId, userId]
        );
        return result.affectedRows > 0;
    }
});

export const messagingRepository = createMessagingRepository(db);
