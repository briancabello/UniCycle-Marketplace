import assert from 'node:assert/strict';
import test from 'node:test';
import { createAdminUseCases } from '../../src/application/admin/adminUseCases.js';

const buildUseCases = (overrides = {}) => createAdminUseCases({
    userRepository: {},
    listingRepository: {
        findById: async () => ({ id: 10, status: 'Pending', pendingStatus: null })
    },
    categoryRepository: {},
    marketplaceReadRepository: {},
    passwordHasher: {},
    unitOfWork: {
        run: async (work) => work({
            listingRepository: { reject: async () => {} },
            userRepository: {},
            categoryRepository: {}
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
    const adminUseCases = buildUseCases({
        unitOfWork: {
            run: async (work) => work({
                listingRepository: {
                    reject: async (id, moderatorId, reason) => {
                        storedReason = reason;
                    }
                }
            })
        }
    });

    const result = await adminUseCases.rejectListing(10, 1, '  Photos are too blurry.  ');
    assert.equal(result.ok, true);
    assert.equal(storedReason, 'Photos are too blurry.');
});
