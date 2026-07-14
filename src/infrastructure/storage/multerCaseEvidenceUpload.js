import multer from 'multer';
import { CASE_POLICY_LIMITS } from '../../domain/cases/caseRules.js';

export const uploadCaseEvidence = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: CASE_POLICY_LIMITS.MAX_PRIVATE_ATTACHMENT_BYTES,
        files: 1
    },
    fileFilter(req, file, callback) {
        const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
        if (!allowed.includes(file.mimetype)) {
            return callback(new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname));
        }
        return callback(null, true);
    }
});
