import { db } from '../mysqlConnection.js';

const mapImage = (row) => ({
    _id: row.id,
    id: row.id,
    path: row.path,
    filename: row.filename,
    isApproved: Boolean(row.is_approved),
    isPending: Boolean(row.is_pending),
    uploadedAt: row.uploaded_at
});

const PUBLISHED_LISTING_STATUSES = new Set(['Active', 'Sold']);

const splitListingImages = (status, images) => {
    if (!PUBLISHED_LISTING_STATUSES.has(status)) {
        return {
            images: images.filter((image) => !image.isPending),
            pendingImages: images.filter((image) => image.isPending)
        };
    }

    return {
        images: images.filter((image) => image.isApproved && !image.isPending),
        pendingImages: images.filter((image) => image.isPending || !image.isApproved)
    };
};

const mapListing = (row, allImages = []) => {
    const { images, pendingImages } = splitListingImages(row.status, allImages);
    const pendingStatus = row.pending_status === 'None' && pendingImages.length > 0
        ? 'Pending Review'
        : row.pending_status;

    return {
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
        pendingStatus,
        images,
        pendingImages,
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
        ownerId: row.owner_id,
        owner: row.owner_id ? {
            _id: row.owner_id,
            id: row.owner_id,
            firstName: row.owner_first_name,
            lastName: row.owner_last_name,
            avatar: row.owner_avatar,
            email: row.owner_email,
            phoneNumber: row.owner_phone_number,
            createdAt: row.owner_created_at
        } : null,
        saleDetails: {
            buyer: row.sold_to_user_id ? {
                _id: row.sold_to_user_id,
                id: row.sold_to_user_id,
                firstName: row.sold_buyer_first_name,
                lastName: row.sold_buyer_last_name
            } : null,
            threadId: row.sold_thread_id || null,
            paymentStatus: row.payment_status || null,
            paymentMethod: row.payment_method || null,
            paymentMethodOther: row.payment_method_other || null
        },
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        soldAt: row.sold_at
    };
};

const listingDetailsSelect = `
    l.*,
    c.name AS category_name,
    c.icon AS category_icon,
    pc.name AS pending_category_name,
    pc.icon AS pending_category_icon,
    u.first_name AS owner_first_name,
    u.last_name AS owner_last_name,
    u.avatar AS owner_avatar,
    u.email AS owner_email,
    u.phone_number AS owner_phone_number,
    u.created_at AS owner_created_at,
    sold_buyer.first_name AS sold_buyer_first_name,
    sold_buyer.last_name AS sold_buyer_last_name,
    sold_thread.id AS sold_thread_id
`;

const listingDetailsJoins = `
    LEFT JOIN categories c ON c.id = l.category_id
    LEFT JOIN categories pc ON pc.id = l.pending_category_id
    LEFT JOIN users u ON u.id = l.owner_id
    LEFT JOIN users sold_buyer ON sold_buyer.id = l.sold_to_user_id
    LEFT JOIN message_threads sold_thread
      ON sold_thread.listing_id = l.id
     AND sold_thread.buyer_id = l.sold_to_user_id
     AND sold_thread.seller_id = l.owner_id
`;

const getImagesForListing = async (dbClient, listingId) => {
    const [rows] = await dbClient.query(
        `SELECT *
         FROM listing_images
         WHERE listing_id = ?
         ORDER BY uploaded_at ASC`,
        [listingId]
    );
    return rows.map(mapImage);
};

export const createListingRepository = (dbClient) => ({
    async findActiveCategoryById(categoryId) {
        const [rows] = await dbClient.query(
            `SELECT *
             FROM categories
             WHERE id = ? AND status = 'Active'
             LIMIT 1`,
            [categoryId]
        );
        return rows[0] || null;
    },

    async create(data) {
        const [result] = await dbClient.query(
            `INSERT INTO listings (
                title,
                description,
                category_id,
                owner_id,
                retail_price,
                asking_price,
                item_condition,
                meetup_location,
                status
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                data.title,
                data.description,
                data.category,
                data.owner,
                data.price.retail,
                data.price.asking,
                data.condition,
                data.meetupLocation,
                data.status
            ]
        );

        return this.findById(result.insertId);
    },

    async findById(id) {
        const [rows] = await dbClient.query(
            `SELECT ${listingDetailsSelect}
             FROM listings l
             ${listingDetailsJoins}
             WHERE l.id = ?
             LIMIT 1`,
            [id]
        );

        if (!rows[0]) return null;

        const images = await getImagesForListing(dbClient, id);
        return mapListing(rows[0], images);
    },

    async getPendingListings() {
        const [rows] = await dbClient.query(
            `SELECT ${listingDetailsSelect}
             FROM listings l
             ${listingDetailsJoins}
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

        const listings = [];
        for (const row of rows) {
            const images = await getImagesForListing(dbClient, row.id);
            listings.push(mapListing(row, images));
        }
        return listings;
    },

    async getRelatedActiveListings(categoryId, listingId, limit = 4) {
        const [rows] = await dbClient.query(
            `SELECT ${listingDetailsSelect}
             FROM listings l
             ${listingDetailsJoins}
             WHERE l.category_id = ?
                AND l.id != ?
                AND l.status = 'Active'
             ORDER BY l.created_at DESC
             LIMIT ?`,
            [categoryId, listingId, limit]
        );

        const listings = [];
        for (const row of rows) {
            const images = await getImagesForListing(dbClient, row.id);
            listings.push(mapListing(row, images));
        }
        return listings;
    },

    async incrementViews(id) {
        await dbClient.query(
            `UPDATE listings
             SET views = views + 1
             WHERE id = ?`,
            [id]
        );
    },

    async recordActivityEvent(listingId, eventType, actorId = null) {
        await dbClient.query(
            `INSERT INTO listing_activity_events (listing_id, event_type, actor_id)
             VALUES (?, ?, ?)`,
            [listingId, eventType, actorId]
        );
    },

    async update(id, data) {
        await dbClient.query(
            `UPDATE listings
             SET title = ?,
                 description = ?,
                 category_id = ?,
                 retail_price = ?,
                 asking_price = ?,
                 item_condition = ?,
                 meetup_location = ?
             WHERE id = ?`,
            [
                data.title,
                data.description,
                data.category,
                data.price.retail,
                data.price.asking,
                data.condition,
                data.meetupLocation,
                id
            ]
        );
        return this.findById(id);
    },

    async submitPendingChanges(id, data) {
        await dbClient.query(
            `UPDATE listings
             SET pending_title = ?,
                 pending_description = ?,
                 pending_category_id = ?,
                 pending_retail_price = ?,
                 pending_asking_price = ?,
                 pending_condition = ?,
                 pending_meetup_location = ?,
                 pending_status = 'Pending Review',
                 rejection_reason = NULL
             WHERE id = ?`,
            [
                data.title,
                data.description,
                data.category,
                data.price.retail,
                data.price.asking,
                data.condition,
                data.meetupLocation,
                id
            ]
        );
        return this.findById(id);
    },

    async addImages(listingId, images) {
        if (!images.length) return;

        const values = images.map((image) => [
            listingId,
            image.path,
            image.filename,
            image.isApproved === true,
            image.isPending === true
        ]);

        await dbClient.query(
            `INSERT INTO listing_images (
                listing_id,
                path,
                filename,
                is_approved,
                is_pending
             ) VALUES ?`,
            [values]
        );
    },

    async updateStatus(id, status) {
        await dbClient.query(
            `UPDATE listings
             SET status = ?
             WHERE id = ?`,
            [status, id]
        );
    },

    async markPendingImageReview(id) {
        await dbClient.query(
            `UPDATE listings
             SET pending_status = 'Pending Review',
                 rejection_reason = NULL
             WHERE id = ?`,
            [id]
        );
    },

    async clearPendingImageReviewIfEmpty(id) {
        await dbClient.query(
            `UPDATE listings listing_record
             SET listing_record.pending_status = 'None',
                 listing_record.rejection_reason = NULL
             WHERE listing_record.id = ?
               AND listing_record.pending_status = 'Pending Review'
               AND listing_record.pending_title IS NULL
               AND listing_record.pending_description IS NULL
               AND listing_record.pending_category_id IS NULL
               AND listing_record.pending_retail_price IS NULL
               AND listing_record.pending_asking_price IS NULL
               AND listing_record.pending_condition IS NULL
               AND listing_record.pending_meetup_location IS NULL
               AND NOT EXISTS (
                    SELECT 1
                    FROM listing_images pending_image
                    WHERE pending_image.listing_id = listing_record.id
                      AND (pending_image.is_pending = TRUE OR pending_image.is_approved = FALSE)
               )`,
            [id]
        );
    },

    async markSold(id, saleDetails) {
        await dbClient.query(
            `UPDATE listings
             SET status = 'Sold',
                 sale_price = ?,
                 sold_at = NOW(),
                 sold_to_user_id = ?,
                 payment_status = ?,
                 payment_method = ?,
                 payment_method_other = ?
             WHERE id = ?`,
            [
                saleDetails.salePrice,
                saleDetails.buyerId,
                saleDetails.paymentStatus,
                saleDetails.paymentMethod,
                saleDetails.paymentMethodOther,
                id
            ]
        );
    },

    async recordStatusEvent({
        listingId,
        fromStatus,
        toStatus,
        changedBy,
        salePrice = null,
        buyerId = null,
        paymentStatus = null,
        paymentMethod = null,
        paymentMethodOther = null
    }) {
        await dbClient.query(
            `INSERT INTO listing_status_events (
                listing_id,
                from_status,
                to_status,
                changed_by,
                sale_price,
                buyer_id,
                payment_status,
                payment_method,
                payment_method_other
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                listingId,
                fromStatus,
                toStatus,
                changedBy || null,
                salePrice,
                buyerId,
                paymentStatus,
                paymentMethod,
                paymentMethodOther
            ]
        );
    },

    async approve(id, moderatorId) {
        const listing = await this.findById(id);
        if (!listing) return null;

        if (listing.pendingStatus === 'Pending Review' && PUBLISHED_LISTING_STATUSES.has(listing.status)) {
            await dbClient.query(
                `UPDATE listings
                 SET title = COALESCE(pending_title, title),
                     description = COALESCE(pending_description, description),
                     category_id = COALESCE(pending_category_id, category_id),
                     retail_price = COALESCE(pending_retail_price, retail_price),
                     asking_price = COALESCE(pending_asking_price, asking_price),
                     item_condition = COALESCE(pending_condition, item_condition),
                     meetup_location = COALESCE(pending_meetup_location, meetup_location),
                     pending_title = NULL,
                     pending_description = NULL,
                     pending_category_id = NULL,
                     pending_retail_price = NULL,
                     pending_asking_price = NULL,
                     pending_condition = NULL,
                     pending_meetup_location = NULL,
                     pending_status = 'None',
                     rejection_reason = NULL,
                     moderated_by = ?,
                     moderated_at = NOW()
                 WHERE id = ?`,
                [moderatorId, id]
            );

            await dbClient.query(
                `UPDATE listing_images
                 SET is_approved = TRUE,
                     is_pending = FALSE
                 WHERE listing_id = ?
                   AND (is_pending = TRUE OR is_approved = FALSE)`,
                [id]
            );
        } else {
            await dbClient.query(
                `UPDATE listings
                 SET status = 'Active',
                     rejection_reason = NULL,
                     moderated_by = ?,
                     moderated_at = NOW()
                 WHERE id = ?`,
                [moderatorId, id]
            );

            await dbClient.query(
                `UPDATE listing_images
                 SET is_approved = TRUE,
                     is_pending = FALSE
                 WHERE listing_id = ?`,
                [id]
            );
        }

        return this.findById(id);
    },

    async reject(id, moderatorId, reason) {
        const listing = await this.findById(id);
        if (!listing) return null;

        if (listing.pendingStatus === 'Pending Review' && PUBLISHED_LISTING_STATUSES.has(listing.status)) {
            await dbClient.query(
                `UPDATE listings
                 SET pending_title = NULL,
                     pending_description = NULL,
                     pending_category_id = NULL,
                     pending_retail_price = NULL,
                     pending_asking_price = NULL,
                     pending_condition = NULL,
                     pending_meetup_location = NULL,
                     pending_status = 'Rejected',
                     rejection_reason = ?,
                     moderated_by = ?,
                     moderated_at = NOW()
                 WHERE id = ?`,
                [reason || 'Did not meet community guidelines.', moderatorId, id]
            );

            await dbClient.query(
                `DELETE FROM listing_images
                 WHERE listing_id = ?
                   AND (is_pending = TRUE OR is_approved = FALSE)`,
                [id]
            );
        } else {
            await dbClient.query(
                `UPDATE listings
                 SET status = 'Rejected',
                     rejection_reason = ?,
                     moderated_by = ?,
                     moderated_at = NOW()
                 WHERE id = ?`,
                [reason || 'Did not meet community guidelines.', moderatorId, id]
            );
        }

        return this.findById(id);
    },

    async deleteById(id) {
        await dbClient.query('DELETE FROM listings WHERE id = ?', [id]);
    },

    async findImageById(listingId, imageId) {
        const [rows] = await dbClient.query(
            `SELECT *
             FROM listing_images
             WHERE listing_id = ? AND id = ?
             LIMIT 1`,
            [listingId, imageId]
        );

        return rows[0] ? mapImage(rows[0]) : null;
    },

    async deleteImage(listingId, imageId) {
        await dbClient.query(
            `DELETE FROM listing_images
             WHERE listing_id = ? AND id = ?`,
            [listingId, imageId]
        );
    }
});

export const listingRepository = createListingRepository(db);
