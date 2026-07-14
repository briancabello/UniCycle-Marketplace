import '../src/infrastructure/config/env.js';
import fs from 'fs/promises';
import path from 'path';
import { db } from '../src/infrastructure/database/mysql/mysqlConnection.js';

const apply = process.argv.includes('--apply');
const evidenceRoot = path.join(process.cwd(), 'storage', 'private', 'case-evidence');
const contentEligibilitySql = `SELECT c.id
     FROM cases c
     WHERE COALESCE(c.closed_at, c.resolved_at) < DATE_SUB(NOW(), INTERVAL 12 MONTH)
       AND (c.retention_hold_until IS NULL OR c.retention_hold_until < NOW())`;
const historyEligibilitySql = `SELECT c.id
     FROM cases c
     WHERE COALESCE(c.closed_at, c.resolved_at) < DATE_SUB(NOW(), INTERVAL 24 MONTH)
       AND (c.retention_hold_until IS NULL OR c.retention_hold_until < NOW())`;
const expiredActionsSql = `SELECT id, target_type, target_id, action_type
     FROM moderation_actions
     WHERE action_status = 'active' AND ends_at IS NOT NULL AND ends_at <= NOW()`;

const [contentRows] = await db.query(contentEligibilitySql);
const [historyRows] = await db.query(historyEligibilitySql);
const [expiredActions] = await db.query(expiredActionsSql);

console.log(JSON.stringify({
    mode: apply ? 'apply' : 'dry-run',
    caseContentEligible: contentRows.length,
    caseHistoryEligible: historyRows.length,
    moderationActionsExpired: expiredActions.length
}, null, 2));

if (!apply) {
    console.log('No data changed. Re-run with --apply after reviewing this dry-run.');
    await db.end();
    process.exit(0);
}

const pendingFileDeletion = [];
const connection = await db.getConnection();
try {
    await connection.beginTransaction();
    const [lockedContentRows] = await connection.query(`${contentEligibilitySql} FOR UPDATE`);
    const [lockedExpiredActions] = await connection.query(`${expiredActionsSql} FOR UPDATE`);

    for (const action of lockedExpiredActions) {
        await connection.query("UPDATE moderation_actions SET action_status = 'expired' WHERE id = ?", [action.id]);
    }

    if (lockedContentRows.length) {
        const contentIds = lockedContentRows.map((row) => row.id);
        const [attachments] = await connection.query(
            `SELECT id, storage_key FROM case_attachments
             WHERE case_id IN (?) AND storage_status <> 'deleted'
             FOR UPDATE`,
            [contentIds]
        );
        pendingFileDeletion.push(...attachments);
        await connection.query(
            `UPDATE case_attachments
             SET storage_status = 'pending_deletion', scan_next_attempt_at = NULL
             WHERE case_id IN (?) AND storage_status <> 'deleted'`,
            [contentIds]
        );
        await connection.query('DELETE FROM case_messages WHERE case_id IN (?)', [contentIds]);
        await connection.query('DELETE FROM case_internal_notes WHERE case_id IN (?)', [contentIds]);
        await connection.query('DELETE FROM case_evidence_snapshots WHERE case_id IN (?)', [contentIds]);
    }

    await connection.commit();
} catch (error) {
    await connection.rollback();
    throw error;
} finally {
    connection.release();
}

let deletedFiles = 0;
let failedFiles = 0;
for (const attachment of pendingFileDeletion) {
    try {
        await fs.rm(path.join(evidenceRoot, path.basename(attachment.storage_key)), { force: true });
        await db.query(
            `UPDATE case_attachments
             SET storage_status = 'deleted', deleted_at = NOW()
             WHERE id = ? AND storage_status = 'pending_deletion'`,
            [attachment.id]
        );
        deletedFiles += 1;
    } catch (error) {
        failedFiles += 1;
        console.error(`Unable to delete retained evidence file for attachment ${attachment.id}:`, error.message);
    }
}

let deletedCases = 0;
const historyConnection = await db.getConnection();
try {
    await historyConnection.beginTransaction();
    const [lockedHistoryRows] = await historyConnection.query(`${historyEligibilitySql} FOR UPDATE`);
    if (lockedHistoryRows.length) {
        const [result] = await historyConnection.query(
            `DELETE c FROM cases c
             WHERE c.id IN (?)
               AND NOT EXISTS (
                 SELECT 1 FROM case_attachments attachment
                 WHERE attachment.case_id = c.id AND attachment.storage_status <> 'deleted'
               )`,
            [lockedHistoryRows.map((row) => row.id)]
        );
        deletedCases = result.affectedRows;
    }
    await historyConnection.commit();
} catch (error) {
    await historyConnection.rollback();
    throw error;
} finally {
    historyConnection.release();
}

console.log(JSON.stringify({ deletedFiles, failedFiles, deletedCases }, null, 2));
console.log('Trust and Support retention completed.');
await db.end();
if (failedFiles > 0) process.exitCode = 1;
