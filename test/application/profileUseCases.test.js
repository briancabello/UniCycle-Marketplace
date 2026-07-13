import assert from 'node:assert/strict';
import test from 'node:test';
import { createProfileUseCases } from '../../src/application/profile/profileUseCases.js';

const createHarness = ({
    user = {
        id: 7,
        avatar: '/uploads/avatars/old-photo.jpg'
    },
    updateError = null
} = {}) => {
    const calls = [];
    const updatedUser = { ...user, avatar: '/uploads/avatars/new-photo.png' };
    const transactionalUserRepository = {
        async updateAvatar(userId, avatarPath) {
            calls.push(['updateAvatar', userId, avatarPath]);
            if (updateError) throw updateError;
            return { ...updatedUser, avatar: avatarPath };
        }
    };
    const avatarStorage = {
        defaultAvatarPath: '/img/default-avatar.png',
        toPublicPath: (file) => file?.filename ? `/uploads/avatars/${file.filename}` : null,
        async removeUploadedFile(file) {
            calls.push(['removeUploadedFile', file?.path]);
        },
        async removeStoredAvatar(avatarPath) {
            calls.push(['removeStoredAvatar', avatarPath]);
        }
    };
    const profileUseCases = createProfileUseCases({
        userRepository: {
            findById: async () => user
        },
        marketplaceReadRepository: {},
        avatarStorage,
        unitOfWork: {
            run: (work) => work({ userRepository: transactionalUserRepository })
        }
    });

    return { calls, profileUseCases };
};

test('getProfile returns account data without loading dashboard seller metrics', async () => {
    const { profileUseCases } = createHarness();

    const result = await profileUseCases.getProfile(7);

    assert.equal(result.ok, true);
    assert.equal(result.value.user.id, 7);
    assert.equal('stats' in result.value, false);
});

test('updateAvatar persists the new path before removing the previous managed avatar', async () => {
    const { calls, profileUseCases } = createHarness();
    const result = await profileUseCases.updateAvatar(7, {
        filename: 'new-photo.png',
        path: '/tmp/new-photo.png'
    });

    assert.equal(result.ok, true);
    assert.equal(result.value.user.avatar, '/uploads/avatars/new-photo.png');
    assert.deepEqual(calls, [
        ['updateAvatar', 7, '/uploads/avatars/new-photo.png'],
        ['removeStoredAvatar', '/uploads/avatars/old-photo.jpg']
    ]);
});

test('updateAvatar removes the newly stored file when persistence fails', async () => {
    const { calls, profileUseCases } = createHarness({ updateError: new Error('database unavailable') });

    await assert.rejects(() => profileUseCases.updateAvatar(7, {
        filename: 'new-photo.png',
        path: '/tmp/new-photo.png'
    }), /database unavailable/);

    assert.deepEqual(calls, [
        ['updateAvatar', 7, '/uploads/avatars/new-photo.png'],
        ['removeUploadedFile', '/tmp/new-photo.png']
    ]);
});

test('removeAvatar restores the default path before removing the custom file', async () => {
    const { calls, profileUseCases } = createHarness();
    const result = await profileUseCases.removeAvatar(7);

    assert.equal(result.ok, true);
    assert.equal(result.value.user.avatar, '/img/default-avatar.png');
    assert.deepEqual(calls, [
        ['updateAvatar', 7, '/img/default-avatar.png'],
        ['removeStoredAvatar', '/uploads/avatars/old-photo.jpg']
    ]);
});

test('removeAvatar is idempotent when the user already has the default avatar', async () => {
    const user = { id: 7, avatar: '/img/default-avatar.png' };
    const { calls, profileUseCases } = createHarness({ user });
    const result = await profileUseCases.removeAvatar(7);

    assert.equal(result.ok, true);
    assert.equal(result.value.user, user);
    assert.deepEqual(calls, []);
});

test('updateAvatar rejects an empty upload', async () => {
    const { calls, profileUseCases } = createHarness();
    const result = await profileUseCases.updateAvatar(7, null);

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'AVATAR_REQUIRED');
    assert.deepEqual(calls, []);
});
