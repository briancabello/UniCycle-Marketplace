import { db } from '../mysqlConnection.js';

const mapListing = (row) => ({
    _id: row.id,
    id: row.id,
    title: row.title,
    description: row.description,
    price: {
        retail: Number(row.retail_price || 0),
        asking: Number(row.asking_price || 0),
        sale: row.sale_price === null ? null : Number(row.sale_price)
    },
    condition: row.item_condition,
    status: row.status,
    views: Number(row.views || 0),
    meetupLocation: row.meetup_location,
    rejectionReason: row.rejection_reason,
    pendingTitle: row.pending_title,
    pendingDescription: row.pending_description,
    pendingPrice: {
        retail: row.pending_retail_price === null ? null : Number(row.pending_retail_price),
        asking: row.pending_asking_price === null ? null : Number(row.pending_asking_price)
    },
    pendingCondition: row.pending_condition,
    pendingMeetupLocation: row.pending_meetup_location,
    pendingStatus: row.pending_status,
    images: row.image_path ? [{ path: row.image_path, filename: row.image_filename }] : [],
    category: row.category_id ? {
        _id: row.category_id,
        id: row.category_id,
        name: row.category_name,
        icon: row.category_icon
    } : null,
    pendingCategory: row.pending_category_id ? {
        _id: row.pending_category_id,
        id: row.pending_category_id,
        name: row.pending_category_name,
        icon: row.pending_category_icon
    } : null,
    owner: row.owner_id ? {
        _id: row.owner_id,
        id: row.owner_id,
        firstName: row.owner_first_name,
        lastName: row.owner_last_name,
        avatar: row.owner_avatar,
        email: row.owner_email
    } : null,
    saleDetails: {
        buyer: row.sold_to_user_id ? {
            _id: row.sold_to_user_id,
            id: row.sold_to_user_id,
            firstName: row.sold_buyer_first_name,
            lastName: row.sold_buyer_last_name,
            avatar: row.sold_buyer_avatar
        } : null,
        threadId: row.sold_thread_id || null,
        paymentStatus: row.payment_status || null,
        paymentMethod: row.payment_method || null,
        paymentMethodOther: row.payment_method_other || null
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    soldAt: row.sold_at
});

const mapCategory = (row) => ({
    _id: row.id,
    id: row.id,
    name: row.name,
    description: row.description,
    icon: row.icon,
    status: row.status,
    listingCount: Number(row.listing_count || 0),
    createdBy: row.created_by ? {
        _id: row.created_by,
        id: row.created_by,
        firstName: row.creator_first_name,
        lastName: row.creator_last_name
    } : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at
});

const listingSelect = `
    l.*,
    c.name AS category_name,
    c.icon AS category_icon,
    pc.name AS pending_category_name,
    pc.icon AS pending_category_icon,
    u.first_name AS owner_first_name,
    u.last_name AS owner_last_name,
    u.avatar AS owner_avatar,
    u.email AS owner_email,
    u.created_at AS owner_created_at,
    sold_buyer.first_name AS sold_buyer_first_name,
    sold_buyer.last_name AS sold_buyer_last_name,
    sold_buyer.avatar AS sold_buyer_avatar,
    sold_thread.id AS sold_thread_id,
    img.path AS image_path,
    img.filename AS image_filename
`;

const listingJoins = `
    LEFT JOIN categories c ON c.id = l.category_id
    LEFT JOIN categories pc ON pc.id = l.pending_category_id
    LEFT JOIN users u ON u.id = l.owner_id
    LEFT JOIN users sold_buyer ON sold_buyer.id = l.sold_to_user_id
    LEFT JOIN message_threads sold_thread
      ON sold_thread.listing_id = l.id
     AND sold_thread.buyer_id = l.sold_to_user_id
     AND sold_thread.seller_id = l.owner_id
    LEFT JOIN listing_images img ON img.id = (
        SELECT li.id FROM listing_images li
        WHERE li.listing_id = l.id
          AND li.is_pending = FALSE
          AND (li.is_approved = TRUE OR l.status NOT IN ('Active', 'Sold'))
        ORDER BY li.uploaded_at ASC
        LIMIT 1
    )
`;

// Shared WHERE/ORDER builder for active-listing queries — used by both the
// unbounded fetch (category page) and the paginated fetch (browse) so the
// filter logic lives in one place.
const buildActiveListingQuery = (filters = {}) => {
    const where = [`l.status = 'Active'`];
    const params = [];

    if (filters.category) {
        where.push('l.category_id = ?');
        params.push(filters.category);
    }

    if (filters.search) {
        where.push('(l.title LIKE ? OR l.description LIKE ?)');
        const keyword = `%${filters.search}%`;
        params.push(keyword, keyword);
    }

    if (filters.condition) {
        where.push('l.item_condition = ?');
        params.push(filters.condition);
    }

    if (filters.minPrice) {
        where.push('l.asking_price >= ?');
        params.push(Number(filters.minPrice));
    }

    if (filters.maxPrice) {
        where.push('l.asking_price <= ?');
        params.push(Number(filters.maxPrice));
    }

    let orderBy = 'l.created_at DESC';
    if (filters.sort === 'price_asc') orderBy = 'l.asking_price ASC';
    if (filters.sort === 'price_desc') orderBy = 'l.asking_price DESC';
    if (filters.sort === 'oldest') orderBy = 'l.created_at ASC';

    return { whereClause: where.join(' AND '), params, orderBy };
};

export const createMarketplaceReadRepository = (dbClient) => ({
    async getUserListings(userId) {
        const [rows] = await dbClient.query(
            `SELECT ${listingSelect}
             FROM listings l
             ${listingJoins}
             WHERE l.owner_id = ?
             ORDER BY l.created_at DESC`,
            [userId]
        );
        return rows.map(mapListing);
    },

    async getActiveListingsForUser(userId) {
        const [rows] = await dbClient.query(
            `SELECT ${listingSelect}
             FROM listings l
             ${listingJoins}
             WHERE l.owner_id = ? AND l.status = 'Active'
             ORDER BY l.created_at DESC`,
            [userId]
        );
        return rows.map(mapListing);
    },

    async getActiveListings(filters = {}) {
        const { whereClause, params, orderBy } = buildActiveListingQuery(filters);
        const [rows] = await dbClient.query(
            `SELECT ${listingSelect}
             FROM listings l
             ${listingJoins}
             WHERE ${whereClause}
             ORDER BY ${orderBy}`,
            params
        );
        return rows.map(mapListing);
    },

    async getActiveListingsPage(filters = {}) {
        const { whereClause, params, orderBy } = buildActiveListingQuery(filters);

        const pageSize = Number.isInteger(filters.pageSize) && filters.pageSize > 0 ? filters.pageSize : 12;
        const page = Number.isInteger(filters.page) && filters.page > 0 ? filters.page : 1;
        const offset = (page - 1) * pageSize;

        const [countRows] = await dbClient.query(
            `SELECT COUNT(*) AS total FROM listings l WHERE ${whereClause}`,
            params
        );
        const total = Number(countRows[0].total || 0);

        const [rows] = await dbClient.query(
            `SELECT ${listingSelect}
             FROM listings l
             ${listingJoins}
             WHERE ${whereClause}
             ORDER BY ${orderBy}
             LIMIT ? OFFSET ?`,
            [...params, pageSize, offset]
        );

        return { listings: rows.map(mapListing), total };
    },

    async getUserListingStats(userId) {
        const [rows] = await dbClient.query(
            `SELECT
                COUNT(*) AS total,
                SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END) AS active,
                SUM(CASE WHEN status = 'Sold' THEN 1 ELSE 0 END) AS sold,
                SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pending,
                SUM(CASE WHEN status = 'Draft' THEN 1 ELSE 0 END) AS drafts,
                SUM(CASE WHEN status = 'Active' THEN asking_price ELSE 0 END) AS active_asking_value,
                SUM(CASE WHEN status = 'Sold' AND sale_price IS NOT NULL THEN sale_price ELSE 0 END) AS sales_value,
                SUM(CASE WHEN status = 'Sold' AND sale_price IS NOT NULL THEN 1 ELSE 0 END) AS tracked_sales
             FROM listings
             WHERE owner_id = ?`,
            [userId]
        );

        const stats = rows[0] || {};
        return {
            total: Number(stats.total || 0),
            active: Number(stats.active || 0),
            sold: Number(stats.sold || 0),
            pending: Number(stats.pending || 0),
            drafts: Number(stats.drafts || 0),
            activeAskingValue: Number(stats.active_asking_value || 0),
            salesValue: Number(stats.sales_value || 0),
            trackedSales: Number(stats.tracked_sales || 0)
        };
    },

    async getSellerWeeklyStats(userId) {
        const [rows] = await dbClient.query(
            `SELECT
                (
                    SELECT COUNT(*)
                    FROM listing_status_events event
                    JOIN listings listing ON listing.id = event.listing_id
                    WHERE listing.owner_id = ?
                      AND event.to_status = 'Active'
                      AND event.created_at >= DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY)
                ) AS activated,
                (
                    SELECT COUNT(*)
                    FROM listing_status_events event
                    JOIN listings listing ON listing.id = event.listing_id
                    WHERE listing.owner_id = ?
                      AND event.to_status = 'Pending'
                      AND event.created_at >= DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY)
                ) AS submitted,
                (
                    SELECT COUNT(*)
                    FROM listing_status_events event
                    JOIN listings listing ON listing.id = event.listing_id
                    WHERE listing.owner_id = ?
                      AND event.to_status = 'Sold'
                      AND event.created_at >= DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY)
                ) AS sold,
                (
                    SELECT COUNT(*)
                    FROM listing_activity_events event
                    JOIN listings listing ON listing.id = event.listing_id
                    WHERE listing.owner_id = ?
                      AND event.event_type = 'Save'
                      AND event.created_at >= DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY)
                ) AS saved`,
            [userId, userId, userId, userId]
        );

        const stats = rows[0] || {};
        return {
            activated: Number(stats.activated || 0),
            submitted: Number(stats.submitted || 0),
            sold: Number(stats.sold || 0),
            saved: Number(stats.saved || 0)
        };
    },

    async getSellerActivity(userId, days = 30) {
        const [rows] = await dbClient.query(
            `SELECT
                LOWER(event.event_type) AS metric,
                DATE(event.created_at) AS activity_date,
                COUNT(*) AS total
             FROM listing_activity_events event
             JOIN listings listing ON listing.id = event.listing_id
             WHERE listing.owner_id = ?
               AND event.created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
             GROUP BY event.event_type, DATE(event.created_at)

             UNION ALL

             SELECT
                'sales' AS metric,
                DATE(event.created_at) AS activity_date,
                COUNT(*) AS total
             FROM listing_status_events event
             JOIN listings listing ON listing.id = event.listing_id
             WHERE listing.owner_id = ?
               AND event.to_status = 'Sold'
               AND event.created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
             GROUP BY DATE(event.created_at)

             ORDER BY activity_date ASC`,
            [userId, days, userId, days]
        );

        return rows.map(row => ({
            metric: row.metric,
            date: row.activity_date,
            total: Number(row.total || 0)
        }));
    },

    async getPendingListings() {
        const [rows] = await dbClient.query(
            `SELECT ${listingSelect}
             FROM listings l
             ${listingJoins}
             WHERE l.status = 'Pending'
                OR l.pending_status = 'Pending Review'
                OR (
                    l.status IN ('Active', 'Sold')
                    AND EXISTS (
                        SELECT 1
                        FROM listing_images pending_image
                        WHERE pending_image.listing_id = l.id
                          AND (pending_image.is_pending = TRUE OR pending_image.is_approved = FALSE)
                    )
                )
             ORDER BY l.created_at ASC`
        );
        return rows.map(mapListing);
    },

    async countListingsByStatus(status) {
        const [rows] = await dbClient.query('SELECT COUNT(*) AS total FROM listings WHERE status = ?', [status]);
        return Number(rows[0].total || 0);
    },

    async countAllListings() {
        const [rows] = await dbClient.query('SELECT COUNT(*) AS total FROM listings');
        return Number(rows[0].total || 0);
    },

    async countCategoriesByStatus(status) {
        const [rows] = await dbClient.query('SELECT COUNT(*) AS total FROM categories WHERE status = ?', [status]);
        return Number(rows[0].total || 0);
    },

    async countAllCategories() {
        const [rows] = await dbClient.query('SELECT COUNT(*) AS total FROM categories');
        return Number(rows[0].total || 0);
    },

    // Lightweight count for the listing approvals badge.
    async countPendingListings() {
        const [rows] = await dbClient.query(
            `SELECT COUNT(*) AS total
             FROM listings listing_record
             WHERE listing_record.status = 'Pending'
                OR listing_record.pending_status = 'Pending Review'
                OR (
                    listing_record.status IN ('Active', 'Sold')
                    AND EXISTS (
                        SELECT 1
                        FROM listing_images pending_image
                        WHERE pending_image.listing_id = listing_record.id
                          AND (pending_image.is_pending = TRUE OR pending_image.is_approved = FALSE)
                    )
                )`
        );
        return Number(rows[0].total || 0);
    },

    async getWeeklySignups(weeks = 8) {
        const [rows] = await dbClient.query(
            `SELECT YEARWEEK(created_at, 3) AS bucket,
                    MIN(DATE(created_at)) AS week_start,
                    COUNT(*) AS total
             FROM users
             WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? WEEK)
             GROUP BY bucket
             ORDER BY bucket ASC`,
            [weeks]
        );
        return rows.map(row => ({
            weekStart: row.week_start,
            total: Number(row.total || 0)
        }));
    },

    async getWeeklyNewListings(weeks = 8) {
        const [rows] = await dbClient.query(
            `SELECT YEARWEEK(created_at, 3) AS bucket,
                    MIN(DATE(created_at)) AS week_start,
                    COUNT(*) AS total
             FROM listings
             WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? WEEK)
             GROUP BY bucket
             ORDER BY bucket ASC`,
            [weeks]
        );
        return rows.map(row => ({
            weekStart: row.week_start,
            total: Number(row.total || 0)
        }));
    },

    async countSoldSince(days = 7) {
        const [rows] = await dbClient.query(
            `SELECT COUNT(*) AS total FROM listings
             WHERE status = 'Sold' AND sold_at >= DATE_SUB(NOW(), INTERVAL ? DAY)`,
            [days]
        );
        return Number(rows[0]?.total || 0);
    },

    async getModerationSummary(days = 30) {
        const [rows] = await dbClient.query(
            `SELECT
                SUM(CASE WHEN status IN ('Active', 'Sold') THEN 1 ELSE 0 END) AS approved,
                SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) AS rejected
             FROM listings
             WHERE moderated_at IS NOT NULL
               AND moderated_at >= DATE_SUB(NOW(), INTERVAL ? DAY)`,
            [days]
        );
        return {
            approved: Number(rows[0].approved || 0),
            rejected: Number(rows[0].rejected || 0)
        };
    },

    async getFeaturedActiveListings(limit = 6) {
        const [rows] = await dbClient.query(
            `SELECT ${listingSelect}
             FROM listings l
             ${listingJoins}
             WHERE l.status = 'Active'
             ORDER BY l.created_at DESC
             LIMIT ?`,
            [limit]
        );
        return rows.map(mapListing);
    },

    async getActiveCategories(limit = 6) {
        const [rows] = await dbClient.query(
            `SELECT
                c.*,
                u.first_name AS creator_first_name,
                u.last_name AS creator_last_name,
                (
                    SELECT COUNT(*)
                    FROM listings l
                    WHERE l.category_id = c.id AND l.status = 'Active'
                ) AS listing_count
             FROM categories c
             LEFT JOIN users u ON u.id = c.created_by
             WHERE c.status = 'Active'
             ORDER BY listing_count DESC, c.name ASC
             LIMIT ?`,
            [limit]
        );
        return rows.map(mapCategory);
    },

    async getAllActiveCategories() {
        const [rows] = await dbClient.query(
            `SELECT
                c.*,
                u.first_name AS creator_first_name,
                u.last_name AS creator_last_name
             FROM categories c
             LEFT JOIN users u ON u.id = c.created_by
             WHERE c.status = 'Active'
             ORDER BY c.name ASC`
        );
        return rows.map(mapCategory);
    },

    async getRecentListings(limit = 5) {
        const [rows] = await dbClient.query(
            `SELECT ${listingSelect}
             FROM listings l
             ${listingJoins}
             ORDER BY l.created_at DESC
             LIMIT ?`,
            [limit]
        );
        return rows.map(mapListing);
    }
});

export const marketplaceReadRepository = createMarketplaceReadRepository(db);
