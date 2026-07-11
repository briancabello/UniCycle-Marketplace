import assert from 'node:assert/strict';
import test from 'node:test';
import {
    createNotificationController,
    isSafeNotificationRedirect
} from '../../src/interfaces/web/controllers/notificationController.js';

test('notification redirects accept internal application paths', () => {
    assert.equal(isSafeNotificationRedirect('/dashboard'), true);
    assert.equal(isSafeNotificationRedirect('/admin/approvals?tab=listings'), true);
});

test('notification redirects reject protocol-relative and external URLs', () => {
    assert.equal(isSafeNotificationRedirect('//attacker.example'), false);
    assert.equal(isSafeNotificationRedirect('/\\attacker.example'), false);
    assert.equal(isSafeNotificationRedirect('https://attacker.example'), false);
    assert.equal(isSafeNotificationRedirect('dashboard'), false);
});

test('markRead persists the user-scoped read state before redirecting to the notification target', async () => {
    const calls = [];
    const controller = createNotificationController({
        notificationUseCases: {
            async markRead(notificationId, userId) {
                calls.push({ notificationId, userId });
                return { ok: true };
            }
        }
    });
    const redirects = [];
    const req = {
        params: { id: '42' },
        session: { userId: 7 },
        body: { redirectTo: '/student/messages?thread=15' },
        get: () => null,
        flash: () => {}
    };
    const res = {
        redirect(target) {
            redirects.push(target);
        }
    };

    await controller.markRead(req, res);

    assert.deepEqual(calls, [{ notificationId: '42', userId: 7 }]);
    assert.deepEqual(redirects, ['/student/messages?thread=15']);
});
