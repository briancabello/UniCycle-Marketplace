import crypto from 'node:crypto';
import fs from 'node:fs';
import multer from 'multer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
    isAllowedImageMetadata,
    validateAndPromoteUploadedImages
} from './multerListingUpload.js';

export const MAX_AVATAR_FILE_SIZE = 2 * 1024 * 1024;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const avatarDirectory = path.join(__dirname, '../../../public/uploads/avatars');
const stagingDirectory = path.join(__dirname, '../../../.tmp/uploads/avatars');

[avatarDirectory, stagingDirectory].forEach((directory) => {
    if (!fs.existsSync(directory)) fs.mkdirSync(directory, { recursive: true });
});

const storage = multer.diskStorage({
    destination: (req, file, callback) => callback(null, stagingDirectory),
    filename: (req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();
        const hash = crypto.randomBytes(16).toString('hex');
        callback(null, `${req.session.userId}-${Date.now()}-${hash}${extension}`);
    }
});

export const uploadAvatarImage = multer({
    storage,
    fileFilter: (req, file, callback) => {
        if (!isAllowedImageMetadata(file)) {
            return callback(new Error(
                'Choose a JPG, JPEG, PNG, or WebP image whose extension matches its file type.'
            ), false);
        }
        callback(null, true);
    },
    limits: {
        fileSize: MAX_AVATAR_FILE_SIZE,
        files: 1
    }
});

export const validateUploadedAvatar = async (req, res, next) => {
    if (!req.file) return next();

    try {
        await validateAndPromoteUploadedImages([req.file], avatarDirectory);
        next();
    } catch (error) {
        req.file = null;
        next(error);
    }
};

export const handleAvatarUploadError = (error, req, res, next) => {
    if (!error) return next();

    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
        req.flash('error_msg', 'Profile photo must be 2MB or smaller.');
    } else if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_COUNT') {
        req.flash('error_msg', 'Upload one profile photo at a time.');
    } else {
        req.flash('error_msg', error.message || 'Unable to upload the profile photo.');
    }

    return res.redirect('/profile');
};
