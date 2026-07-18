import assert from 'node:assert/strict';
import test from 'node:test';
import { runCategoryLifecycleMigration } from '../../database/migrations/009_simplify_category_lifecycle.js';

const createMigrationDb = ({ tablePresent = true } = {}) => {
    const state = {
        tablePresent,
        columnType: "enum('Active','Proposed','Hidden')",
        columns: new Set(['status', 'pending_name', 'pending_description', 'pending_icon', 'pending_status']),
        statements: [],
        normalized: false
    };

    return {
        state,
        async query(sql, params = []) {
            const normalizedSql = sql.replace(/\s+/g, ' ').trim();
            state.statements.push(normalizedSql);

            if (normalizedSql.includes('FROM INFORMATION_SCHEMA.TABLES')) {
                return [[{ total: state.tablePresent ? 1 : 0 }]];
            }

            if (normalizedSql.startsWith('SELECT COLUMN_TYPE')) {
                return [[{ COLUMN_TYPE: state.columnType }]];
            }

            if (normalizedSql.includes('FROM INFORMATION_SCHEMA.COLUMNS')) {
                return [[{ total: state.columns.has(params[2]) ? 1 : 0 }]];
            }

            if (normalizedSql.includes("WHERE pending_status <> 'None'")) {
                return [[{ total: 0 }]];
            }

            if (normalizedSql.includes("ENUM('Active', 'Proposed', 'Hidden', 'Inactive')")) {
                state.columnType = "enum('Active','Proposed','Hidden','Inactive')";
                return [{}];
            }

            if (normalizedSql.startsWith('UPDATE categories')) {
                state.normalized = true;
                return [{}];
            }

            if (normalizedSql.includes("ENUM('Active', 'Inactive')")) {
                state.columnType = "enum('Active','Inactive')";
                return [{}];
            }

            if (normalizedSql.startsWith('ALTER TABLE categories DROP COLUMN')) {
                for (const columnName of ['pending_name', 'pending_description', 'pending_icon', 'pending_status']) {
                    state.columns.delete(columnName);
                }
                return [{}];
            }

            throw new Error(`Unexpected migration query: ${normalizedSql}`);
        }
    };
};

test('category lifecycle migration normalizes legacy statuses and removes proposal columns', async () => {
    const db = createMigrationDb();

    await runCategoryLifecycleMigration({ db, databaseName: 'unicycle_test' });

    assert.equal(db.state.normalized, true);
    assert.equal(db.state.columnType, "enum('Active','Inactive')");
    assert.deepEqual([...db.state.columns], ['status']);
});

test('category lifecycle migration is safe to run again', async () => {
    const db = createMigrationDb();
    await runCategoryLifecycleMigration({ db, databaseName: 'unicycle_test' });
    const firstRunStatementCount = db.state.statements.length;

    await runCategoryLifecycleMigration({ db, databaseName: 'unicycle_test' });

    const rerunStatements = db.state.statements.slice(firstRunStatementCount);
    assert.equal(rerunStatements.some((sql) => sql.startsWith('UPDATE categories')), false);
    assert.equal(rerunStatements.some((sql) => sql.startsWith('ALTER TABLE categories')), false);
});

test('category lifecycle migration skips a missing categories table', async () => {
    const db = createMigrationDb({ tablePresent: false });

    await runCategoryLifecycleMigration({ db, databaseName: 'unicycle_test' });

    assert.equal(db.state.statements.length, 1);
});
