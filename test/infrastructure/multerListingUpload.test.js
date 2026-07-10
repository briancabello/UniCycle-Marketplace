import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
    isAllowedImageMetadata,
    matchesImageSignature,
    validateAndPromoteUploadedImages,
    validateUploadedImageSignatures
} from '../../src/infrastructure/storage/multerListingUpload.js';

test('image metadata validation requires an allowed matching extension and MIME type', () => {
    assert.equal(isAllowedImageMetadata({ originalname: 'desk.JPG', mimetype: 'image/jpeg' }), true);
    assert.equal(isAllowedImageMetadata({ originalname: 'desk.jpeg', mimetype: 'image/jpg' }), true);
    assert.equal(isAllowedImageMetadata({ originalname: 'desk.png', mimetype: 'image/png' }), true);
    assert.equal(isAllowedImageMetadata({ originalname: 'desk.webp', mimetype: 'image/webp' }), true);

    assert.equal(isAllowedImageMetadata({ originalname: 'desk.exe', mimetype: 'image/jpeg' }), false);
    assert.equal(isAllowedImageMetadata({ originalname: 'desk.png', mimetype: 'image/jpeg' }), false);
    assert.equal(isAllowedImageMetadata({ originalname: 'desk', mimetype: 'image/png' }), false);
    assert.equal(isAllowedImageMetadata({ originalname: 'desk.svg', mimetype: 'image/svg+xml' }), false);
});

test('image signature validation recognizes JPEG, PNG, and WebP headers', () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const webp = Buffer.from('RIFF1234WEBP');
    const spoofed = Buffer.from('<html>not an image</html>');

    assert.equal(matchesImageSignature(jpeg, '.jpg'), true);
    assert.equal(matchesImageSignature(jpeg, '.jpeg'), true);
    assert.equal(matchesImageSignature(png, '.png'), true);
    assert.equal(matchesImageSignature(webp, '.webp'), true);
    assert.equal(matchesImageSignature(spoofed, '.jpg'), false);
    assert.equal(matchesImageSignature(png, '.jpg'), false);
});

test('signature middleware removes the entire upload batch when one file is spoofed', async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'unicycle-upload-'));
    const validPath = path.join(tempDir, 'valid.png');
    const invalidPath = path.join(tempDir, 'spoofed.jpg');

    try {
        await fs.writeFile(validPath, Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
        await fs.writeFile(invalidPath, Buffer.from('<script>alert(1)</script>'));

        const req = {
            files: [
                { path: validPath, filename: 'valid.png' },
                { path: invalidPath, filename: 'spoofed.jpg' }
            ]
        };
        let receivedError = null;

        await validateUploadedImageSignatures(req, {}, (error) => {
            receivedError = error || null;
        });

        assert.match(receivedError.message, /Invalid image content/);
        assert.deepEqual(req.files, []);
        await assert.rejects(() => fs.access(validPath));
        await assert.rejects(() => fs.access(invalidPath));
    } finally {
        await fs.rm(tempDir, { recursive: true, force: true });
    }
});

test('validated images are promoted from staging into the public destination', async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'unicycle-upload-'));
    const stagingDir = path.join(tempDir, 'staging');
    const publicDir = path.join(tempDir, 'public');
    const stagedPath = path.join(stagingDir, 'valid.webp');

    try {
        await fs.mkdir(stagingDir, { recursive: true });
        await fs.writeFile(stagedPath, Buffer.from('RIFF1234WEBP'));
        const files = [{
            path: stagedPath,
            destination: stagingDir,
            filename: 'valid.webp'
        }];

        await validateAndPromoteUploadedImages(files, publicDir);

        const publicPath = path.join(publicDir, 'valid.webp');
        assert.equal(files[0].path, publicPath);
        assert.equal(files[0].destination, publicDir);
        await fs.access(publicPath);
        await assert.rejects(() => fs.access(stagedPath));
    } finally {
        await fs.rm(tempDir, { recursive: true, force: true });
    }
});
