import { ok } from '../../shared/result.js';

const ACTIVITY_SERIES = Object.freeze([
    { key: 'view', label: 'Listing Views' },
    { key: 'save', label: 'Saves' },
    { key: 'inquiry', label: 'Inquiries' },
    { key: 'sales', label: 'Completed Sales' }
]);

const formatDateKey = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const normalizeActivityDate = (value) => {
    if (!value) return '';
    if (typeof value === 'string') return value.slice(0, 10);
    return formatDateKey(value);
};

const buildSellerActivity = (rows, now, days = 30) => {
    const dates = [];
    const endDate = new Date(now);
    endDate.setHours(0, 0, 0, 0);

    for (let offset = days - 1; offset >= 0; offset -= 1) {
        const date = new Date(endDate);
        date.setDate(endDate.getDate() - offset);
        dates.push({
            key: formatDateKey(date),
            label: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        });
    }

    const counts = new Map();
    for (const row of rows) {
        counts.set(`${row.metric}:${normalizeActivityDate(row.date)}`, Number(row.total || 0));
    }

    const series = ACTIVITY_SERIES.map(({ key, label }) => {
        const values = dates.map(date => ({
            date: date.key,
            label: date.label,
            value: counts.get(`${key}:${date.key}`) || 0
        }));
        const maximum = Math.max(0, ...values.map(point => point.value));
        const points = values.map(point => ({
            ...point,
            percent: maximum === 0 ? 0 : Math.max(8, Math.round((point.value / maximum) * 100))
        }));

        return {
            key,
            label,
            total: values.reduce((sum, point) => sum + point.value, 0),
            points
        };
    });

    return {
        days,
        startLabel: dates[0]?.label || '',
        endLabel: dates[dates.length - 1]?.label || '',
        hasActivity: series.some(item => item.total > 0),
        series
    };
};

export const createDashboardUseCases = ({
    userRepository,
    marketplaceReadRepository,
    favoriteRepository,
    clock = () => new Date()
}) => ({
    async getDashboard(currentUser) {
        if (currentUser.role === 'admin') {
            const pendingListings = await marketplaceReadRepository.getPendingListings();
            const pendingCategories = await marketplaceReadRepository.getPendingCategories();
            const [totalUsers, totalListings, soldListings, allListings, weeklySignups, weeklyNewListings, moderation, soldThisWeek] = await Promise.all([
                userRepository.countAll(),
                marketplaceReadRepository.countListingsByStatus('Active'),
                marketplaceReadRepository.countListingsByStatus('Sold'),
                marketplaceReadRepository.countAllListings(),
                marketplaceReadRepository.getWeeklySignups(1),
                marketplaceReadRepository.getWeeklyNewListings(1),
                marketplaceReadRepository.getModerationSummary(30),
                marketplaceReadRepository.countSoldSince(7)
            ]);

            const sumTotals = (rows) => rows.reduce((sum, row) => sum + (row.total || 0), 0);
            const newUsersThisWeek = sumTotals(weeklySignups);
            const newListingsThisWeek = sumTotals(weeklyNewListings);

            const stats = {
                totalUsers,
                totalListings,       // active listings (label: "Active Listings")
                soldListings,        // completed sales
                allListings,         // every listing, all statuses
                pendingListings: pendingListings.length,
                pendingCategories: pendingCategories.length,
                totalPending: pendingListings.length + pendingCategories.length,
                newUsersThisWeek,
                newListingsThisWeek,
                soldThisWeek
            };

            return ok({
                view: 'admin/dashboard',
                title: 'Admin Panel',
                data: {
                    queue: pendingListings,
                    pendingCategories,
                    stats,
                    pulse: {
                        newUsersThisWeek,
                        newListingsThisWeek,
                        approved: moderation.approved,
                        rejected: moderation.rejected
                    }
                }
            });
        }

        const [listings, savedIds, weekly, activityRows, latestSale] = await Promise.all([
            marketplaceReadRepository.getUserListings(currentUser.id),
            favoriteRepository.getFavoriteListingIds(currentUser.id),
            marketplaceReadRepository.getSellerWeeklyStats(currentUser.id),
            marketplaceReadRepository.getSellerActivity(currentUser.id, 30),
            marketplaceReadRepository.getLatestTrackedSale(currentUser.id)
        ]);
        const stats = {
            total: listings.length,
            active: listings.filter((listing) => listing.status === 'Active').length,
            pending: listings.filter((listing) => listing.status === 'Pending').length,
            drafts: listings.filter((listing) => listing.status === 'Draft').length,
            sold: listings.filter((listing) => listing.status === 'Sold').length,
            saved: savedIds.length
        };
        const activeListingValue = listings
            .filter((listing) => listing.status === 'Active')
            .reduce((sum, listing) => sum + (listing.price?.asking || 0), 0);
        const salesValue = listings
            .filter((listing) => listing.status === 'Sold' && listing.price?.sale !== null)
            .reduce((sum, listing) => sum + (listing.price?.sale || 0), 0);

        return ok({
            view: 'student/dashboard',
            title: 'My Dashboard',
            data: {
                listings,
                stats: { ...stats, weekly },
                activeListingValue,
                salesValue,
                latestSale,
                sellerActivity: buildSellerActivity(activityRows, clock(), 30)
            }
        });
    }
});
