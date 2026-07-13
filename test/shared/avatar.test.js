import assert from 'node:assert/strict';
import test from 'node:test';
import {
    getAvatarInitials,
    getAvatarPresentation
} from '../../src/shared/avatar.js';

test('getAvatarInitials uses the first and last valid name parts', () => {
    assert.equal(getAvatarInitials('Brian Cabello'), 'BC');
    assert.equal(getAvatarInitials('  Brian   de Cabello  '), 'BC');
    assert.equal(getAvatarInitials('brian'), 'B');
    assert.equal(getAvatarInitials('élodie durand'), 'ÉD');
});

test('getAvatarInitials returns no initials when the name has no letters', () => {
    assert.equal(getAvatarInitials(''), '');
    assert.equal(getAvatarInitials('--- 123'), '');
    assert.equal(getAvatarInitials(null), '');
});

test('getAvatarPresentation keeps an uploaded photo as the first priority', () => {
    const avatar = getAvatarPresentation({
        avatarPath: '/uploads/avatars/brian.jpg',
        name: 'Brian Cabello',
        userId: 42,
        hasImage: false
    });

    assert.equal(avatar.hasImage, true);
    assert.equal(avatar.initials, 'BC');
    assert.equal(avatar.useIcon, false);
});

test('getAvatarPresentation generates a stable palette tone from user identity', () => {
    const first = getAvatarPresentation({ name: 'Brian Cabello', userId: 42 });
    const second = getAvatarPresentation({ name: 'Changed Display Name', userId: 42 });
    const nameOnlyFirst = getAvatarPresentation({ name: 'Brian Cabello' });
    const nameOnlySecond = getAvatarPresentation({ name: '  BRIAN   CABELLO  ' });

    assert.equal(first.toneClass, second.toneClass);
    assert.equal(nameOnlyFirst.toneClass, nameOnlySecond.toneClass);
    assert.match(first.toneClass, /^user-avatar-fallback--tone-[0-3]$/);
});

test('getAvatarPresentation uses the person icon only without a valid name', () => {
    const avatar = getAvatarPresentation({ name: '--- 123', userId: 42 });

    assert.equal(avatar.initials, '');
    assert.equal(avatar.toneClass, '');
    assert.equal(avatar.useIcon, true);
});
