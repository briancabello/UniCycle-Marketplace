import { db } from '../mysqlConnection.js';

const mapSavedListing = (row) => ({
    _id: row.id,
    title: row.title,
    status: row.status,
    price: {
        asking: Number(row.asking_price),
        retail: Number(row.retail_price)
    },
    category: row.category_name ? { name: row.category_name } : null,
    images: row.image_path ? [{ path: row.image_path }] : [],
    views: Number(row.views || 0),
    favoritedAt: row.favorited_at
});

export const createFavoriteRepository = (dbClient) => ({
    async isFavorited(listingId, userId) {
        const [rows] = await dbClient.query(
            'SELECT 1 FROM listing_favorites WHERE listing_id = ? AND user_id = ? LIMIT 1',
            [listingId, userId]
        );
        return rows.length > 0;
    },

    async add(listingId, userId) {
        const [result] = await dbClient.query(
            'INSERT IGNORE INTO listing_favorites (listing_id, user_id) VALUES (?, ?)',
            [listingId, userId]
        );
        return result.affectedRows > 0;
    },

    async remove(listingId, userId) {
        await dbClient.query(
            'DELETE FROM listing_favorites WHERE listing_id = ? AND user_id = ?',
            [listingId, userId]
        );
    },

    async getFavoriteListingIds(userId) {
        const [rows] = await dbClient.query(
            'SELECT listing_id FROM listing_favorites WHERE user_id = ?',
            [userId]
        );
        return rows.map(row => String(row.listing_id));
    },

    async getSavedListings(userId) {
        const [rows] = await dbClient.query(
            `SELECT
                l.id,
                l.title,
                l.status,
                l.asking_price,
                l.retail_price,
                l.views,
                c.name AS category_name,
                f.created_at AS favorited_at,
                (SELECT li.path FROM listing_images li
                  WHERE li.listing_id = l.id
                    AND li.is_approved = TRUE
                    AND li.is_pending = FALSE
                  ORDER BY li.id ASC LIMIT 1) AS image_path
             FROM listing_favorites f
             JOIN listings l ON l.id = f.listing_id
             LEFT JOIN categories c ON c.id = l.category_id
             WHERE f.user_id = ?
               AND l.status IN ('Active', 'Sold')
             ORDER BY f.created_at DESC`,
            [userId]
        );
        return rows.map(mapSavedListing);
    }
});

export const favoriteRepository = createFavoriteRepository(db);
