import assert from 'node:assert/strict';
import test from 'node:test';
import { createDashboardUseCases } from '../../src/application/dashboard/dashboardUseCases.js';

test('student dashboard returns trustworthy weekly metrics and 30-day seller activity', async () => {
    const weekly = { activated: 1, submitted: 2, sold: 1, saved: 3 };
    const latestSale = {
        id: 11,
        title: 'Desk Lamp',
        salePrice: 18,
        soldAt: new Date('2026-07-12T12:00:00')
    };
    const useCases = createDashboardUseCases({
        userRepository: {},
        favoriteRepository: {
            getFavoriteListingIds: async () => ['8', '9']
        },
        marketplaceReadRepository: {
            getUserListings: async () => [
                { id: 10, status: 'Active', price: { asking: 100, sale: null } },
                { id: 11, status: 'Sold', price: { asking: 20, sale: 18 } },
                { id: 12, status: 'Pending', price: { asking: 45, sale: null } }
            ],
            getSellerWeeklyStats: async () => weekly,
            getSellerActivity: async () => [
                { metric: 'view', date: '2026-07-13', total: 4 },
                { metric: 'save', date: '2026-07-12', total: 1 },
                { metric: 'inquiry', date: '2026-07-11', total: 2 },
                { metric: 'sales', date: '2026-07-10', total: 1 }
            ],
            getLatestTrackedSale: async () => latestSale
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
    assert.equal(result.value.data.activeListingValue, 100);
    assert.equal(result.value.data.salesValue, 18);
    assert.equal(result.value.data.latestSale, latestSale);
    assert.equal(result.value.data.sellerActivity.days, 30);
    assert.equal(result.value.data.sellerActivity.startLabel, 'Jun 14');
    assert.equal(result.value.data.sellerActivity.endLabel, 'Jul 13');
    assert.equal(result.value.data.sellerActivity.hasActivity, true);
    assert.deepEqual(
        result.value.data.sellerActivity.series.map(series => [series.key, series.total]),
        [['view', 4], ['save', 1], ['inquiry', 2], ['sales', 1]]
    );
});
