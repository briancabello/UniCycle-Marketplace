import assert from 'node:assert/strict';
import test from 'node:test';
import { createListingUseCases } from '../../src/application/listings/listingUseCases.js';

const currentUser = {
    id: 7,
    role: 'student'
};

test('uploadListingImages removes newly uploaded files when the transaction fails', async () => {
    const removedFiles = [];
    const listingUseCases = createListingUseCases({
        listingRepository: {
            findById: async () => ({
                id: 10,
                ownerId: 7,
                status: 'Draft',
                images: []
            })
        },
        marketplaceReadRepository: {},
        listingImageStorage: {
            toListingImages: (files) => files.map((file) => ({
                path: `/uploads/listings/${file.filename}`,
                filename: file.filename
            })),
            removeUploadedFiles: (files) => {
                removedFiles.push(...files);
            }
        },
        unitOfWork: {
            run: async () => {
                throw new Error('insert failed');
            }
        }
    });

    await assert.rejects(
        () => listingUseCases.uploadListingImages(
            10,
            [{ filename: 'desk.png', path: '/tmp/desk.png' }],
            {},
            currentUser
        ),
        /insert failed/
    );

    assert.deepEqual(removedFiles, [{ filename: 'desk.png', path: '/tmp/desk.png' }]);
});

test('deleteListing deletes from the database before removing stored files', async () => {
    const events = [];
    const listingUseCases = createListingUseCases({
        listingRepository: {
            findById: async () => ({
                id: 10,
                ownerId: 7,
                status: 'Active',
                images: [{ path: '/uploads/listings/desk.png' }]
            })
        },
        marketplaceReadRepository: {},
        listingImageStorage: {
            removeListingImages: () => events.push('files-removed')
        },
        unitOfWork: {
            run: async (work) => {
                events.push('transaction-start');
                await work({
                    listingRepository: {
                        deleteById: async () => events.push('db-deleted')
                    }
                });
                events.push('transaction-commit');
            }
        }
    });

    const result = await listingUseCases.deleteListing(10, currentUser);

    assert.equal(result.ok, true);
    assert.deepEqual(events, [
        'transaction-start',
        'db-deleted',
        'transaction-commit',
        'files-removed'
    ]);
});
