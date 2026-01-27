import Listing from '../models/Listing.js';
import Category from '../models/Category.js';
import User from '../models/User.js';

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
        const pendingListings = await Listing.find({
            $or: [
                { status: 'Pending' },
                { pendingStatus: 'Pending Review' }
            ]
        })
            .populate('owner', 'firstName lastName email')
            .populate('category', 'name icon')
            .populate('pendingCategory', 'name icon')
            .sort({ createdAt: 1 })
            .lean();

        // Pending category proposals
        const pendingCategories = await Category.find({
            $or: [
                { status: 'Proposed' },
                { pendingStatus: 'Pending Review' }
            ]
        })
            .populate('createdBy', 'firstName lastName')
            .sort({ createdAt: 1 })
            .lean();

        res.render('admin/approvals', {
            title: 'Pending Approvals',
            pendingListings,
            pendingCategories,
            user: getUser(req)
        });

    } catch (error) {
        console.error('🔴 Admin Approvals Error:', error);
        req.flash('error_msg', 'Error loading approvals.');
        res.redirect('/dashboard');
    }
};

// --- 2. APPROVE LISTING ---
export const approveListing = async (req, res) => {
    try {
        const listing = await Listing.findById(req.params.id);

        if (!listing) {
            req.flash('error_msg', 'Listing not found.');
            return res.redirect('/admin/approvals');
        }

        // Case 1: Approve pending modification to an Active listing
        if (listing.pendingStatus === 'Pending Review' && listing.status === 'Active') {
            // Apply pending changes
            if (listing.pendingTitle) listing.title = listing.pendingTitle;
            if (listing.pendingDescription) listing.description = listing.pendingDescription;
            if (listing.pendingCategory) listing.category = listing.pendingCategory;
            if (listing.pendingPrice && listing.pendingPrice.asking) {
                listing.price = listing.pendingPrice;
            }
            if (listing.pendingCondition) listing.condition = listing.pendingCondition;
            if (listing.pendingMeetupLocation) listing.meetupLocation = listing.pendingMeetupLocation;

            // Handle pending images (add to existing)
            if (listing.pendingImages && listing.pendingImages.length > 0) {
                listing.pendingImages.forEach(img => {
                    listing.images.push({
                        path: img.path,
                        filename: img.filename,
                        isApproved: true,
                        uploadedAt: img.uploadedAt
                    });
                });
            }

            // Clear pending state
            listing.pendingTitle = undefined;
            listing.pendingDescription = undefined;
            listing.pendingCategory = undefined;
            listing.pendingPrice = undefined;
            listing.pendingCondition = undefined;
            listing.pendingMeetupLocation = undefined;
            listing.pendingImages = [];
            listing.pendingStatus = 'None';

            req.flash('success_msg', 'Listing modification approved.');
        }
        // Case 2: Approve new listing submission
        else {
            listing.status = 'Active';
            listing.images.forEach(img => {
                img.isApproved = true;
            });
            req.flash('success_msg', 'Listing approved and is now active.');
        }

        listing.moderatedBy = req.session.userId;
        listing.moderatedAt = new Date();
        await listing.save();

        res.redirect('/admin/approvals');

    } catch (error) {
        console.error('🔴 Approve Listing Error:', error);
        req.flash('error_msg', 'Error approving listing.');
        res.redirect('/admin/approvals');
    }
};

// --- 3. REJECT LISTING ---
export const rejectListing = async (req, res) => {
    try {
        const { reason } = req.body;
        const listing = await Listing.findById(req.params.id);

        if (!listing) {
            req.flash('error_msg', 'Listing not found.');
            return res.redirect('/admin/approvals');
        }

        // Case 1: Reject pending modification (listing remains Active)
        if (listing.pendingStatus === 'Pending Review' && listing.status === 'Active') {
            listing.pendingTitle = undefined;
            listing.pendingDescription = undefined;
            listing.pendingCategory = undefined;
            listing.pendingPrice = undefined;
            listing.pendingCondition = undefined;
            listing.pendingMeetupLocation = undefined;
            listing.pendingImages = [];
            listing.pendingStatus = 'Rejected';

            req.flash('success_msg', 'Listing modification rejected. Original listing unchanged.');
        }
        // Case 2: Reject new submission
        else {
            listing.status = 'Rejected';
            listing.rejectionReason = reason || 'Did not meet community guidelines.';
            req.flash('success_msg', 'Listing rejected.');
        }

        listing.moderatedBy = req.session.userId;
        listing.moderatedAt = new Date();
        await listing.save();

        res.redirect('/admin/approvals');

    } catch (error) {
        console.error('🔴 Reject Listing Error:', error);
        req.flash('error_msg', 'Error rejecting listing.');
        res.redirect('/admin/approvals');
    }
};

// --- 4. APPROVE CATEGORY ---
export const approveCategory = async (req, res) => {
    try {
        const category = await Category.findById(req.params.id);

        if (!category) {
            req.flash('error_msg', 'Category not found.');
            return res.redirect('/admin/approvals');
        }

        // If it's a new proposal
        if (category.status === 'Proposed') {
            category.status = 'Active';
        }

        // If it has pending changes
        if (category.pendingStatus === 'Pending Review') {
            if (category.pendingName) category.name = category.pendingName;
            if (category.pendingDescription) category.description = category.pendingDescription;
            if (category.pendingIcon) category.icon = category.pendingIcon;

            category.pendingName = undefined;
            category.pendingDescription = undefined;
            category.pendingIcon = undefined;
            category.pendingStatus = 'None';
        }

        category.approvedBy = req.session.userId;
        category.approvedAt = new Date();

        await category.save();
        req.flash('success_msg', 'Category approved.');
        res.redirect('/admin/approvals');

    } catch (error) {
        console.error('🔴 Approve Category Error:', error);
        req.flash('error_msg', 'Error approving category.');
        res.redirect('/admin/approvals');
    }
};

// --- 5. REJECT CATEGORY ---
export const rejectCategory = async (req, res) => {
    try {
        const category = await Category.findById(req.params.id);

        if (!category) {
            req.flash('error_msg', 'Category not found.');
            return res.redirect('/admin/approvals');
        }

        if (category.status === 'Proposed') {
            // Delete the entire category if it was just a proposal
            await Category.findByIdAndDelete(req.params.id);
            req.flash('success_msg', 'Category proposal rejected and removed.');
        } else {
            // Just clear pending changes
            category.pendingName = undefined;
            category.pendingDescription = undefined;
            category.pendingIcon = undefined;
            category.pendingStatus = 'Rejected';
            await category.save();
            req.flash('success_msg', 'Pending changes rejected.');
        }

        res.redirect('/admin/approvals');

    } catch (error) {
        console.error('🔴 Reject Category Error:', error);
        req.flash('error_msg', 'Error rejecting category.');
        res.redirect('/admin/approvals');
    }
};

// --- 6. USERS MANAGEMENT ---
export const getUsers = async (req, res) => {
    try {
        const { role, search, sort } = req.query;

        let query = {};
        if (role) query.role = role;
        if (search) {
            query.$or = [
                { firstName: { $regex: search, $options: 'i' } },
                { lastName: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { username: { $regex: search, $options: 'i' } }
            ];
        }

        let sortOption = { createdAt: -1 };
        if (sort === 'name') sortOption = { firstName: 1 };
        if (sort === 'oldest') sortOption = { createdAt: 1 };

        const users = await User.find(query)
            .select('-password')
            .sort(sortOption)
            .lean();

        // Get listing counts for each user
        const usersWithStats = await Promise.all(users.map(async (user) => {
            const listingCount = await Listing.countDocuments({ owner: user._id });
            const activeListings = await Listing.countDocuments({ owner: user._id, status: 'Active' });
            return { ...user, listingCount, activeListings };
        }));

        res.render('admin/users', {
            title: 'Manage Users',
            users: usersWithStats,
            filters: { role, search, sort },
            user: getUser(req)
        });

    } catch (error) {
        console.error('🔴 Admin Users Error:', error);
        req.flash('error_msg', 'Error loading users.');
        res.redirect('/dashboard');
    }
};

// --- 7. UPDATE USER ROLE ---
export const updateUserRole = async (req, res) => {
    try {
        const { role } = req.body;
        const targetUser = await User.findById(req.params.id);

        if (!targetUser) {
            req.flash('error_msg', 'User not found.');
            return res.redirect('/admin/users');
        }

        // Prevent self-demotion
        if (req.session.userId === req.params.id && role !== 'admin') {
            req.flash('error_msg', 'You cannot demote yourself.');
            return res.redirect('/admin/users');
        }

        targetUser.role = role;
        await targetUser.save();

        req.flash('success_msg', `User role updated to ${role}.`);
        res.redirect('/admin/users');

    } catch (error) {
        console.error('🔴 Update Role Error:', error);
        req.flash('error_msg', 'Error updating user role.');
        res.redirect('/admin/users');
    }
};

// --- 8. SYSTEM STATS ---
export const getStats = async (req, res) => {
    try {
        const stats = {
            users: {
                total: await User.countDocuments(),
                students: await User.countDocuments({ role: 'student' }),
                admins: await User.countDocuments({ role: 'admin' })
            },
            listings: {
                total: await Listing.countDocuments(),
                active: await Listing.countDocuments({ status: 'Active' }),
                pending: await Listing.countDocuments({ status: 'Pending' }),
                sold: await Listing.countDocuments({ status: 'Sold' }),
                drafts: await Listing.countDocuments({ status: 'Draft' })
            },
            categories: {
                total: await Category.countDocuments(),
                active: await Category.countDocuments({ status: 'Active' }),
                proposed: await Category.countDocuments({ status: 'Proposed' })
            }
        };

        // Recent activity
        const recentListings = await Listing.find()
            .populate('owner', 'firstName lastName')
            .sort({ createdAt: -1 })
            .limit(5)
            .lean();

        const recentUsers = await User.find()
            .select('firstName lastName email createdAt')
            .sort({ createdAt: -1 })
            .limit(5)
            .lean();

        res.render('admin/stats', {
            title: 'System Statistics',
            stats,
            recentListings,
            recentUsers,
            user: getUser(req)
        });

    } catch (error) {
        console.error('🔴 Admin Stats Error:', error);
        req.flash('error_msg', 'Error loading statistics.');
        res.redirect('/dashboard');
    }
};
