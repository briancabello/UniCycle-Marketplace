import { siteContent } from '../data/siteContent.js';
import Listing from '../models/Listing.js';
import Category from '../models/Category.js';

/**
 * GET: Render Homepage
 */
export const getHome = async (req, res) => {
    try {
        // Get featured listings (most recent active)
        const featuredListings = await Listing.find({ status: 'Active' })
            .populate('category', 'name icon')
            .populate('owner', 'firstName lastName')
            .sort({ createdAt: -1 })
            .limit(6)
            .lean();

        // Get active categories for quick links
        const categories = await Category.find({ status: 'Active' })
            .sort({ name: 1 })
            .limit(6)
            .lean();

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
