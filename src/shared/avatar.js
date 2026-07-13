export const DEFAULT_AVATAR_PATH = '/img/default-avatar.png';

export const hasCustomAvatar = (avatarPath) => Boolean(
    avatarPath && avatarPath !== DEFAULT_AVATAR_PATH
);
