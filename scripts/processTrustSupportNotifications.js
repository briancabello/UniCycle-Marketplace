import '../src/infrastructure/config/env.js';
import { db } from '../src/infrastructure/database/mysql/mysqlConnection.js';
import { smtpMailer } from '../src/infrastructure/mail/smtpMailer.js';

const baseUrl = (process.env.APP_BASE_URL || `http://localhost:${process.env.PORT || 3002}`).replace(/\/$/, '');
const [deliveries] = await db.query(
    `SELECT delivery.id, delivery.recipient, delivery.attempt_count,
            notification.type, notification.target_type, notification.target_id,
            recipient_user.role AS recipient_role,
            target_case.case_type
     FROM notification_deliveries delivery
     INNER JOIN notifications notification ON notification.id = delivery.notification_id
     INNER JOIN users recipient_user ON recipient_user.id = notification.user_id
     LEFT JOIN cases target_case
       ON notification.target_type = 'case' AND target_case.id = notification.target_id
     WHERE (
        (delivery.delivery_status IN ('pending', 'failed') AND delivery.next_attempt_at <= NOW())
        OR (delivery.delivery_status = 'processing' AND delivery.updated_at < DATE_SUB(NOW(), INTERVAL 10 MINUTE))
     )
     ORDER BY delivery.created_at, delivery.id
     LIMIT 25`
);

const relativePathFor = (delivery) => {
    if (delivery.target_type === 'moderation_action') return `/support/actions/${delivery.target_id}`;
    if (delivery.recipient_role === 'admin') {
        if (delivery.case_type === 'report') return `/admin/reports?case=${delivery.target_id}`;
        if (delivery.case_type === 'appeal') return `/admin/appeals?case=${delivery.target_id}`;
        return `/admin/support?case=${delivery.target_id}`;
    }
    return `/support/cases/${delivery.target_id}`;
};

let sent = 0;
let failed = 0;
let processed = 0;
for (const delivery of deliveries) {
    const [claim] = await db.query(
        `UPDATE notification_deliveries
         SET delivery_status = 'processing'
         WHERE id = ?
           AND (
             (delivery_status IN ('pending', 'failed') AND next_attempt_at <= NOW())
             OR (delivery_status = 'processing' AND updated_at < DATE_SUB(NOW(), INTERVAL 10 MINUTE))
           )`,
        [delivery.id]
    );
    if (claim.affectedRows === 0) continue;
    processed += 1;
    try {
        await smtpMailer.sendTrustSupportEmail(delivery.recipient, `${baseUrl}${relativePathFor(delivery)}`);
        await db.query(
            `UPDATE notification_deliveries
             SET delivery_status = 'sent', attempt_count = attempt_count + 1,
                 sent_at = NOW(), last_error = ''
             WHERE id = ?`,
            [delivery.id]
        );
        sent += 1;
    } catch (error) {
        const attempts = Number(delivery.attempt_count || 0) + 1;
        const status = attempts >= 5 ? 'dead_letter' : 'failed';
        const delayMinutes = Math.min(60, 2 ** attempts);
        await db.query(
            `UPDATE notification_deliveries
             SET delivery_status = ?, attempt_count = ?,
                 next_attempt_at = DATE_ADD(NOW(), INTERVAL ? MINUTE),
                 last_error = ?
             WHERE id = ?`,
            [status, attempts, delayMinutes, String(error.message || error).slice(0, 500), delivery.id]
        );
        failed += 1;
    }
}

console.log(JSON.stringify({ processed, sent, failed }, null, 2));
await db.end();
