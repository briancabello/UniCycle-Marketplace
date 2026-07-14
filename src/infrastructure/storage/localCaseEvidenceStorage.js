import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';

const evidenceRoot = path.join(process.cwd(), 'storage', 'private', 'case-evidence');

export const detectCaseEvidenceSignature = (buffer) => {
    if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
        return { signatureType: 'jpg', mimeType: 'image/jpeg', extension: '.jpg' };
    }
    if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
        return { signatureType: 'png', mimeType: 'image/png', extension: '.png' };
    }
    if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
        return { signatureType: 'webp', mimeType: 'image/webp', extension: '.webp' };
    }
    if (buffer.length >= 5 && buffer.toString('ascii', 0, 5) === '%PDF-') {
        return { signatureType: 'pdf', mimeType: 'application/pdf', extension: '.pdf' };
    }
    return null;
};

export const localCaseEvidenceStorage = {
    async store(file) {
        const signature = detectCaseEvidenceSignature(file?.buffer || Buffer.alloc(0));
        if (!signature) {
            const error = new Error('Evidence must be a valid JPG, PNG, WebP, or PDF file.');
            error.code = 'INVALID_EVIDENCE_SIGNATURE';
            throw error;
        }

        await fs.mkdir(evidenceRoot, { recursive: true, mode: 0o700 });
        const storageKey = `${crypto.randomUUID()}${signature.extension}`;
        const absolutePath = path.join(evidenceRoot, storageKey);
        await fs.writeFile(absolutePath, file.buffer, { mode: 0o600, flag: 'wx' });
        return {
            storageKey,
            originalFilename: path.basename(file.originalname || `evidence${signature.extension}`),
            mimeType: signature.mimeType,
            signatureType: signature.signatureType,
            byteSize: file.size,
            storageStatus: signature.signatureType === 'pdf' ? 'quarantined' : 'active'
        };
    },

    async storeImage(file) {
        return this.store(file);
    },

    resolve(storageKey) {
        const safeKey = path.basename(storageKey || '');
        if (!safeKey || safeKey !== storageKey) return null;
        return path.join(evidenceRoot, safeKey);
    },

    async remove(storageKey) {
        const absolutePath = this.resolve(storageKey);
        if (!absolutePath) return;
        await fs.rm(absolutePath, { force: true });
    }
};
