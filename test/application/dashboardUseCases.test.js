import assert from 'node:assert/strict';
import test from 'node:test';
import { createDashboardUseCases } from '../../src/application/dashboard/dashboardUseCases.js';

test('admin dashboard returns the moderation queue, recent activity, open cases, and dashboard title', async () => {
    const useCases = createDashboardUseCases({
        userRepository: {
            getRecentUsers: async (limit) => [{ id: 1, firstName: 'Alice', lastName: 'Smith', createdAt: new Date() }]
        },
        favoriteRepository: {},
        messagingRepository: {},
        caseRepository: {
            listForAdmin: async (filters) => [
                { id: 101, caseReference: 'UC-2026-000101', caseType: 'report', internalStatus: 'new', suggestedPriority: 'high', subject: 'Spam listing', createdAt: new Date() },
                { id: 102, caseReference: 'UC-2026-000102', caseType: 'support', internalStatus: 'resolved', suggestedPriority: 'normal', subject: 'Forgot password', createdAt: new Date(), resolvedAt: new Date() }
            ]
        },
        listingRepository: {
            getPendingListings: async () => [{ id: 8, status: 'Pending', createdAt: new Date() }]
        },
        marketplaceReadRepository: {
            getModerationSummary: async () => ({ approved: 25, rejected: 1 }),
            getRecentListings: async (limit) => [{ id: 10, title: 'Item 10', price: { asking: 100 }, status: 'Active' }]
        }
    });

    const result = await useCases.getDashboard({ id: 1, role: 'admin' });

    assert.equal(result.ok, true);
    assert.equal(result.value.title, 'Admin Dashboard');
    assert.equal(result.value.view, 'admin/dashboard');
    assert.equal(result.value.data.queue.length, 1);
    assert.equal(result.value.data.recentListings.length, 1);
    assert.equal(result.value.data.recentUsers.length, 1);
    assert.equal(result.value.data.newApprovalsThisWeek, 1);
    assert.equal(result.value.data.openCases.length, 1);
    assert.equal(result.value.data.openCases[0].id, 101); // 102 is resolved and should be filtered out
    assert.deepEqual(result.value.data.pulse, {
        approved: 25,
        rejected: 1
    });
    assert.deepEqual(result.value.data.casesPulse, {
        resolved: 1
    });
});

test('student dashboard returns trustworthy weekly metrics and history-aware seller activity', async () => {
    const weekly = { activated: 1, submitted: 2, sold: 1, saved: 3 };
    const useCases = createDashboardUseCases({
        userRepository: {},
        favoriteRepository: {
            getFavoriteListingIds: async () => ['8', '9']
        },
        messagingRepository: {
            listBuyerCandidatesForListings: async () => []
        },
        marketplaceReadRepository: {
            getUserListings: async () => [
                { id: 10, title: 'Desk Chair', status: 'Active', price: { asking: 100, sale: null }, createdAt: new Date('2026-07-01T12:00:00'), soldAt: null },
                {
                    id: 11,
                    title: 'Desk Lamp',
                    status: 'Sold',
                    images: [{ path: '/uploads/desk-lamp.jpg' }],
                    price: { asking: 20, sale: 18 },
                    createdAt: new Date('2026-07-05T12:00:00'),
                    soldAt: new Date('2026-07-12T12:00:00'),
                    saleDetails: {
                        buyer: { id: 9, firstName: 'John', lastName: 'Davis' },
                        threadId: 81,
                        paymentStatus: 'Paid',
                        paymentMethod: 'Other',
                        paymentMethodOther: 'Campus Credit'
                    }
                },
                { id: 12, title: 'Textbook', status: 'Pending', price: { asking: 45, sale: null }, createdAt: new Date('2026-07-10T12:00:00'), soldAt: null }
            ],
            getSellerWeeklyStats: async () => weekly,
            getSellerActivity: async () => [
                { metric: 'view', date: '2026-07-13', total: 4 },
                { metric: 'save', date: '2026-07-12', total: 1 },
                { metric: 'inquiry', date: '2026-07-11', total: 2 },
                { metric: 'sales', date: '2026-07-10', total: 1 }
            ]
        },
        clock: () => new Date('2026-07-13T12:00:00')
    });

    const result = await useCases.getDashboard({ id: 7, role: 'student' });

    assert.equal(result.ok, true);
    assert.deepEqual(result.value.data.stats, {
        total: 3,
        active: 1,
        pending: 1,
        drafts: 0,
        sold: 1,
        saved: 2,
        weekly
    });
    assert.deepEqual(result.value.data.salesOverview, {
        potentialEarnings: 100,
        recordedSales: 18,
        trackedValue: 118,
        potentialShare: 84.75,
        recordedShare: 15.25
    });
    assert.deepEqual(result.value.data.recentTransactions, [{
        id: 11,
        _id: 11,
        title: 'Desk Lamp',
        primaryImage: '/uploads/desk-lamp.jpg',
        salePrice: 18,
        soldAt: new Date('2026-07-12T12:00:00'),
        buyer: { id: 9, firstName: 'John', lastName: 'Davis' },
        buyerName: 'John Davis',
        buyerThreadId: 81,
        paymentStatus: 'Paid',
        paymentMethod: 'Campus Credit',
        paymentSummary: 'Paid via Campus Credit'
    }]);
    assert.equal(result.value.data.sellerActivity.days, 13);
    assert.deepEqual(result.value.data.sellerActivity.periods, [
        { days: 7, label: 'Past 7 Days', rangeLabel: 'Jul 7–13, 2026' },
        { days: 13, label: 'Since First Listing', rangeLabel: 'Jul 1–13, 2026' }
    ]);
    assert.equal(result.value.data.sellerActivity.hasActivity, true);
    assert.deepEqual(
        result.value.data.sellerActivity.series.map(series => [series.key, series.total]),
        [['view', 4], ['save', 1], ['inquiry', 2], ['sales', 1]]
    );
});
