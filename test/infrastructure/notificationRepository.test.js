import assert from 'node:assert/strict';
import test from 'node:test';
import { createNotificationRepository } from '../../src/infrastructure/database/mysql/repositories/notificationRepository.js';

test('createForUsers queues neutral email deliveries for case notifications', async () => {
    const queries = [];
    const repository = createNotificationRepository({
        async query(sql, params) {
            queries.push([sql, params]);
            if (sql.includes('INSERT INTO notifications')) return [{ insertId: 40 }];
            if (sql.includes('SELECT id, email')) {
                return [[
                    { id: 7, email: 'student7@example.edu' },
                    { id: 9, email: 'student9@example.edu' }
                ]];
            }
            return [{ affectedRows: 2 }];
        }
    });

    const notifications = await repository.createForUsers({
        userIds: [7, 9, 7],
        type: 'case_reply',
        targetType: 'case',
        targetId: 12,
        message: 'A case has an update.'
    });

    assert.deepEqual(notifications.map((notification) => notification.id), [40, 41]);
    assert.equal(queries.length, 3);
    assert.match(queries[2][0], /INSERT IGNORE INTO notification_deliveries/);
    assert.deepEqual(queries[2][1], [[
        [40, 'student7@example.edu'],
        [41, 'student9@example.edu']
    ]]);
});

test('createForUsers does not queue email delivery for marketplace thread notifications', async () => {
    const queries = [];
    const repository = createNotificationRepository({
        async query(sql, params) {
            queries.push([sql, params]);
            return [{ insertId: 55 }];
        }
    });

    await repository.createForUsers({
        userIds: [7],
        type: 'message',
        targetType: 'thread',
        targetId: 3,
        message: 'New message.'
    });

    assert.equal(queries.length, 1);
});

test('markThreadReadForUser clears every unread notification for that thread and user', async () => {
    let capturedQuery = '';
    let capturedParams = [];
    const repository = createNotificationRepository({
        async query(sql, params) {
            capturedQuery = sql;
            capturedParams = params;
            return [{ affectedRows: 3 }];
        }
    });

    await repository.markThreadReadForUser(7, 12);

    assert.match(capturedQuery, /target_type = 'thread'/);
    assert.match(capturedQuery, /read_at IS NULL/);
    assert.deepEqual(capturedParams, [7, 12]);
});

test('markLatestThreadUnreadForUser reopens only the newest matching notification', async () => {
    let capturedQuery = '';
    let capturedParams = [];
    const repository = createNotificationRepository({
        async query(sql, params) {
            capturedQuery = sql;
            capturedParams = params;
            return [{ affectedRows: 1 }];
        }
    });

    const updated = await repository.markLatestThreadUnreadForUser(7, 12);

    assert.equal(updated, true);
    assert.match(capturedQuery, /ORDER BY created_at DESC, id DESC/);
    assert.deepEqual(capturedParams, [7, 12]);
});
