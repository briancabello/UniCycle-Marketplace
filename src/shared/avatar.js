export const DEFAULT_AVATAR_PATH = '/img/default-avatar.png';

const AVATAR_TONE_COUNT = 4;

const normalizeName = (name) => typeof name === 'string'
    ? name.trim().replace(/\s+/g, ' ')
    : '';

const firstLetter = (value) => value.match(/\p{L}/u)?.[0] || '';

const hashIdentity = (value) => {
    let hash = 2166136261;

    for (const character of value) {
        hash ^= character.codePointAt(0);
        hash = Math.imul(hash, 16777619);
    }

    return hash >>> 0;
};

export const hasCustomAvatar = (avatarPath) => Boolean(
    avatarPath && avatarPath !== DEFAULT_AVATAR_PATH
);

export const getAvatarInitials = (name) => {
    const nameParts = normalizeName(name)
        .split(' ')
        .map(firstLetter)
        .filter(Boolean);

    if (!nameParts.length) return '';

    const initials = nameParts.length === 1
        ? nameParts[0]
        : `${nameParts[0]}${nameParts[nameParts.length - 1]}`;

    return Array.from(initials.toLocaleUpperCase()).slice(0, 2).join('');
};

export const getAvatarPresentation = ({
    avatarPath,
    name,
    userId
} = {}) => {
    const normalizedName = normalizeName(name);
    const initials = getAvatarInitials(normalizedName);
    const identitySeed = userId !== undefined && userId !== null && String(userId).trim()
        ? String(userId).trim()
        : normalizedName.toLocaleLowerCase();
    const toneIndex = identitySeed ? hashIdentity(identitySeed) % AVATAR_TONE_COUNT : 0;

    return {
        hasImage: hasCustomAvatar(avatarPath),
        initials,
        toneClass: initials ? `user-avatar-fallback--tone-${toneIndex}` : '',
        useIcon: !initials
    };
};
