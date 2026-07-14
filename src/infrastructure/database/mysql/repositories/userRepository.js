import { db } from '../mysqlConnection.js';

const userColumns = `
    id,
    first_name,
    middle_name,
    last_name,
    username,
    email,
    password,
    role,
    staff_role,
    account_status,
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
        staffRole: row.staff_role || null,
        accountStatus: row.account_status || 'Active',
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

const buildRoleSearchWhere = ({ role, accountStatus, search } = {}) => {
    const where = [];
    const values = [];

    if (role) {
        where.push('u.role = ?');
        values.push(role);
    }

    if (accountStatus) {
        where.push('u.account_status = ?');
        values.push(accountStatus);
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

export const createUserRepository = (dbClient) => ({
    async findById(id) {
        const [rows] = await dbClient.query(`SELECT ${userColumns} FROM users WHERE id = ? LIMIT 1`, [id]);
        return mapUser(rows[0]);
    },

    async findByEmail(email) {
        const [rows] = await dbClient.query(`SELECT ${userColumns} FROM users WHERE email = ? LIMIT 1`, [email]);
        return mapUser(rows[0]);
    },

    async findByEmailOrUsername(email, username) {
        const [rows] = await dbClient.query(
            `SELECT ${userColumns} FROM users WHERE email = ? OR username = ? LIMIT 1`,
            [email, username]
        );
        return mapUser(rows[0]);
    },

    async findByEmailOrUsernameExceptId(email, username, id) {
        const [rows] = await dbClient.query(
            `SELECT ${userColumns}
             FROM users
             WHERE (email = ? OR username = ?) AND id <> ?
             LIMIT 1`,
            [email, username, id]
        );
        return mapUser(rows[0]);
    },

    async findByEmailAndUsername(email, username) {
        const [rows] = await dbClient.query(
            `SELECT ${userColumns} FROM users WHERE email = ? AND username = ? LIMIT 1`,
            [email, username]
        );
        return mapUser(rows[0]);
    },

    async create(data) {
        const [result] = await dbClient.query(
            `INSERT INTO users (
                first_name,
                middle_name,
                last_name,
                username,
                email,
                password,
                role,
                staff_role,
                account_status,
                date_of_birth,
                phone_number,
                street,
                city,
                state,
                zip_code
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                data.firstName,
                data.middleName || '',
                data.lastName,
                data.username,
                data.email,
                data.password,
                data.role || 'student',
                data.staffRole || (data.role === 'admin' ? 'administrator' : null),
                data.accountStatus || 'Active',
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
        await dbClient.query('UPDATE users SET last_login = NOW() WHERE id = ?', [id]);
    },

    async updatePassword(id, hashedPassword) {
        await dbClient.query('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, id]);
    },

    async updateProfile(id, data) {
        await dbClient.query(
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

    async updateAvatar(id, avatarPath) {
        await dbClient.query('UPDATE users SET avatar = ? WHERE id = ?', [avatarPath, id]);
        return this.findById(id);
    },

    async updateRole(id, role) {
        await dbClient.query(
            `UPDATE users
             SET role = ?,
                 staff_role = CASE
                    WHEN ? = 'admin' THEN COALESCE(staff_role, 'administrator')
                    ELSE NULL
                 END
             WHERE id = ?`,
            [role, role, id]
        );
        return this.findById(id);
    },

    async updateStaffRole(id, staffRole) {
        await dbClient.query(
            `UPDATE users
             SET staff_role = CASE WHEN role = 'admin' THEN ? ELSE NULL END
             WHERE id = ?`,
            [staffRole, id]
        );
        return this.findById(id);
    },

    async updateAccountStatus(id, accountStatus) {
        await dbClient.query('UPDATE users SET account_status = ? WHERE id = ?', [accountStatus, id]);
        return this.findById(id);
    },

    async updateByAdmin(id, data) {
        await dbClient.query(
            `UPDATE users
             SET first_name = ?,
                 middle_name = ?,
                 last_name = ?,
                 username = ?,
                 email = ?,
                 role = ?,
                 staff_role = ?,
                 account_status = ?,
                 date_of_birth = ?,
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
                data.username,
                data.email,
                data.role,
                data.role === 'admin' ? (data.staffRole || 'administrator') : null,
                data.accountStatus,
                data.dateOfBirth,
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

    async getUserDeleteBlockers(id) {
        const [rows] = await dbClient.query(
            `SELECT
                (SELECT COUNT(*) FROM listings WHERE owner_id = ?) AS owned_listings,
                (SELECT COUNT(*) FROM listings WHERE moderated_by = ?) AS moderated_listings,
                (SELECT COUNT(*) FROM categories WHERE created_by = ?) AS created_categories,
                (SELECT COUNT(*) FROM categories WHERE approved_by = ?) AS approved_categories`,
            [id, id, id, id]
        );

        const row = rows[0];
        return {
            ownedListings: Number(row.owned_listings || 0),
            moderatedListings: Number(row.moderated_listings || 0),
            createdCategories: Number(row.created_categories || 0),
            approvedCategories: Number(row.approved_categories || 0)
        };
    },

    async deleteById(id) {
        await dbClient.query('DELETE FROM users WHERE id = ?', [id]);
    },

    async listUsers(filters = {}) {
        const { clause, values } = buildRoleSearchWhere(filters);

        let orderBy = 'u.created_at DESC';
        if (filters.sort === 'oldest') orderBy = 'u.created_at ASC';
        if (filters.sort === 'name') orderBy = 'u.first_name ASC, u.last_name ASC';

        const pageSize = Number.isInteger(filters.pageSize) && filters.pageSize > 0 ? filters.pageSize : 20;
        const page = Number.isInteger(filters.page) && filters.page > 0 ? filters.page : 1;
        const offset = (page - 1) * pageSize;

        const [countRows] = await dbClient.query(
            `SELECT COUNT(*) AS total FROM users u ${clause}`,
            values
        );
        const total = Number(countRows[0].total || 0);

        const [rows] = await dbClient.query(
            `SELECT
                u.id,
                u.first_name,
                u.middle_name,
                u.last_name,
                u.username,
                u.email,
                u.role,
                u.staff_role,
                u.account_status,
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
             ORDER BY ${orderBy}
             LIMIT ? OFFSET ?`,
            [...values, pageSize, offset]
        );

        const users = rows.map(row => ({
            ...mapUser(row),
            listingCount: Number(row.listing_count || 0),
            activeListings: Number(row.active_listings || 0)
        }));

        return { users, total };
    },

    async countAll() {
        const [rows] = await dbClient.query('SELECT COUNT(*) AS total FROM users');
        return Number(rows[0].total || 0);
    },

    async countByRole(role) {
        const [rows] = await dbClient.query('SELECT COUNT(*) AS total FROM users WHERE role = ?', [role]);
        return Number(rows[0].total || 0);
    },

    async countByAccountStatus(accountStatus) {
        const [rows] = await dbClient.query('SELECT COUNT(*) AS total FROM users WHERE account_status = ?', [accountStatus]);
        return Number(rows[0].total || 0);
    },

    async countByRoleAndAccountStatus(role, accountStatus) {
        const [rows] = await dbClient.query(
            'SELECT COUNT(*) AS total FROM users WHERE role = ? AND account_status = ?',
            [role, accountStatus]
        );
        return Number(rows[0].total || 0);
    },

    async listActiveAdminIds() {
        const [rows] = await dbClient.query(
            `SELECT id
             FROM users
             WHERE role = 'admin' AND account_status = 'Active'`
        );
        return rows.map((row) => row.id);
    },

    async getRecentUsers(limit = 5) {
        const [rows] = await dbClient.query(
            `SELECT ${userColumns} FROM users ORDER BY created_at DESC LIMIT ?`,
            [limit]
        );
        return rows.map(mapUser);
    }
});

export const userRepository = createUserRepository(db);
