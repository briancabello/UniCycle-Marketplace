import { ok } from '../../shared/result.js';

export const createDashboardUseCases = ({ userRepository, marketplaceReadRepository, favoriteRepository }) => ({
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

        const listings = await marketplaceReadRepository.getUserListings(currentUser.id);
        const savedIds = await favoriteRepository.getFavoriteListingIds(currentUser.id);
        const stats = {
            total: listings.length,
            active: listings.filter((listing) => listing.status === 'Active').length,
            pending: listings.filter((listing) => listing.status === 'Pending').length,
            drafts: listings.filter((listing) => listing.status === 'Draft').length,
            sold: listings.filter((listing) => listing.status === 'Sold').length,
            saved: savedIds.length
        };
        const totalEarnings = listings
            .filter((listing) => listing.status === 'Active')
            .reduce((sum, listing) => sum + (listing.price?.asking || 0), 0);

        return ok({
            view: 'student/dashboard',
            title: 'My Dashboard',
            data: {
                listings,
                stats,
                totalEarnings
            }
        });
    }
});
