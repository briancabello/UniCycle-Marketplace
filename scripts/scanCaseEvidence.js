import '../src/infrastructure/config/env.js';
import { execFile } from 'child_process';
import fs from 'fs/promises';
import path from 'path';
import { promisify } from 'util';
import { db } from '../src/infrastructure/database/mysql/mysqlConnection.js';

const run = promisify(execFile);
const scanner = process.env.CLAMDSCAN_PATH || 'clamdscan';
const evidenceRoot = path.join(process.cwd(), 'storage', 'private', 'case-evidence');
const inTransaction = async (work) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        await work(connection);
        await connection.commit();
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};
const [attachments] = await db.query(
    `SELECT id, case_id, storage_key, scan_attempt_count
     FROM case_attachments
     WHERE storage_status = 'quarantined'
       AND signature_type = 'pdf'
       AND scan_attempt_count < 5
       AND (scan_next_attempt_at IS NULL OR scan_next_attempt_at <= NOW())
     ORDER BY created_at, id
     LIMIT 20`
);

let activated = 0;
let rejected = 0;
let deferred = 0;
let processed = 0;
for (const attachment of attachments) {
    const [claim] = await db.query(
        `UPDATE case_attachments
         SET scan_next_attempt_at = DATE_ADD(NOW(), INTERVAL 5 MINUTE)
         WHERE id = ?
           AND storage_status = 'quarantined'
           AND scan_attempt_count < 5
           AND (scan_next_attempt_at IS NULL OR scan_next_attempt_at <= NOW())`,
        [attachment.id]
    );
    if (claim.affectedRows === 0) continue;
    processed += 1;

    const absolutePath = path.join(evidenceRoot, path.basename(attachment.storage_key));
    try {
        await run(scanner, ['--no-summary', absolutePath], { timeout: 120000 });
        await inTransaction(async (connection) => {
            await connection.query(
                `UPDATE case_attachments
                 SET storage_status = 'active', scanned_at = NOW(),
                     scan_attempt_count = scan_attempt_count + 1,
                     scan_next_attempt_at = NULL, scan_last_error = ''
                 WHERE id = ?`,
                [attachment.id]
            );
            await connection.query(
                `INSERT INTO case_events (case_id, event_type, target_type, target_id, after_data, reason)
                 VALUES (?, 'attachment_scan_passed', 'case_attachment', ?, JSON_OBJECT('scanner', 'clamdscan'), 'PDF malware scan passed.')`,
                [attachment.case_id, attachment.id]
            );
        });
        activated += 1;
    } catch (error) {
        const attempts = Number(attachment.scan_attempt_count || 0) + 1;
        if (Number(error.code) === 1) {
            await inTransaction(async (connection) => {
                await connection.query(
                    `UPDATE case_attachments
                     SET storage_status = 'deleted', deleted_at = NOW(), scanned_at = NOW(),
                         scan_attempt_count = ?, scan_next_attempt_at = NULL,
                         scan_last_error = 'Malware detected.'
                     WHERE id = ?`,
                    [attempts, attachment.id]
                );
                await connection.query(
                    `INSERT INTO case_events (case_id, event_type, target_type, target_id, reason)
                     VALUES (?, 'attachment_rejected', 'case_attachment', ?, 'Malware scanner rejected the PDF.')`,
                    [attachment.case_id, attachment.id]
                );
            });
            await fs.rm(absolutePath, { force: true });
            rejected += 1;
        } else {
            const delayMinutes = Math.min(60, 2 ** attempts);
            await db.query(
                `UPDATE case_attachments
                 SET scan_attempt_count = ?,
                     scan_next_attempt_at = DATE_ADD(NOW(), INTERVAL ? MINUTE),
                     scan_last_error = ?
                 WHERE id = ?`,
                [attempts, delayMinutes, String(error.message || error).slice(0, 500), attachment.id]
            );
            deferred += 1;
        }
    }
}

console.log(JSON.stringify({ processed, activated, rejected, deferred }, null, 2));
await db.end();
