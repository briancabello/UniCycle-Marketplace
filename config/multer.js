import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../public/uploads/listings');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
    console.log('Created upload directory:', uploadDir);
}

// --- STORAGE CONFIGURATION ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = `${req.session.userId}-${Date.now()}`;     // Generate unique filename: userId-timestamp-originalname
        const ext = path.extname(file.originalname).toLowerCase();
        const safeName = file.originalname
            .replace(/\.[^/.]+$/, '')       // Remove extension
            .replace(/[^a-zA-Z0-9]/g, '_')  // Replace special chars
            .slice(0, 20);                  // Limit length
        cb(null, `${uniqueSuffix}-${safeName}${ext}`);
    }
});

// --- FILE FILTER ---
const fileFilter = (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed.'), false);
    }
};

// --- UPLOAD MIDDLEWARE ---
export const uploadListingImages = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024,  // 5MB max per file
        files: 5                    // Maximum 5 images per listing
    }
});

// --- ERROR HANDLER MIDDLEWARE ---
export const handleUploadError = (err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            req.flash('error_msg', 'File too large. Maximum size is 5MB.');
        } else if (err.code === 'LIMIT_FILE_COUNT') {
            req.flash('error_msg', 'Too many files. Maximum is 5 images.');
        } else {
            req.flash('error_msg', `Upload error: ${err.message}`);
        }
        return res.redirect('back');
    } else if (err) {
        req.flash('error_msg', err.message);
        return res.redirect('back');
    }
    next();
};
