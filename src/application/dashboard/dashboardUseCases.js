import { ok } from '../../shared/result.js';

export const createDashboardUseCases = ({ userRepository, marketplaceReadRepository, favoriteRepository }) => ({
    async getDashboard(currentUser) {
        if (currentUser.role === 'admin') {
            const pendingListings = await marketplaceReadRepository.getPendingListings();
            const pendingCategories = await marketplaceReadRepository.getPendingCategories();
            const stats = {
                totalUsers: await userRepository.countAll(),
                totalListings: await marketplaceReadRepository.countListingsByStatus('Active'),
                pendingListings: pendingListings.length,
                pendingCategories: pendingCategories.length,
                totalPending: pendingListings.length + pendingCategories.length
            };

            return ok({
                view: 'admin/dashboard',
                title: 'Admin Panel',
                data: {
                    queue: pendingListings,
                    pendingCategories,
                    stats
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
