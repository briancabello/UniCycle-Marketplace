import assert from 'node:assert/strict';
import test from 'node:test';
import { createListingUseCases } from '../../src/application/listings/listingUseCases.js';
import {
    NOTIFICATION_TARGET_TYPES,
    NOTIFICATION_TYPES
} from '../../src/domain/notifications/notificationRules.js';

const currentUser = {
    id: 7,
    role: 'student'
};

test('updateListing submits active student edits for review and notifies admins', async () => {
    const events = [];
    const listing = {
        id: 10,
        ownerId: 7,
        status: 'Active',
        title: 'Desk Lamp'
    };
    const command = {
        title: 'Desk Lamp with Bulb',
        description: 'Updated description',
        category: 3,
        price: { retail: 25, asking: 10 },
        condition: 'Good',
        meetupLocation: 'Library'
    };
    const listingUseCases = createListingUseCases({
        listingRepository: {
            findById: async () => listing
        },
        marketplaceReadRepository: {},
        listingImageStorage: {},
        unitOfWork: {
            run: (work) => work({
                listingRepository: {
                    submitPendingChanges: async (id, data) => {
                        events.push(['pending-update', id, data]);
                        return { ...listing, pendingStatus: 'Pending Review' };
                    }
                },
                userRepository: {
                    listActiveAdminIds: async () => [1, 2]
                },
                notificationRepository: {
                    createForUsers: async (data) => events.push(['notification', data])
                }
            })
        }
    });

    const result = await listingUseCases.updateListing(10, command, currentUser);

    assert.equal(result.ok, true);
    assert.equal(result.value.pendingReview, true);
    assert.deepEqual(events, [
        ['pending-update', 10, command],
        ['notification', {
            userIds: [1, 2],
            type: NOTIFICATION_TYPES.LISTING_UPDATE,
            actorId: 7,
            targetType: NOTIFICATION_TARGET_TYPES.LISTING,
            targetId: 10,
            message: 'Listing update for "Desk Lamp with Bulb" needs review.'
        }]
    ]);
});

test('uploadListingImages notifies admins when a draft enters review', async () => {
    const events = [];
    const listingUseCases = createListingUseCases({
        listingRepository: {
            findById: async () => ({
                id: 10,
                ownerId: 7,
                status: 'Draft',
                title: 'Desk Lamp',
                images: []
            })
        },
        marketplaceReadRepository: {},
        listingImageStorage: {
            toListingImages: (files) => files.map((file) => ({
                path: `/uploads/listings/${file.filename}`,
                filename: file.filename
            })),
            removeUploadedFiles: () => {}
        },
        unitOfWork: {
            run: (work) => work({
                listingRepository: {
                    addImages: async () => events.push('images-added'),
                    updateStatus: async () => events.push('status-pending')
                },
                userRepository: {
                    listActiveAdminIds: async () => [1]
                },
                notificationRepository: {
                    createForUsers: async (data) => events.push(data)
                }
            })
        }
    });

    const result = await listingUseCases.uploadListingImages(
        10,
        [{ filename: 'desk.png' }],
        {},
        currentUser
    );

    assert.equal(result.ok, true);
    assert.deepEqual(events, [
        'images-added',
        'status-pending',
        {
            userIds: [1],
            type: NOTIFICATION_TYPES.LISTING_PENDING,
            actorId: 7,
            targetType: NOTIFICATION_TARGET_TYPES.LISTING,
            targetId: 10,
            message: 'New listing "Desk Lamp" is awaiting review.'
        }
    ]);
});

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
