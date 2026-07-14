import assert from 'node:assert/strict';
import test from 'node:test';
import { detectCaseEvidenceSignature } from '../../src/infrastructure/storage/localCaseEvidenceStorage.js';

test('private case evidence validates JPG, PNG, and WebP by binary signature', () => {
    assert.equal(detectCaseEvidenceSignature(Buffer.from([0xff, 0xd8, 0xff, 0xe0])).signatureType, 'jpg');
    assert.equal(detectCaseEvidenceSignature(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])).signatureType, 'png');
    assert.equal(detectCaseEvidenceSignature(Buffer.from('RIFF0000WEBP')).signatureType, 'webp');
});

test('private case evidence recognizes quarantinable PDFs and rejects invalid signatures', () => {
    assert.equal(detectCaseEvidenceSignature(Buffer.from('%PDF-1.7')).signatureType, 'pdf');
    assert.equal(detectCaseEvidenceSignature(Buffer.from('<script>alert(1)</script>')), null);
    assert.equal(detectCaseEvidenceSignature(Buffer.alloc(0)), null);
});
