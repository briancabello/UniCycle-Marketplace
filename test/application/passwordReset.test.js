import assert from 'node:assert/strict';
import test from 'node:test';
import { createAuthUseCases } from '../../src/application/auth/authUseCases.js';

const buildDeps = (overrides = {}) => {
    const calls = { created: [], invalidated: [], markedUsed: [], emails: [], passwordUpdates: [] };
    const deps = {
        userRepository: {
            findByEmail: async () => null,
            findById: async () => null,
            ...overrides.userRepository
        },
        passwordHasher: { hash: async (p) => `hashed:${p}` },
        unitOfWork: {
            run: (work) => work({
                userRepository: {
                    updatePassword: async (id, hash) => calls.passwordUpdates.push({ id, hash })
                },
                passwordResetTokenRepository: {
                    markUsed: async (id) => calls.markedUsed.push(id)
                }
            })
        },
        passwordResetTokenRepository: {
            create: async (t) => calls.created.push(t),
            findValidByHash: async () => null,
            markUsed: async (id) => calls.markedUsed.push(id),
            invalidateForUser: async (id) => calls.invalidated.push(id),
            ...overrides.passwordResetTokenRepository
        },
        mailer: { sendPasswordResetEmail: async (to, url) => calls.emails.push({ to, url }) },
        appBaseUrl: 'http://localhost:3002'
    };
    return { deps, calls };
};

test('requestPasswordReset issues a hashed token and emails a link for a real account', async () => {
    const { deps, calls } = buildDeps({
        userRepository: { findByEmail: async () => ({ id: 7, email: 'a@b.edu', accountStatus: 'Active' }) }
    });
    const result = await createAuthUseCases(deps).requestPasswordReset({ email: 'A@B.edu' });

    assert.equal(result.ok, true);
    assert.equal(calls.invalidated[0], 7);              // old tokens killed first
    assert.equal(calls.created.length, 1);
    assert.equal(calls.created[0].userId, 7);
    assert.match(calls.created[0].tokenHash, /^[a-f0-9]{64}$/); // stored as SHA-256 hex
    assert.equal(calls.emails.length, 1);
    assert.match(calls.emails[0].url, /^http:\/\/localhost:3002\/reset-password\?token=[a-f0-9]{64}$/);
});

test('requestPasswordReset stays neutral (no token, no email) for an unknown email', async () => {
    const { deps, calls } = buildDeps();
    const result = await createAuthUseCases(deps).requestPasswordReset({ email: 'nobody@x.edu' });

    assert.equal(result.ok, true);
    assert.equal(calls.created.length, 0);
    assert.equal(calls.emails.length, 0);
});

test('requestPasswordReset does not issue a token for a blocked account', async () => {
    const { deps, calls } = buildDeps({
        userRepository: { findByEmail: async () => ({ id: 9, email: 'b@x.edu', accountStatus: 'Blocked' }) }
    });
    const result = await createAuthUseCases(deps).requestPasswordReset({ email: 'b@x.edu' });

    assert.equal(result.ok, true);
    assert.equal(calls.created.length, 0);
    assert.equal(calls.emails.length, 0);
});

test('resetPasswordWithToken rejects an invalid or expired token', async () => {
    const { deps } = buildDeps();
    const result = await createAuthUseCases(deps).resetPasswordWithToken({
        token: 'deadbeef', newPassword: 'abcd1234', confirmPassword: 'abcd1234'
    });

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'INVALID_TOKEN');
});

test('resetPasswordWithToken rejects mismatched passwords', async () => {
    const { deps } = buildDeps({
        passwordResetTokenRepository: { findValidByHash: async () => ({ id: 1, userId: 7 }) }
    });
    const result = await createAuthUseCases(deps).resetPasswordWithToken({
        token: 't', newPassword: 'abcd1234', confirmPassword: 'nope5678'
    });

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'PASSWORD_MISMATCH');
});

test('resetPasswordWithToken rejects a password shorter than 8 characters', async () => {
    const { deps } = buildDeps({
        passwordResetTokenRepository: { findValidByHash: async () => ({ id: 1, userId: 7 }) }
    });
    const result = await createAuthUseCases(deps).resetPasswordWithToken({
        token: 't', newPassword: 'short', confirmPassword: 'short'
    });

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'WEAK_PASSWORD');
});

test('resetPasswordWithToken updates the password and consumes the token', async () => {
    const { deps, calls } = buildDeps({
        passwordResetTokenRepository: { findValidByHash: async () => ({ id: 55, userId: 7 }) },
        userRepository: { findById: async () => ({ id: 7, email: 'a@b.edu', accountStatus: 'Active' }) }
    });
    const result = await createAuthUseCases(deps).resetPasswordWithToken({
        token: 't', newPassword: 'abcd1234', confirmPassword: 'abcd1234'
    });

    assert.equal(result.ok, true);
    assert.deepEqual(calls.passwordUpdates[0], { id: 7, hash: 'hashed:abcd1234' });
    assert.equal(calls.markedUsed[0], 55); // single-use: token consumed
});

test('validateResetToken passes for a live token and fails otherwise', async () => {
    const live = createAuthUseCases(buildDeps({
        passwordResetTokenRepository: { findValidByHash: async () => ({ id: 1, userId: 7 }) }
    }).deps);
    assert.equal((await live.validateResetToken('t')).ok, true);

    const dead = createAuthUseCases(buildDeps().deps);
    assert.equal((await dead.validateResetToken('t')).ok, false);
});
