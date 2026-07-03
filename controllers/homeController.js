import { siteContent } from '../data/siteContent.js';
import { marketplaceReadRepository } from '../repositories/marketplaceReadRepository.js';

/**
 * GET: Render Homepage
 */
export const getHome = async (req, res) => {
    try {
        // Get featured listings (most recent active)
        const featuredListings = await marketplaceReadRepository.getFeaturedActiveListings(6);

        // Get active categories for quick links
        const categories = await marketplaceReadRepository.getActiveCategories(6);

        res.render('index', {
            title: 'Home',
            hero: siteContent.hero,
            featuredListings,
            categories,
            user: req.user
        });

    } catch (error) {
        console.error('Home Error:', error);
        res.render('index', {
            title: 'Home',
            hero: siteContent.hero,
            featuredListings: [],
            categories: [],
            user: req.user
        });
    }
};
