import { db } from '../config/mysql.js';

const userColumns = `
    id,
    first_name,
    middle_name,
    last_name,
    username,
    email,
    password,
    role,
    date_of_birth,
    phone_number,
    street,
    city,
    state,
    zip_code,
    avatar,
    bio,
    last_login,
    created_at,
    updated_at
`;

const mapUser = (row) => {
    if (!row) return null;

    return {
        _id: row.id,
        id: row.id,
        firstName: row.first_name,
        middleName: row.middle_name || '',
        lastName: row.last_name,
        username: row.username,
        email: row.email,
        password: row.password,
        role: row.role,
        dateOfBirth: row.date_of_birth,
        phoneNumber: row.phone_number,
        street: row.street,
        city: row.city,
        state: row.state,
        zipCode: row.zip_code,
        address: {
            street: row.street,
            city: row.city,
            state: row.state,
            zipCode: row.zip_code
        },
        avatar: row.avatar,
        bio: row.bio || '',
        lastLogin: row.last_login,
        createdAt: row.created_at,
        updatedAt: row.updated_at
    };
};

const buildRoleSearchWhere = ({ role, search } = {}) => {
    const where = [];
    const values = [];

    if (role) {
        where.push('u.role = ?');
        values.push(role);
    }

    if (search) {
        where.push('(u.first_name LIKE ? OR u.last_name LIKE ? OR u.email LIKE ? OR u.username LIKE ?)');
        const searchTerm = `%${search}%`;
        values.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }

    return {
        clause: where.length > 0 ? `WHERE ${where.join(' AND ')}` : '',
        values
    };
};

export const userRepository = {
    async findById(id) {
        const [rows] = await db.query(`SELECT ${userColumns} FROM users WHERE id = ? LIMIT 1`, [id]);
        return mapUser(rows[0]);
    },

    async findByEmail(email) {
        const [rows] = await db.query(`SELECT ${userColumns} FROM users WHERE email = ? LIMIT 1`, [email]);
        return mapUser(rows[0]);
    },

    async findByEmailOrUsername(email, username) {
        const [rows] = await db.query(
            `SELECT ${userColumns} FROM users WHERE email = ? OR username = ? LIMIT 1`,
            [email, username]
        );
        return mapUser(rows[0]);
    },

    async findByEmailAndUsername(email, username) {
        const [rows] = await db.query(
            `SELECT ${userColumns} FROM users WHERE email = ? AND username = ? LIMIT 1`,
            [email, username]
        );
        return mapUser(rows[0]);
    },

    async create(data) {
        const [result] = await db.query(
            `INSERT INTO users (
                first_name,
                middle_name,
                last_name,
                username,
                email,
                password,
                role,
                date_of_birth,
                phone_number,
                street,
                city,
                state,
                zip_code
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                data.firstName,
                data.middleName || '',
                data.lastName,
                data.username,
                data.email,
                data.password,
                data.role || 'student',
                data.dateOfBirth,
                data.phoneNumber,
                data.address?.street,
                data.address?.city,
                data.address?.state,
                data.address?.zipCode
            ]
        );

        return this.findById(result.insertId);
    },

    async updateLastLogin(id) {
        await db.query('UPDATE users SET last_login = NOW() WHERE id = ?', [id]);
    },

    async updatePassword(id, hashedPassword) {
        await db.query('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, id]);
    },

    async updateProfile(id, data) {
        await db.query(
            `UPDATE users
             SET first_name = ?,
                 middle_name = ?,
                 last_name = ?,
                 phone_number = ?,
                 bio = ?,
                 street = ?,
                 city = ?,
                 state = ?,
                 zip_code = ?
             WHERE id = ?`,
            [
                data.firstName,
                data.middleName || '',
                data.lastName,
                data.phoneNumber,
                data.bio || '',
                data.address?.street,
                data.address?.city,
                data.address?.state,
                data.address?.zipCode,
                id
            ]
        );

        return this.findById(id);
    },

    async updateRole(id, role) {
        await db.query('UPDATE users SET role = ? WHERE id = ?', [role, id]);
        return this.findById(id);
    },

    async listUsers(filters = {}) {
        const { clause, values } = buildRoleSearchWhere(filters);

        let orderBy = 'u.created_at DESC';
        if (filters.sort === 'oldest') orderBy = 'u.created_at ASC';
        if (filters.sort === 'name') orderBy = 'u.first_name ASC, u.last_name ASC';

        const [rows] = await db.query(
            `SELECT
                u.id,
                u.first_name,
                u.middle_name,
                u.last_name,
                u.username,
                u.email,
                u.role,
                u.phone_number,
                u.street,
                u.city,
                u.state,
                u.zip_code,
                u.avatar,
                u.bio,
                u.last_login,
                u.created_at,
                u.updated_at,
                COUNT(l.id) AS listing_count,
                SUM(CASE WHEN l.status = 'Active' THEN 1 ELSE 0 END) AS active_listings
             FROM users u
             LEFT JOIN listings l ON l.owner_id = u.id
             ${clause}
             GROUP BY u.id
             ORDER BY ${orderBy}`,
            values
        );

        return rows.map(row => ({
            ...mapUser(row),
            listingCount: Number(row.listing_count || 0),
            activeListings: Number(row.active_listings || 0)
        }));
    },

    async countAll() {
        const [rows] = await db.query('SELECT COUNT(*) AS total FROM users');
        return Number(rows[0].total || 0);
    },

    async countByRole(role) {
        const [rows] = await db.query('SELECT COUNT(*) AS total FROM users WHERE role = ?', [role]);
        return Number(rows[0].total || 0);
    },

    async getRecentUsers(limit = 5) {
        const [rows] = await db.query(
            `SELECT ${userColumns} FROM users ORDER BY created_at DESC LIMIT ?`,
            [limit]
        );
        return rows.map(mapUser);
    }
};
