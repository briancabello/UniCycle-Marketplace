import { userRepository } from '../repositories/userRepository.js';
import { marketplaceReadRepository } from '../repositories/marketplaceReadRepository.js';

/**
 * GET: Role-Based Dashboard
 * Renders different views for students and admins
 */
export const getDashboard = async (req, res) => {
    try {
        // Admin Dashboard
        if (req.session.userRole === 'admin') {
            return await getAdminDashboard(req, res);
        }

        // Student Dashboard
        return await getStudentDashboard(req, res);

    } catch (err) {
        console.error("Dashboard Error:", err);
        req.flash('error_msg', 'Error loading dashboard.');
        res.redirect('/');
    }
};

/**
 * Admin Dashboard
 * Shows moderation queue and system stats
 */
const getAdminDashboard = async (req, res) => {
    // Pending listings for moderation (new submissions OR modification requests)
    const pendingListings = await marketplaceReadRepository.getPendingListings();

    console.log(`Admin Dashboard: Found ${pendingListings.length} pending listings`);

    // Pending category proposals
    const pendingCategories = await marketplaceReadRepository.getPendingCategories();

    console.log(`Admin Dashboard: Found ${pendingCategories.length} pending categories`);

    // Quick stats
    const stats = {
        totalUsers: await userRepository.countAll(),
        totalListings: await marketplaceReadRepository.countListingsByStatus('Active'),
        pendingListings: pendingListings.length,
        pendingCategories: pendingCategories.length,
        totalPending: pendingListings.length + pendingCategories.length
    };

    res.render('admin/dashboard', {
        title: 'Admin Panel',
        queue: pendingListings,
        pendingCategories,
        stats
    });
};

/**
 * Student Dashboard
 * Shows user's listings and activity
 */
const getStudentDashboard = async (req, res) => {
    const userId = req.session.userId;

    // Get user's listings
    const myListings = await marketplaceReadRepository.getUserListings(userId);

    // Calculate stats
    const stats = {
        total: myListings.length,
        active: myListings.filter(l => l.status === 'Active').length,
        pending: myListings.filter(l => l.status === 'Pending').length,
        drafts: myListings.filter(l => l.status === 'Draft').length,
        sold: myListings.filter(l => l.status === 'Sold').length
    };

    // Calculate total potential earnings
    const totalEarnings = myListings
        .filter(l => l.status === 'Active')
        .reduce((sum, l) => sum + (l.price?.asking || 0), 0);

    res.render('student/dashboard', {
        title: 'My Dashboard',
        listings: myListings,
        stats,
        totalEarnings
    });
};
