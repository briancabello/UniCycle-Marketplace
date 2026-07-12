import assert from 'node:assert/strict';
import test from 'node:test';
import { createNotificationRepository } from '../../src/infrastructure/database/mysql/repositories/notificationRepository.js';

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
