import { userRepository } from '../repositories/userRepository.js';
import { marketplaceReadRepository } from '../repositories/marketplaceReadRepository.js';
import { listingRepository } from '../repositories/listingRepository.js';
import { categoryRepository } from '../repositories/categoryRepository.js';

/**
 * Helper: Get user context from session
 */
const getUser = (req) => req.session.userId ? {
    _id: req.session.userId,
    role: req.session.userRole,
    name: req.session.userName
} : null;

// --- 1. ADMIN APPROVALS PAGE ---
export const getApprovals = async (req, res) => {
    try {
        // Pending listings (new submissions OR listings with pending modifications)
        const pendingListings = await listingRepository.getPendingListings();

        // Pending category proposals
        const pendingCategories = await categoryRepository.findPendingCategories();

        res.render('admin/approvals', {
            title: 'Pending Approvals',
            pendingListings,
            pendingCategories,
            user: getUser(req)
        });

    } catch (error) {
        console.error('Admin Approvals Error:', error);
        req.flash('error_msg', 'Error loading approvals.');
        res.redirect('/dashboard');
    }
};

// --- 2. APPROVE LISTING ---
export const approveListing = async (req, res) => {
    try {
        const listing = await listingRepository.findById(req.params.id);

        if (!listing) {
            req.flash('error_msg', 'Listing not found.');
            return res.redirect('/admin/approvals');
        }

        await listingRepository.approve(req.params.id, req.session.userId);
        req.flash('success_msg', listing.pendingStatus === 'Pending Review'
            ? 'Listing modification approved.'
            : 'Listing approved and is now active.');

        res.redirect('/admin/approvals');

    } catch (error) {
        console.error('Approve Listing Error:', error);
        req.flash('error_msg', 'Error approving listing.');
        res.redirect('/admin/approvals');
    }
};

// --- 3. REJECT LISTING ---
export const rejectListing = async (req, res) => {
    try {
        const { reason } = req.body;
        const listing = await listingRepository.findById(req.params.id);

        if (!listing) {
            req.flash('error_msg', 'Listing not found.');
            return res.redirect('/admin/approvals');
        }

        await listingRepository.reject(req.params.id, req.session.userId, reason);
        req.flash('success_msg', listing.pendingStatus === 'Pending Review'
            ? 'Listing modification rejected. Original listing unchanged.'
            : 'Listing rejected.');

        res.redirect('/admin/approvals');

    } catch (error) {
        console.error('Reject Listing Error:', error);
        req.flash('error_msg', 'Error rejecting listing.');
        res.redirect('/admin/approvals');
    }
};

// --- 4. APPROVE CATEGORY ---
export const approveCategory = async (req, res) => {
    try {
        const category = await categoryRepository.findById(req.params.id);

        if (!category) {
            req.flash('error_msg', 'Category not found.');
            return res.redirect('/admin/approvals');
        }

        await categoryRepository.approvePendingChanges(req.params.id, req.session.userId);
        req.flash('success_msg', 'Category approved.');
        res.redirect('/admin/approvals');

    } catch (error) {
        console.error('Approve Category Error:', error);
        req.flash('error_msg', 'Error approving category.');
        res.redirect('/admin/approvals');
    }
};

// --- 5. REJECT CATEGORY ---
export const rejectCategory = async (req, res) => {
    try {
        const category = await categoryRepository.findById(req.params.id);

        if (!category) {
            req.flash('error_msg', 'Category not found.');
            return res.redirect('/admin/approvals');
        }

        if (category.status === 'Proposed') {
            // Delete the entire category if it was just a proposal
            await categoryRepository.deleteById(req.params.id);
            req.flash('success_msg', 'Category proposal rejected and removed.');
        } else {
            // Just clear pending changes
            await categoryRepository.rejectPendingChanges(req.params.id);
            req.flash('success_msg', 'Pending changes rejected.');
        }

        res.redirect('/admin/approvals');

    } catch (error) {
        console.error('Reject Category Error:', error);
        req.flash('error_msg', 'Error rejecting category.');
        res.redirect('/admin/approvals');
    }
};

// --- 6. USERS MANAGEMENT ---
export const getUsers = async (req, res) => {
    try {
        const { role, search, sort } = req.query;

        const usersWithStats = await userRepository.listUsers({ role, search, sort });

        res.render('admin/users', {
            title: 'Manage Users',
            users: usersWithStats,
            filters: { role, search, sort },
            user: getUser(req)
        });

    } catch (error) {
        console.error('Admin Users Error:', error);
        req.flash('error_msg', 'Error loading users.');
        res.redirect('/dashboard');
    }
};

// --- 7. UPDATE USER ROLE ---
export const updateUserRole = async (req, res) => {
    try {
        const { role } = req.body;
        const targetUser = await userRepository.findById(req.params.id);

        if (!targetUser) {
            req.flash('error_msg', 'User not found.');
            return res.redirect('/admin/users');
        }

        if (!['student', 'admin'].includes(role)) {
            req.flash('error_msg', 'Invalid role selected.');
            return res.redirect('/admin/users');
        }

        // Prevent self-demotion
        if (req.session.userId?.toString() === req.params.id && role !== 'admin') {
            req.flash('error_msg', 'You cannot demote yourself.');
            return res.redirect('/admin/users');
        }

        await userRepository.updateRole(req.params.id, role);

        req.flash('success_msg', `User role updated to ${role}.`);
        res.redirect('/admin/users');

    } catch (error) {
        console.error('Update Role Error:', error);
        req.flash('error_msg', 'Error updating user role.');
        res.redirect('/admin/users');
    }
};

// --- 8. SYSTEM STATS ---
export const getStats = async (req, res) => {
    try {
        const stats = {
            users: {
                total: await userRepository.countAll(),
                students: await userRepository.countByRole('student'),
                admins: await userRepository.countByRole('admin')
            },
            listings: {
                total: await marketplaceReadRepository.countAllListings(),
                active: await marketplaceReadRepository.countListingsByStatus('Active'),
                pending: await marketplaceReadRepository.countListingsByStatus('Pending'),
                sold: await marketplaceReadRepository.countListingsByStatus('Sold'),
                drafts: await marketplaceReadRepository.countListingsByStatus('Draft')
            },
            categories: {
                total: await marketplaceReadRepository.countAllCategories(),
                active: await marketplaceReadRepository.countCategoriesByStatus('Active'),
                proposed: await marketplaceReadRepository.countCategoriesByStatus('Proposed')
            }
        };

        // Recent activity
        const recentListings = await marketplaceReadRepository.getRecentListings(5);
        const recentUsers = await userRepository.getRecentUsers(5);

        res.render('admin/stats', {
            title: 'System Statistics',
            stats,
            recentListings,
            recentUsers,
            user: getUser(req)
        });

    } catch (error) {
        console.error('Admin Stats Error:', error);
        req.flash('error_msg', 'Error loading statistics.');
        res.redirect('/dashboard');
    }
};
