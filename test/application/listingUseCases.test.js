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

const validListingCommand = (overrides = {}) => ({
    title: 'Desk Lamp',
    description: 'Warm LED desk lamp for a study space.',
    category: 3,
    price: { retail: 25, asking: 10 },
    isFree: false,
    condition: 'Good',
    meetupLocation: 'Library',
    ...overrides
});

test('createListing rejects a paid listing without a positive asking price before writing', async () => {
    let categoryLookupCalled = false;
    let createCalled = false;
    const listingUseCases = createListingUseCases({
        listingRepository: {
            findActiveCategoryById: async () => {
                categoryLookupCalled = true;
            },
            create: async () => {
                createCalled = true;
            }
        },
        marketplaceReadRepository: {},
        messagingRepository: {},
        listingImageStorage: {},
        unitOfWork: {}
    });

    const result = await listingUseCases.createListing(validListingCommand({
        price: { retail: 25, asking: null }
    }));

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'INVALID_LISTING');
    assert.equal(result.error.details.field, 'askingPrice');
    assert.equal(categoryLookupCalled, false);
    assert.equal(createCalled, false);
});

test('createListing accepts an explicitly free listing with a zero asking price', async () => {
    let persistedCommand = null;
    const listingUseCases = createListingUseCases({
        listingRepository: {
            findActiveCategoryById: async () => ({ id: 3 }),
            create: async (command) => {
                persistedCommand = command;
                return { id: 10, ...command };
            }
        },
        marketplaceReadRepository: {},
        messagingRepository: {},
        listingImageStorage: {},
        unitOfWork: {}
    });
    const command = validListingCommand({
        price: { retail: 0, asking: 0 },
        isFree: true
    });

    const result = await listingUseCases.createListing(command);

    assert.equal(result.ok, true);
    assert.equal(result.value.listing.price.asking, 0);
    assert.equal(persistedCommand, command);
});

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
            findById: async () => listing,
            findActiveCategoryById: async () => ({ id: 3 })
        },
        marketplaceReadRepository: {},
        messagingRepository: {},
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

test('updateListing refuses an unchanged student edit before writing or notifying', async () => {
    let unitOfWorkCalled = false;
    const listing = {
        id: 10,
        ownerId: 7,
        status: 'Active',
        title: 'Desk Lamp',
        description: 'Warm LED desk lamp.',
        category: { id: 3, name: 'Dorm & Furniture' },
        price: { retail: 25, asking: 10 },
        condition: 'Good',
        meetupLocation: 'Library'
    };
    const listingUseCases = createListingUseCases({
        listingRepository: {
            findById: async () => listing,
            findActiveCategoryById: async () => ({ id: 3 })
        },
        marketplaceReadRepository: {},
        messagingRepository: {},
        listingImageStorage: {},
        unitOfWork: {
            run: async () => {
                unitOfWorkCalled = true;
            }
        }
    });

    const result = await listingUseCases.updateListing(10, {
        title: ' Desk Lamp ',
        description: 'Warm LED desk lamp.',
        category: '3',
        price: { retail: '25.00', asking: 10 },
        condition: 'Good',
        meetupLocation: 'Library'
    }, currentUser);

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'NO_LISTING_CHANGES');
    assert.equal(unitOfWorkCalled, false);
});

test('updateListing rejects a category that is no longer active before writing', async () => {
    let unitOfWorkCalled = false;
    const listingUseCases = createListingUseCases({
        listingRepository: {
            findById: async () => ({
                id: 10,
                ownerId: 7,
                status: 'Active',
                title: 'Desk Lamp'
            }),
            findActiveCategoryById: async () => null
        },
        marketplaceReadRepository: {},
        messagingRepository: {},
        listingImageStorage: {},
        unitOfWork: {
            run: async () => {
                unitOfWorkCalled = true;
            }
        }
    });

    const result = await listingUseCases.updateListing(10, validListingCommand({
        title: 'Desk Lamp with Bulb'
    }), currentUser);

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'INVALID_CATEGORY');
    assert.equal(unitOfWorkCalled, false);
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
                    updateStatus: async () => events.push('status-pending'),
                    recordStatusEvent: async (data) => events.push(['status-event', data])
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
    assert.equal(result.value.submittedForReview, true);
    assert.deepEqual(events, [
        'images-added',
        'status-pending',
        ['status-event', {
            listingId: 10,
            fromStatus: 'Draft',
            toStatus: 'Pending',
            changedBy: 7
        }],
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

test('uploadListingImages stages photos from an active listing and notifies admins', async () => {
    const events = [];
    const listingUseCases = createListingUseCases({
        listingRepository: {
            findById: async () => ({
                id: 10,
                ownerId: 7,
                status: 'Active',
                title: 'Desk Lamp',
                images: [{ id: 1, isApproved: true }],
                pendingImages: []
            })
        },
        marketplaceReadRepository: {},
        messagingRepository: {},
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
                    addImages: async (id, images) => events.push(['images-added', id, images]),
                    markPendingImageReview: async (id) => events.push(['review-opened', id])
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

    const result = await listingUseCases.uploadListingImages(
        10,
        [{ filename: 'angle.png' }],
        {},
        currentUser
    );

    assert.equal(result.ok, true);
    assert.equal(result.value.pendingReview, true);
    assert.deepEqual(events, [
        ['images-added', 10, [{
            path: '/uploads/listings/angle.png',
            filename: 'angle.png',
            isPending: true
        }]],
        ['review-opened', 10],
        ['notification', {
            userIds: [1, 2],
            type: NOTIFICATION_TYPES.LISTING_UPDATE,
            actorId: 7,
            targetType: NOTIFICATION_TARGET_TYPES.LISTING,
            targetId: 10,
            message: 'New photos for "Desk Lamp" need review.'
        }]
    ]);
});

test('updateListingStatus records the actual sale price and status event atomically', async () => {
    const events = [];
    const listingUseCases = createListingUseCases({
        listingRepository: {
            findById: async () => ({ id: 10, ownerId: 7, status: 'Active' })
        },
        marketplaceReadRepository: {},
        messagingRepository: {},
        listingImageStorage: {},
        unitOfWork: {
            run: (work) => work({
                listingRepository: {
                    markSold: async (id, saleDetails) => events.push(['mark-sold', id, saleDetails]),
                    recordStatusEvent: async (data) => events.push(['status-event', data])
                },
                messagingRepository: {
                    findBuyerThreadForListing: async () => ({ id: 91 })
                }
            })
        }
    });

    const result = await listingUseCases.updateListingStatus(
        10,
        {
            status: 'Sold',
            salePrice: 42.5,
            buyerId: 12,
            paymentStatus: 'Paid',
            paymentMethod: 'E-Transfer',
            paymentMethodOther: null
        },
        currentUser
    );

    assert.equal(result.ok, true);
    assert.deepEqual(events, [
        ['mark-sold', 10, {
            salePrice: 42.5,
            buyerId: 12,
            paymentStatus: 'Paid',
            paymentMethod: 'E-Transfer',
            paymentMethodOther: null
        }],
        ['status-event', {
            listingId: 10,
            fromStatus: 'Active',
            toStatus: 'Sold',
            changedBy: 7,
            salePrice: 42.5,
            buyerId: 12,
            paymentStatus: 'Paid',
            paymentMethod: 'E-Transfer',
            paymentMethodOther: null
        }]
    ]);
});

test('updateListingStatus rejects a missing or invalid actual sale price', async () => {
    let wrote = false;
    const listingUseCases = createListingUseCases({
        listingRepository: {
            findById: async () => ({ id: 10, ownerId: 7, status: 'Active' })
        },
        marketplaceReadRepository: {},
        messagingRepository: {},
        listingImageStorage: {},
        unitOfWork: {
            run: async () => { wrote = true; }
        }
    });

    const missing = await listingUseCases.updateListingStatus(10, { status: 'Sold', salePrice: null }, currentUser);
    const negative = await listingUseCases.updateListingStatus(10, { status: 'Sold', salePrice: -1 }, currentUser);

    assert.equal(missing.error.code, 'INVALID_SALE_PRICE');
    assert.equal(negative.error.code, 'INVALID_SALE_PRICE');
    assert.equal(wrote, false);
});

test('updateListingStatus requires valid payment details and verifies a selected buyer', async () => {
    let buyerLookupCount = 0;
    const listingUseCases = createListingUseCases({
        listingRepository: {
            findById: async () => ({ id: 10, ownerId: 7, status: 'Active' })
        },
        marketplaceReadRepository: {},
        messagingRepository: {},
        listingImageStorage: {},
        unitOfWork: {
            run: (work) => work({
                listingRepository: {
                    markSold: async () => {
                        throw new Error('should not write');
                    },
                    recordStatusEvent: async () => {
                        throw new Error('should not write');
                    }
                },
                messagingRepository: {
                    findBuyerThreadForListing: async () => {
                        buyerLookupCount += 1;
                        return null;
                    }
                }
            })
        }
    });

    const missingPayment = await listingUseCases.updateListingStatus(
        10,
        { status: 'Sold', salePrice: 20, buyerId: null },
        currentUser
    );
    const invalidBuyer = await listingUseCases.updateListingStatus(
        10,
        {
            status: 'Sold',
            salePrice: 20,
            buyerId: 22,
            paymentStatus: 'Paid',
            paymentMethod: 'Cash'
        },
        currentUser
    );

    assert.equal(missingPayment.error.code, 'INVALID_PAYMENT_STATUS');
    assert.equal(invalidBuyer.error.code, 'INVALID_SALE_BUYER');
    assert.equal(buyerLookupCount, 1);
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

test('deleteListingImage protects the final approved photo on a public listing', async () => {
    let transactionCalled = false;
    const listingUseCases = createListingUseCases({
        listingRepository: {
            findById: async () => ({
                id: 10,
                ownerId: 7,
                status: 'Active',
                images: [{ id: 4, isApproved: true, isPending: false }],
                pendingImages: [{ id: 5, isApproved: false, isPending: true }]
            }),
            findImageById: async () => ({ id: 4, isApproved: true, isPending: false })
        },
        marketplaceReadRepository: {},
        messagingRepository: {},
        listingImageStorage: {},
        unitOfWork: {
            run: async () => {
                transactionCalled = true;
            }
        }
    });

    const result = await listingUseCases.deleteListingImage(10, 4, currentUser);

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'LAST_APPROVED_IMAGE_REQUIRED');
    assert.equal(transactionCalled, false);
});

test('deleteListingImage removes a pending photo after the database transaction commits', async () => {
    const events = [];
    const pendingImage = {
        id: 5,
        path: '/uploads/listings/angle.png',
        isApproved: false,
        isPending: true
    };
    const listingUseCases = createListingUseCases({
        listingRepository: {
            findById: async () => ({
                id: 10,
                ownerId: 7,
                status: 'Active',
                images: [{ id: 4, isApproved: true, isPending: false }],
                pendingImages: [pendingImage]
            }),
            findImageById: async () => pendingImage
        },
        marketplaceReadRepository: {},
        messagingRepository: {},
        listingImageStorage: {
            removeStoredImage: () => events.push('file-removed')
        },
        unitOfWork: {
            run: async (work) => {
                events.push('transaction-start');
                await work({
                    listingRepository: {
                        deleteImage: async () => events.push('image-deleted'),
                        clearPendingImageReviewIfEmpty: async () => events.push('review-cleared')
                    }
                });
                events.push('transaction-commit');
            }
        }
    });

    const result = await listingUseCases.deleteListingImage(10, 5, currentUser);

    assert.equal(result.ok, true);
    assert.deepEqual(events, [
        'transaction-start',
        'image-deleted',
        'review-cleared',
        'transaction-commit',
        'file-removed'
    ]);
});
