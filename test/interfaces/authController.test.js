import assert from 'node:assert/strict';
import test from 'node:test';
import { isSafeRedirect } from '../../src/interfaces/web/controllers/authController.js';

test('auth redirects accept internal application paths', () => {
    assert.equal(isSafeRedirect('/dashboard'), true);
    assert.equal(isSafeRedirect('/listings/123-slug'), true);
    assert.equal(isSafeRedirect('/dashboard/messages/start/123'), true);
    assert.equal(isSafeRedirect('/dashboard/messages?thread=456'), true);
});

test('auth redirects reject protocol-relative and external URLs', () => {
    assert.equal(isSafeRedirect('//attacker.example'), false);
    assert.equal(isSafeRedirect('/\\attacker.example'), false);
    assert.equal(isSafeRedirect('https://attacker.example'), false);
    assert.equal(isSafeRedirect('dashboard'), false);
});
