import '../src/infrastructure/config/env.js';
import fs from 'fs/promises';
import path from 'path';
import { db } from '../src/infrastructure/database/mysql/mysqlConnection.js';

const evidenceRoot = path.join(process.cwd(), 'storage', 'private', 'case-evidence');
const [[invalidReferences], [invalidSubmissionKeys], [incompleteReports], [urgentOverdue], [unclassifiedStaff], [attachments], [deletedAttachments], [deliveryFailures], [scanFailures], [deniedEvidenceAccess]] = await Promise.all([
    db.query("SELECT COUNT(*) AS total FROM cases WHERE case_reference IS NULL OR case_reference NOT REGEXP '^UC-[0-9]{4}-[0-9]{6}$'"),
    db.query("SELECT COUNT(*) AS total FROM cases WHERE submission_key IS NOT NULL AND submission_key NOT REGEXP '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89aAbB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$'"),
    db.query(
        `SELECT COUNT(*) AS total
         FROM cases c
         WHERE c.case_type = 'report'
           AND (NOT EXISTS (SELECT 1 FROM case_subjects subject WHERE subject.case_id = c.id)
             OR NOT EXISTS (SELECT 1 FROM case_evidence_snapshots evidence WHERE evidence.case_id = c.id))`
    ),
    db.query(
        `SELECT COUNT(*) AS total FROM cases
         WHERE COALESCE(final_priority, suggested_priority) = 'urgent'
           AND due_at < NOW()
           AND internal_status NOT IN ('resolved', 'closed', 'withdrawn')`
    ),
    db.query("SELECT COUNT(*) AS total FROM users WHERE role = 'admin' AND staff_role IS NULL"),
    db.query("SELECT storage_key FROM case_attachments WHERE storage_status <> 'deleted'"),
    db.query("SELECT storage_key FROM case_attachments WHERE storage_status = 'deleted'"),
    db.query("SELECT COUNT(*) AS total FROM notification_deliveries WHERE delivery_status = 'dead_letter'"),
    db.query("SELECT COUNT(*) AS total FROM case_attachments WHERE storage_status = 'quarantined' AND scan_attempt_count >= 5"),
    db.query("SELECT COUNT(*) AS total FROM case_events WHERE event_type = 'evidence_access_denied' AND created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)")
]);

let missingAttachmentFiles = 0;
for (const attachment of attachments) {
    try {
        await fs.access(path.join(evidenceRoot, path.basename(attachment.storage_key)));
    } catch {
        missingAttachmentFiles += 1;
    }
}

let deletedAttachmentFilesPresent = 0;
for (const attachment of deletedAttachments) {
    try {
        await fs.access(path.join(evidenceRoot, path.basename(attachment.storage_key)));
        deletedAttachmentFilesPresent += 1;
    } catch {
        // Expected: deleted attachment metadata remains for audit, but the file does not.
    }
}

const report = {
    checkedAt: new Date().toISOString(),
    integrity: {
        invalidReferences: Number(invalidReferences[0].total || 0),
        invalidSubmissionKeys: Number(invalidSubmissionKeys[0].total || 0),
        incompleteReports: Number(incompleteReports[0].total || 0),
        unclassifiedStaff: Number(unclassifiedStaff[0].total || 0),
        missingAttachmentFiles,
        deletedAttachmentFilesPresent
    },
    operations: {
        urgentOverdue: Number(urgentOverdue[0].total || 0),
        deadLetterNotifications: Number(deliveryFailures[0].total || 0),
        evidenceScanFailures: Number(scanFailures[0].total || 0),
        deniedEvidenceAccessLast24Hours: Number(deniedEvidenceAccess[0].total || 0)
    }
};

console.log(JSON.stringify(report, null, 2));
await db.end();

if (Object.values(report.integrity).some((total) => total > 0)) {
    process.exitCode = 1;
}
