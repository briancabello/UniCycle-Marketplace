const tableExists = async (db, databaseName, tableName) => {
    const [rows] = await db.query(
        `SELECT COUNT(*) AS total
         FROM INFORMATION_SCHEMA.TABLES
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?`,
        [databaseName, tableName]
    );
    return Number(rows[0].total || 0) > 0;
};

const columnExists = async (db, databaseName, tableName, columnName) => {
    const [rows] = await db.query(
        `SELECT COUNT(*) AS total
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
        [databaseName, tableName, columnName]
    );
    return Number(rows[0].total || 0) > 0;
};

const getColumnType = async (db, databaseName, tableName, columnName) => {
    const [rows] = await db.query(
        `SELECT COLUMN_TYPE
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?
         LIMIT 1`,
        [databaseName, tableName, columnName]
    );
    return rows[0]?.COLUMN_TYPE || '';
};

const normalizeCategoryStatus = async (db, databaseName) => {
    const columnType = await getColumnType(db, databaseName, 'categories', 'status');
    const hasProposed = columnType.includes("'Proposed'");
    const hasHidden = columnType.includes("'Hidden'");
    const hasInactive = columnType.includes("'Inactive'");

    if (hasProposed || hasHidden) {
        if (!hasInactive) {
            await db.query(
                `ALTER TABLE categories
                 MODIFY COLUMN status ENUM('Active', 'Proposed', 'Hidden', 'Inactive') NOT NULL DEFAULT 'Active'`
            );
        }

        await db.query(
            `UPDATE categories
             SET status = 'Inactive'
             WHERE status IN ('Proposed', 'Hidden')`
        );

        await db.query(
            `ALTER TABLE categories
             MODIFY COLUMN status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active'`
        );
        console.log('Normalized category statuses to Active/Inactive.');
        return;
    }

    if (!hasInactive) {
        await db.query(
            `ALTER TABLE categories
             MODIFY COLUMN status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active'`
        );
        console.log('Set category status lifecycle to Active/Inactive.');
        return;
    }

    console.log('Skipped category status lifecycle. Already Active/Inactive.');
};

const removeRetiredProposalColumns = async (db, databaseName) => {
    const retiredColumns = [
        'pending_name',
        'pending_description',
        'pending_icon',
        'pending_status'
    ];
    const existingColumns = [];

    for (const columnName of retiredColumns) {
        if (await columnExists(db, databaseName, 'categories', columnName)) {
            existingColumns.push(columnName);
        }
    }

    if (existingColumns.length === 0) {
        console.log('Skipped retired category proposal columns. Already removed.');
        return;
    }

    if (existingColumns.includes('pending_status')) {
        const [rows] = await db.query(
            `SELECT COUNT(*) AS total
             FROM categories
             WHERE pending_status <> 'None'`
        );
        const pendingReviewCount = Number(rows[0].total || 0);
        if (pendingReviewCount > 0) {
            console.log(`Discarding ${pendingReviewCount} retired category proposal record(s); approved category values are preserved.`);
        }
    }

    const dropSql = existingColumns
        .map((columnName) => `DROP COLUMN \`${columnName}\``)
        .join(', ');
    await db.query(`ALTER TABLE categories ${dropSql}`);
    console.log(`Removed retired category proposal columns: ${existingColumns.join(', ')}.`);
};

export const runCategoryLifecycleMigration = async ({ db, databaseName }) => {
    if (!(await tableExists(db, databaseName, 'categories'))) {
        console.log('Skipped category lifecycle migration. Categories table is missing.');
        return;
    }

    await normalizeCategoryStatus(db, databaseName);
    await removeRetiredProposalColumns(db, databaseName);
};
