import fs from 'node:fs/promises';
import path from 'node:path';
import { DEFAULT_AVATAR_PATH, hasCustomAvatar } from '../../shared/avatar.js';

const avatarRoot = path.resolve(process.cwd(), 'public/uploads/avatars');

const resolveManagedAvatar = (avatarPath) => {
    if (!hasCustomAvatar(avatarPath) || !avatarPath.startsWith('/uploads/avatars/')) return null;

    const resolvedPath = path.resolve(process.cwd(), 'public', avatarPath.replace(/^\/+/, ''));
    if (!resolvedPath.startsWith(`${avatarRoot}${path.sep}`)) return null;
    return resolvedPath;
};

const removeFile = async (filePath) => {
    if (!filePath) return false;
    try {
        await fs.unlink(filePath);
        return true;
    } catch {
        // File cleanup is best-effort after the database path has changed.
        return false;
    }
};

export const localAvatarStorage = {
    defaultAvatarPath: DEFAULT_AVATAR_PATH,

    toPublicPath(file) {
        return file?.filename ? `/uploads/avatars/${file.filename}` : null;
    },

    async removeUploadedFile(file) {
        await removeFile(file?.path);
    },

    async removeStoredAvatar(avatarPath) {
        await removeFile(resolveManagedAvatar(avatarPath));
    }
};
