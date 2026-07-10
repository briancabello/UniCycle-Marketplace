import crypto from 'crypto';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { MAX_LISTING_IMAGES } from '../../domain/listings/listingRules.js';

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadDir = path.join(__dirname, '../../../public/uploads/listings');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        // A 16-byte (128-bit) random hash makes every stored filename unique, so
        // two uploads with the same original name (even in the same millisecond)
        // can never collide or overwrite each other. userId + timestamp are kept
        // only as a human-readable prefix for traceability.
        const rawExt = path.extname(file.originalname).toLowerCase();
        const ext = ALLOWED_EXTENSIONS.has(rawExt) ? rawExt : '.jpg';
        const hash = crypto.randomBytes(16).toString('hex');
        cb(null, `${req.session.userId}-${Date.now()}-${hash}${ext}`);
    }
});

const fileFilter = (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed.'), false);
    }
};

export const uploadListingImages = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: MAX_LISTING_IMAGES
    }
});

export const handleUploadError = (err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            req.flash('error_msg', 'File too large. Maximum size is 5MB.');
        } else if (err.code === 'LIMIT_FILE_COUNT') {
            req.flash('error_msg', `Too many files. Maximum is ${MAX_LISTING_IMAGES} images.`);
        } else {
            req.flash('error_msg', `Upload error: ${err.message}`);
        }
        return res.redirect('back');
    }

    if (err) {
        req.flash('error_msg', err.message);
        return res.redirect('back');
    }

    next();
};
