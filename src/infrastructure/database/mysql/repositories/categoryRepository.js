import { db } from '../mysqlConnection.js';

const mapCategory = (row) => ({
    _id: row.id,
    id: row.id,
    name: row.name,
    description: row.description,
    icon: row.icon,
    status: row.status,
    pendingName: row.pending_name,
    pendingDescription: row.pending_description,
    pendingIcon: row.pending_icon,
    pendingStatus: row.pending_status,
    listingCount: Number(row.listing_count || 0),
    createdBy: row.created_by ? {
        _id: row.created_by,
        id: row.created_by,
        firstName: row.creator_first_name,
        lastName: row.creator_last_name,
        username: row.creator_username
    } : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at
});

const categorySelect = `
    c.*,
    u.first_name AS creator_first_name,
    u.last_name AS creator_last_name,
    u.username AS creator_username,
    (
        SELECT COUNT(*)
        FROM listings l
        WHERE l.category_id = c.id AND l.status = 'Active'
    ) AS listing_count
`;

const categoryJoins = `
    LEFT JOIN users u ON u.id = c.created_by
`;

export const createCategoryRepository = (dbClient) => ({
    async findAllWithCounts() {
        const [rows] = await dbClient.query(
            `SELECT ${categorySelect}
             FROM categories c
             ${categoryJoins}
             ORDER BY c.name ASC`
        );
        return rows.map(mapCategory);
    },

    async findPendingCategories() {
        const [rows] = await dbClient.query(
            `SELECT ${categorySelect}
             FROM categories c
             ${categoryJoins}
             WHERE c.status = 'Proposed' OR c.pending_status = 'Pending Review'
             ORDER BY c.created_at ASC`
        );
        return rows.map(mapCategory);
    },

    async findById(id) {
        const [rows] = await dbClient.query(
            `SELECT ${categorySelect}
             FROM categories c
             ${categoryJoins}
             WHERE c.id = ?
             LIMIT 1`,
            [id]
        );
        return rows[0] ? mapCategory(rows[0]) : null;
    },

    async findByName(name, excludeId = null) {
        const params = [name];
        let excludeSql = '';

        if (excludeId) {
            excludeSql = 'AND id != ?';
            params.push(excludeId);
        }

        const [rows] = await dbClient.query(
            `SELECT *
             FROM categories
             WHERE LOWER(name) = LOWER(?)
             ${excludeSql}
             LIMIT 1`,
            params
        );
        return rows[0] || null;
    },

    async create(data) {
        const [result] = await dbClient.query(
            `INSERT INTO categories (
                name,
                description,
                icon,
                status,
                created_by,
                approved_by,
                approved_at
             ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                data.name,
                data.description,
                data.icon,
                data.status,
                data.createdBy,
                data.approvedBy,
                data.approvedAt
            ]
        );
        return this.findById(result.insertId);
    },

    async updateDirect(id, data, approvedBy = null) {
        await dbClient.query(
            `UPDATE categories
             SET name = ?,
                 description = ?,
                 icon = ?,
                 status = ?,
                 pending_name = NULL,
                 pending_description = NULL,
                 pending_icon = NULL,
                 pending_status = 'None',
                 approved_by = ?,
                 approved_at = CASE WHEN ? IS NULL THEN approved_at ELSE NOW() END
             WHERE id = ?`,
            [
                data.name,
                data.description,
                data.icon,
                data.status,
                approvedBy,
                approvedBy,
                id
            ]
        );
    },

    async submitPendingChanges(id, data) {
        await dbClient.query(
            `UPDATE categories
             SET pending_name = ?,
                 pending_description = ?,
                 pending_icon = ?,
                 pending_status = 'Pending Review'
             WHERE id = ?`,
            [
                data.name,
                data.description,
                data.icon,
                id
            ]
        );
    },

    async countListings(id) {
        const [rows] = await dbClient.query(
            `SELECT COUNT(*) AS total
             FROM listings
             WHERE category_id = ?`,
            [id]
        );
        return Number(rows[0].total || 0);
    },

    async deleteById(id) {
        await dbClient.query('DELETE FROM categories WHERE id = ?', [id]);
    },

    async updateStatus(id, status, approvedBy) {
        await dbClient.query(
            `UPDATE categories
             SET status = ?,
                 approved_by = ?,
                 approved_at = NOW()
             WHERE id = ?`,
            [status, approvedBy, id]
        );
    },

    async approvePendingChanges(id, approvedBy) {
        await dbClient.query(
            `UPDATE categories
             SET name = COALESCE(pending_name, name),
                 description = COALESCE(pending_description, description),
                 icon = COALESCE(pending_icon, icon),
                 status = CASE WHEN status = 'Proposed' THEN 'Active' ELSE status END,
                 pending_name = NULL,
                 pending_description = NULL,
                 pending_icon = NULL,
                 pending_status = 'None',
                 approved_by = ?,
                 approved_at = NOW()
             WHERE id = ?`,
            [approvedBy, id]
        );
    },

    async rejectPendingChanges(id) {
        await dbClient.query(
            `UPDATE categories
             SET pending_name = NULL,
                 pending_description = NULL,
                 pending_icon = NULL,
                 pending_status = 'Rejected'
             WHERE id = ?`,
            [id]
        );
    }
});

export const categoryRepository = createCategoryRepository(db);
