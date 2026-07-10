import assert from 'node:assert/strict';
import test from 'node:test';
import { isSafeNotificationRedirect } from '../../src/interfaces/web/controllers/notificationController.js';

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
