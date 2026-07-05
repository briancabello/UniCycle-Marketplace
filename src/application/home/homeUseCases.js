import { ok } from '../../shared/result.js';

export const createHomeUseCases = ({ marketplaceReadRepository, siteContent }) => ({
    async getLandingPage() {
        const featuredListings = await marketplaceReadRepository.getFeaturedActiveListings(6);
        const categories = await marketplaceReadRepository.getActiveCategories(6);

        return ok({
            title: 'Home',
            hero: siteContent.hero,
            featuredListings,
            categories
        });
    },

    getLandingPageFallback() {
        return ok({
            title: 'Home',
            hero: siteContent.hero,
            featuredListings: [],
            categories: []
        });
    }
});
