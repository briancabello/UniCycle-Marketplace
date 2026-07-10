import crypto from 'crypto';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { MAX_LISTING_IMAGES } from '../../domain/listings/listingRules.js';

const IMAGE_MIME_TYPES_BY_EXTENSION = new Map([
    ['.jpg', new Set(['image/jpeg', 'image/jpg'])],
    ['.jpeg', new Set(['image/jpeg', 'image/jpg'])],
    ['.png', new Set(['image/png'])],
    ['.webp', new Set(['image/webp'])]
]);

const JPEG_SIGNATURE = Buffer.from([0xff, 0xd8, 0xff]);
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const RIFF_SIGNATURE = Buffer.from('RIFF');
const WEBP_SIGNATURE = Buffer.from('WEBP');

const getNormalizedExtension = (filename = '') => path.extname(filename).toLowerCase();

export const isAllowedImageMetadata = ({ originalname = '', mimetype = '' } = {}) => {
    const extension = getNormalizedExtension(originalname);
    const allowedMimeTypes = IMAGE_MIME_TYPES_BY_EXTENSION.get(extension);
    return Boolean(allowedMimeTypes?.has(mimetype.toLowerCase()));
};

export const matchesImageSignature = (buffer, extension) => {
    if (!Buffer.isBuffer(buffer)) return false;

    const normalizedExtension = extension.toLowerCase();
    if (normalizedExtension === '.jpg' || normalizedExtension === '.jpeg') {
        return buffer.length >= JPEG_SIGNATURE.length &&
            buffer.subarray(0, JPEG_SIGNATURE.length).equals(JPEG_SIGNATURE);
    }

    if (normalizedExtension === '.png') {
        return buffer.length >= PNG_SIGNATURE.length &&
            buffer.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE);
    }

    if (normalizedExtension === '.webp') {
        return buffer.length >= 12 &&
            buffer.subarray(0, 4).equals(RIFF_SIGNATURE) &&
            buffer.subarray(8, 12).equals(WEBP_SIGNATURE);
    }

    return false;
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadDir = path.join(__dirname, '../../../public/uploads/listings');
const stagingDir = path.join(__dirname, '../../../.tmp/uploads/listings');

[uploadDir, stagingDir].forEach((directory) => {
    if (!fs.existsSync(directory)) {
        fs.mkdirSync(directory, { recursive: true });
    }
});

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, stagingDir);
    },
    filename: (req, file, cb) => {
        // A 16-byte (128-bit) random hash makes every stored filename unique, so
        // two uploads with the same original name (even in the same millisecond)
        // can never collide or overwrite each other. userId + timestamp are kept
        // only as a human-readable prefix for traceability.
        const rawExt = path.extname(file.originalname).toLowerCase();
        if (!IMAGE_MIME_TYPES_BY_EXTENSION.has(rawExt)) {
            return cb(new Error('Invalid file extension. Only JPG, JPEG, PNG, and WebP images are allowed.'));
        }
        const hash = crypto.randomBytes(16).toString('hex');
        cb(null, `${req.session.userId}-${Date.now()}-${hash}${rawExt}`);
    }
});

const fileFilter = (req, file, cb) => {
    if (!isAllowedImageMetadata(file)) {
        return cb(new Error(
            'Invalid image type. The file extension must match a JPG, JPEG, PNG, or WebP image.'
        ), false);
    }

    cb(null, true);
};

export const uploadListingImages = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: MAX_LISTING_IMAGES
    }
});

const readSignatureBytes = async (filePath) => {
    const fileHandle = await fs.promises.open(filePath, 'r');
    try {
        const buffer = Buffer.alloc(12);
        const { bytesRead } = await fileHandle.read(buffer, 0, buffer.length, 0);
        return buffer.subarray(0, bytesRead);
    } finally {
        await fileHandle.close();
    }
};

const removeUploadedBatch = async (files) => {
    await Promise.allSettled(files.map((file) => fs.promises.unlink(file.path)));
};

export const validateAndPromoteUploadedImages = async (files, destinationDirectory = uploadDir) => {
    let validationError = null;

    try {
        for (const file of files) {
            const signature = await readSignatureBytes(file.path);
            const extension = getNormalizedExtension(file.filename || file.originalname);

            if (!matchesImageSignature(signature, extension)) {
                validationError = new Error(
                    'Invalid image content. One or more files do not match their JPG, JPEG, PNG, or WebP extension.'
                );
                break;
            }
        }
    } catch {
        validationError = new Error('Unable to validate the uploaded images. Please try again.');
    }

    if (validationError) {
        await removeUploadedBatch(files);
        throw validationError;
    }

    try {
        await fs.promises.mkdir(destinationDirectory, { recursive: true });

        for (const file of files) {
            const publicPath = path.join(destinationDirectory, path.basename(file.filename));
            await fs.promises.rename(file.path, publicPath);
            file.destination = destinationDirectory;
            file.path = publicPath;
        }
    } catch {
        await removeUploadedBatch(files);
        throw new Error('Unable to store the validated images. Please try again.');
    }
};

export const validateUploadedImageSignatures = async (req, res, next) => {
    const files = Array.isArray(req.files) ? req.files : [];
    if (files.length === 0) return next();

    try {
        await validateAndPromoteUploadedImages(files);
        next();
    } catch (error) {
        req.files = [];
        next(error);
    }
};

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
