import assert from 'node:assert/strict';
import test from 'node:test';
import { createMessagingRepository } from '../../src/infrastructure/database/mysql/repositories/messagingRepository.js';

test('empty threads remain hidden from sellers until a message exists', async () => {
    let capturedQuery = '';
    let capturedParams = [];
    const repository = createMessagingRepository({
        async query(sql, params) {
            capturedQuery = sql;
            capturedParams = params;
            return [[]];
        }
    });

    await repository.listThreadsForUser(9);

    assert.match(capturedQuery, /mt\.buyer_id = \?/);
    assert.match(capturedQuery, /mt\.seller_id = \? AND last_msg\.id IS NOT NULL/);
    assert.match(capturedQuery, /hidden\.user_id IS NULL/);
    assert.match(capturedQuery, /message_thread_pins/);
    assert.match(capturedQuery, /li\.is_approved = TRUE/);
    assert.match(capturedQuery, /li\.is_pending = FALSE/);
    assert.match(capturedQuery, /ORDER BY is_pinned DESC/);
    assert.deepEqual(capturedParams, [9, 9, 9, 9, 9]);
});

test('thread pins can be stored and removed per user', async () => {
    const queries = [];
    const repository = createMessagingRepository({
        async query(sql, params) {
            queries.push({ sql, params });
            return [{}];
        }
    });

    await repository.setThreadPinned(12, 7, true);
    await repository.setThreadPinned(12, 7, false);

    assert.match(queries[0].sql, /INSERT INTO message_thread_pins/);
    assert.deepEqual(queries[0].params, [12, 7]);
    assert.match(queries[1].sql, /DELETE FROM message_thread_pins/);
    assert.deepEqual(queries[1].params, [12, 7]);
});

test('markThreadUnread reopens only the latest message received by that user', async () => {
    let capturedQuery = '';
    let capturedParams = [];
    const repository = createMessagingRepository({
        async query(sql, params) {
            capturedQuery = sql;
            capturedParams = params;
            return [{ affectedRows: 1 }];
        }
    });

    const updated = await repository.markThreadUnread(12, 7);

    assert.equal(updated, true);
    assert.match(capturedQuery, /recipient_id = \?/);
    assert.match(capturedQuery, /ORDER BY created_at DESC, id DESC/);
    assert.deepEqual(capturedParams, [12, 7]);
});

test('new threads have no last-message timestamp before the first message', async () => {
    const queries = [];
    const repository = createMessagingRepository({
        async query(sql, params) {
            queries.push({ sql, params });
            return queries.length === 1 ? [{ insertId: 12 }] : [[{ id: 12 }]];
        }
    });

    await repository.findOrCreateThread({ listingId: 3, buyerId: 7, sellerId: 9 });

    assert.match(queries[0].sql, /VALUES \(\?, \?, \?, 'Open', NULL\)/);
    assert.deepEqual(queries[0].params, [3, 7, 9]);
});

test('thread visibility can be hidden and restored per user', async () => {
    const queries = [];
    const repository = createMessagingRepository({
        async query(sql, params) {
            queries.push({ sql, params });
            return [{}];
        }
    });

    await repository.hideThreadForUser(12, 7);
    await repository.restoreThreadForUser(12, 7);

    assert.match(queries[0].sql, /INSERT INTO message_thread_hides/);
    assert.deepEqual(queries[0].params, [12, 7]);
    assert.match(queries[1].sql, /DELETE FROM message_thread_hides/);
    assert.deepEqual(queries[1].params, [12, 7]);
});
