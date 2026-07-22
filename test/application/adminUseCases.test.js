import assert from 'node:assert/strict';
import test from 'node:test';
import { createAdminUseCases } from '../../src/application/admin/adminUseCases.js';
import {
    NOTIFICATION_TARGET_TYPES,
    NOTIFICATION_TYPES
} from '../../src/domain/notifications/notificationRules.js';

const buildUseCases = (overrides = {}) => createAdminUseCases({
    userRepository: {},
    listingRepository: {
        findById: async () => ({
            id: 10,
            ownerId: 7,
            title: 'Desk Lamp',
            status: 'Pending',
            pendingStatus: null
        })
    },
    marketplaceReadRepository: {},
    listingImageStorage: { removeListingImages: () => {} },
    passwordHasher: {},
    unitOfWork: {
        run: async (work) => work({
            listingRepository: {
                reject: async () => {},
                recordStatusEvent: async () => {}
            },
            userRepository: {},
            notificationRepository: { createForUsers: async () => {} }
        })
    },
    ...overrides
});

test('rejectListing fails without a rejection reason', async () => {
    const adminUseCases = buildUseCases();

    const missing = await adminUseCases.rejectListing(10, 1, undefined);
    assert.equal(missing.ok, false);
    assert.equal(missing.error.code, 'REJECTION_REASON_REQUIRED');

    const blank = await adminUseCases.rejectListing(10, 1, '   ');
    assert.equal(blank.ok, false);
    assert.equal(blank.error.code, 'REJECTION_REASON_REQUIRED');
});

test('listUsers normalizes the page and returns pagination metadata', async () => {
    let receivedFilters = null;
    const adminUseCases = buildUseCases({
        userRepository: {
            listUsers: async (filters) => {
                receivedFilters = filters;
                return { users: [{ id: 1 }], total: 45 };
            }
        }
    });

    const result = await adminUseCases.listUsers({ search: 'ana', page: '3' });
    assert.equal(result.ok, true);
    assert.equal(receivedFilters.page, 3);
    assert.equal(receivedFilters.pageSize, 20);
    assert.deepEqual(result.value.pagination, { page: 3, pageSize: 20, total: 45, totalPages: 3 });

    const invalidPage = await adminUseCases.listUsers({ page: 'abc' });
    assert.equal(invalidPage.ok, true);
    assert.equal(invalidPage.value.pagination.page, 1);

    const negativePage = await adminUseCases.listUsers({ page: '-2' });
    assert.equal(negativePage.value.pagination.page, 1);
});

test('getStats includes weekly trends and moderation summary', async () => {
    const weekly = [{ weekStart: '2026-06-29', total: 4 }];
    const adminUseCases = buildUseCases({
        userRepository: {
            countAll: async () => 10,
            countByRole: async () => 5,
            countByAccountStatus: async () => 3,
            getRecentUsers: async () => []
        },
        marketplaceReadRepository: {
            countAllListings: async () => 12,
            countListingsByStatus: async () => 2,
            countAllCategories: async () => 5,
            countCategoriesByStatus: async () => 4,
            getRecentListings: async () => [],
            getWeeklySignups: async (weeks) => { assert.equal(weeks, 8); return weekly; },
            getWeeklyNewListings: async () => weekly,
            getModerationSummary: async (days) => { assert.equal(days, 30); return { approved: 7, rejected: 2 }; }
        }
    });

    const result = await adminUseCases.getStats();
    assert.equal(result.ok, true);
    assert.deepEqual(result.value.trends.weeklySignups, weekly);
    assert.deepEqual(result.value.trends.moderation, { approved: 7, rejected: 2 });
});

test('rejectListing trims and stores the reason', async () => {
    let storedReason = null;
    let notification = null;
    const adminUseCases = buildUseCases({
        unitOfWork: {
            run: async (work) => work({
                listingRepository: {
                    reject: async (id, moderatorId, reason) => {
                        storedReason = reason;
                    },
                    recordStatusEvent: async () => {}
                },
                notificationRepository: {
                    createForUsers: async (data) => {
                        notification = data;
                    }
                }
            })
        }
    });

    const result = await adminUseCases.rejectListing(10, 1, '  Photos are too blurry.  ');
    assert.equal(result.ok, true);
    assert.equal(storedReason, 'Photos are too blurry.');
    assert.deepEqual(notification, {
        userIds: [7],
        type: NOTIFICATION_TYPES.LISTING_REJECTED,
        actorId: 1,
        targetType: NOTIFICATION_TARGET_TYPES.LISTING,
        targetId: 10,
        message: 'Your listing "Desk Lamp" was rejected. Reason: Photos are too blurry.'
    });
});

test('approveListing notifies the owner after approving an edit request', async () => {
    const events = [];
    const adminUseCases = buildUseCases({
        listingRepository: {
            findById: async () => ({
                id: 10,
                ownerId: 7,
                title: 'Desk Lamp',
                pendingTitle: 'Desk Lamp with Bulb',
                status: 'Active',
                pendingStatus: 'Pending Review'
            })
        },
        unitOfWork: {
            run: (work) => work({
                listingRepository: {
                    approve: async (id, moderatorId) => events.push(['approved', id, moderatorId]),
                    recordStatusEvent: async () => {}
                },
                notificationRepository: {
                    createForUsers: async (data) => events.push(['notification', data])
                }
            })
        }
    });

    const result = await adminUseCases.approveListing(10, 1);

    assert.equal(result.ok, true);
    assert.deepEqual(events, [
        ['approved', 10, 1],
        ['notification', {
            userIds: [7],
            type: NOTIFICATION_TYPES.LISTING_APPROVED,
            actorId: 1,
            targetType: NOTIFICATION_TARGET_TYPES.LISTING,
            targetId: 10,
            message: 'Your changes to "Desk Lamp" were approved.'
        }]
    ]);
});

test('approveListing refuses an edit request with no actual changes', async () => {
    let unitOfWorkCalled = false;
    const adminUseCases = buildUseCases({
        listingRepository: {
            findById: async () => ({
                id: 10,
                ownerId: 7,
                title: 'Desk Lamp',
                status: 'Active',
                pendingStatus: 'Pending Review'
            })
        },
        unitOfWork: {
            run: async () => {
                unitOfWorkCalled = true;
            }
        }
    });

    const result = await adminUseCases.approveListing(10, 1);

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'NO_PENDING_CHANGES');
    assert.equal(unitOfWorkCalled, false);
});

test('rejectListing refuses an edit request with no actual changes', async () => {
    let unitOfWorkCalled = false;
    const adminUseCases = buildUseCases({
        listingRepository: {
            findById: async () => ({
                id: 10,
                ownerId: 7,
                title: 'Desk Lamp',
                status: 'Active',
                pendingStatus: 'Pending Review'
            })
        },
        unitOfWork: {
            run: async () => {
                unitOfWorkCalled = true;
            }
        }
    });

    const result = await adminUseCases.rejectListing(10, 1, 'No changes submitted.');

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'NO_PENDING_CHANGES');
    assert.equal(unitOfWorkCalled, false);
});

test('approveListing accepts an image-only review request', async () => {
    const events = [];
    const adminUseCases = buildUseCases({
        listingRepository: {
            findById: async () => ({
                id: 10,
                ownerId: 7,
                title: 'Desk Lamp',
                status: 'Active',
                pendingStatus: 'Pending Review',
                pendingImages: [{ id: 8, path: '/uploads/listings/angle.png' }]
            })
        },
        unitOfWork: {
            run: (work) => work({
                listingRepository: {
                    approve: async () => events.push('approved')
                },
                notificationRepository: {
                    createForUsers: async () => events.push('notified')
                }
            })
        }
    });

    const result = await adminUseCases.approveListing(10, 1);

    assert.equal(result.ok, true);
    assert.deepEqual(events, ['approved', 'notified']);
});

test('rejectListing removes rejected pending photo files only after commit', async () => {
    const events = [];
    const pendingImages = [{ id: 8, path: '/uploads/listings/angle.png' }];
    const adminUseCases = buildUseCases({
        listingRepository: {
            findById: async () => ({
                id: 10,
                ownerId: 7,
                title: 'Desk Lamp',
                status: 'Active',
                pendingStatus: 'Pending Review',
                pendingImages
            })
        },
        listingImageStorage: {
            removeListingImages: (images) => events.push(['files-removed', images])
        },
        unitOfWork: {
            run: async (work) => {
                events.push('transaction-start');
                await work({
                    listingRepository: {
                        reject: async () => events.push('rejected')
                    },
                    notificationRepository: {
                        createForUsers: async () => events.push('notified')
                    }
                });
                events.push('transaction-commit');
            }
        }
    });

    const result = await adminUseCases.rejectListing(10, 1, 'The new photo is not clear.');

    assert.equal(result.ok, true);
    assert.deepEqual(events, [
        'transaction-start',
        'rejected',
        'notified',
        'transaction-commit',
        ['files-removed', pendingImages]
    ]);
});
