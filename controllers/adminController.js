import bcrypt from 'bcryptjs';
import { userRepository } from '../repositories/userRepository.js';
import { marketplaceReadRepository } from '../repositories/marketplaceReadRepository.js';
import { listingRepository } from '../repositories/listingRepository.js';
import { categoryRepository } from '../repositories/categoryRepository.js';
import { isUSPhoneNumber, isUSZipCode } from '../utils/validation.js';

/**
 * Helper: Get user context from session
 */
const getUser = (req) => req.session.userId ? {
    _id: req.session.userId,
    role: req.session.userRole,
    name: req.session.userName
} : null;

const validRoles = ['student', 'admin'];
const validAccountStatuses = ['Active', 'Blocked', 'Deactivated'];

const formatDateInputValue = (date) => {
    if (!date) return '';
    if (typeof date === 'string') return date.split('T')[0];

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const preserveAdminUserForm = (req) => {
    const { password, confirmPassword, ...safeFormData } = req.body;
    req.flash('formData', safeFormData);
};

const normalizeUserForm = (body) => {
    return {
        firstName: body.firstName?.trim(),
        middleName: body.middleName?.trim() || '',
        lastName: body.lastName?.trim(),
        username: body.username?.trim().toLowerCase(),
        email: body.email?.trim().toLowerCase(),
        role: body.role,
        accountStatus: body.accountStatus || 'Active',
        dateOfBirth: body.dateOfBirth,
        phoneNumber: body.phoneNumber?.trim(),
        bio: body.bio?.trim() || '',
        address: {
            street: body.address?.street?.trim(),
            city: body.address?.city?.trim(),
            state: body.address?.state,
            zipCode: body.address?.zipCode?.trim()
        }
    };
};

const validateUserForm = (data) => {
    if (!data.firstName || !data.lastName || !data.username || !data.email || !data.role ||
        !data.dateOfBirth || !data.phoneNumber || !data.address.street || !data.address.city ||
        !data.address.state || !data.address.zipCode) {
        return 'Please fill in all required fields.';
    }

    if (!validRoles.includes(data.role)) {
        return 'Invalid role selected.';
    }

    if (!validAccountStatuses.includes(data.accountStatus)) {
        return 'Invalid account status selected.';
    }

    if (!/^[a-zA-Z0-9_]{3,20}$/.test(data.username)) {
        return 'Username must be 3-20 letters, numbers, or underscores.';
    }

    if (!isUSPhoneNumber(data.phoneNumber)) {
        return 'Phone Number must use US format, like (555) 555-5555.';
    }

    if (!isUSZipCode(data.address.zipCode)) {
        return 'Zip Code must be a valid US format, like 12345 or 12345-6789.';
    }

    return null;
};

const userHasDeleteBlockers = (blockers) => {
    return blockers.ownedListings > 0 ||
        blockers.moderatedListings > 0 ||
        blockers.createdCategories > 0 ||
        blockers.approvedCategories > 0;
};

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
        const { role, accountStatus, search, sort } = req.query;

        if (accountStatus && !validAccountStatuses.includes(accountStatus)) {
            req.flash('error_msg', 'Invalid account status filter.');
            return res.redirect('/admin/users');
        }

        const usersWithStats = await userRepository.listUsers({ role, accountStatus, search, sort });

        res.render('admin/users', {
            title: 'Manage Users',
            users: usersWithStats,
            filters: { role, accountStatus, search, sort },
            user: getUser(req)
        });

    } catch (error) {
        console.error('Admin Users Error:', error);
        req.flash('error_msg', 'Error loading users.');
        res.redirect('/dashboard');
    }
};

// --- 7. CREATE USER PAGE ---
export const getCreateUser = (req, res) => {
    res.render('admin/user-form', {
        title: 'Create User',
        mode: 'create',
        formAction: '/admin/users/create',
        formData: res.locals.formData || {},
        user: getUser(req)
    });
};

// --- 8. CREATE USER ---
export const createUser = async (req, res) => {
    try {
        const data = normalizeUserForm(req.body);
        const { password, confirmPassword } = req.body;
        const validationMessage = validateUserForm(data);

        if (validationMessage) {
            req.flash('error_msg', validationMessage);
            preserveAdminUserForm(req);
            return res.redirect('/admin/users/create');
        }

        if (!password || password.length < 8) {
            req.flash('error_msg', 'Password must be at least 8 characters.');
            preserveAdminUserForm(req);
            return res.redirect('/admin/users/create');
        }

        if (password !== confirmPassword) {
            req.flash('error_msg', 'Passwords do not match.');
            preserveAdminUserForm(req);
            return res.redirect('/admin/users/create');
        }

        const existingUser = await userRepository.findByEmailOrUsername(data.email, data.username);
        if (existingUser) {
            req.flash('error_msg', 'Email or Username already registered.');
            preserveAdminUserForm(req);
            return res.redirect('/admin/users/create');
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        await userRepository.create({
            ...data,
            password: hashedPassword
        });

        req.flash('success_msg', 'User created successfully.');
        res.redirect('/admin/users');

    } catch (error) {
        console.error('Create User Error:', error);
        req.flash('error_msg', 'Error creating user.');
        preserveAdminUserForm(req);
        res.redirect('/admin/users/create');
    }
};

// --- 9. EDIT USER PAGE ---
export const getEditUser = async (req, res) => {
    try {
        const targetUser = await userRepository.findById(req.params.id);

        if (!targetUser) {
            req.flash('error_msg', 'User not found.');
            return res.redirect('/admin/users');
        }

        const savedFormData = res.locals.formData || {};
        const formData = Object.keys(savedFormData).length > 0 ? savedFormData : {
            ...targetUser,
            dateOfBirth: formatDateInputValue(targetUser.dateOfBirth)
        };

        res.render('admin/user-form', {
            title: 'Edit User',
            mode: 'edit',
            formAction: `/admin/users/${targetUser.id}/edit`,
            targetUser,
            formData,
            user: getUser(req)
        });

    } catch (error) {
        console.error('Edit User Page Error:', error);
        req.flash('error_msg', 'Error loading user.');
        res.redirect('/admin/users');
    }
};

// --- 10. UPDATE USER ---
export const updateUser = async (req, res) => {
    try {
        const targetUser = await userRepository.findById(req.params.id);

        if (!targetUser) {
            req.flash('error_msg', 'User not found.');
            return res.redirect('/admin/users');
        }

        const data = normalizeUserForm(req.body);
        const { password, confirmPassword } = req.body;
        const validationMessage = validateUserForm(data);

        if (validationMessage) {
            req.flash('error_msg', validationMessage);
            preserveAdminUserForm(req);
            return res.redirect(`/admin/users/${targetUser.id}/edit`);
        }

        if (req.session.userId?.toString() === targetUser.id.toString() && data.role !== 'admin') {
            req.flash('error_msg', 'You cannot demote yourself.');
            preserveAdminUserForm(req);
            return res.redirect(`/admin/users/${targetUser.id}/edit`);
        }

        if (req.session.userId?.toString() === targetUser.id.toString() && data.accountStatus !== 'Active') {
            req.flash('error_msg', 'You cannot block or deactivate your own account.');
            preserveAdminUserForm(req);
            return res.redirect(`/admin/users/${targetUser.id}/edit`);
        }

        if (targetUser.role === 'admin' && targetUser.accountStatus === 'Active' && data.role !== 'admin') {
            const activeAdminCount = await userRepository.countByRoleAndAccountStatus('admin', 'Active');
            if (activeAdminCount <= 1) {
                req.flash('error_msg', 'You must keep at least one active admin account.');
                preserveAdminUserForm(req);
                return res.redirect(`/admin/users/${targetUser.id}/edit`);
            }
        }

        if (targetUser.role === 'admin' && targetUser.accountStatus === 'Active' && data.accountStatus !== 'Active') {
            const activeAdminCount = await userRepository.countByRoleAndAccountStatus('admin', 'Active');
            if (activeAdminCount <= 1) {
                req.flash('error_msg', 'You must keep at least one active admin account.');
                preserveAdminUserForm(req);
                return res.redirect(`/admin/users/${targetUser.id}/edit`);
            }
        }

        if (password || confirmPassword) {
            if (password !== confirmPassword) {
                req.flash('error_msg', 'Passwords do not match.');
                preserveAdminUserForm(req);
                return res.redirect(`/admin/users/${targetUser.id}/edit`);
            }

            if (password.length < 8) {
                req.flash('error_msg', 'Password must be at least 8 characters.');
                preserveAdminUserForm(req);
                return res.redirect(`/admin/users/${targetUser.id}/edit`);
            }
        }

        const existingUser = await userRepository.findByEmailOrUsernameExceptId(data.email, data.username, targetUser.id);
        if (existingUser) {
            req.flash('error_msg', 'Email or Username already registered.');
            preserveAdminUserForm(req);
            return res.redirect(`/admin/users/${targetUser.id}/edit`);
        }

        const updatedUser = await userRepository.updateByAdmin(targetUser.id, data);

        if (password) {
            const hashedPassword = await bcrypt.hash(password, 10);
            await userRepository.updatePassword(targetUser.id, hashedPassword);
        }

        if (req.session.userId?.toString() === targetUser.id.toString()) {
            req.session.userName = `${updatedUser.firstName} ${updatedUser.lastName}`;
            req.session.userRole = updatedUser.role;
        }

        req.flash('success_msg', 'User updated successfully.');
        res.redirect('/admin/users');

    } catch (error) {
        console.error('Update User Error:', error);
        req.flash('error_msg', 'Error updating user.');
        preserveAdminUserForm(req);
        res.redirect(`/admin/users/${req.params.id}/edit`);
    }
};

// --- 11. UPDATE USER ROLE ---
export const updateUserRole = async (req, res) => {
    try {
        const { role } = req.body;
        const targetUser = await userRepository.findById(req.params.id);

        if (!targetUser) {
            req.flash('error_msg', 'User not found.');
            return res.redirect('/admin/users');
        }

        if (!validRoles.includes(role)) {
            req.flash('error_msg', 'Invalid role selected.');
            return res.redirect('/admin/users');
        }

        // Prevent self-demotion
        if (req.session.userId?.toString() === req.params.id && role !== 'admin') {
            req.flash('error_msg', 'You cannot demote yourself.');
            return res.redirect('/admin/users');
        }

        if (targetUser.role === 'admin' && targetUser.accountStatus === 'Active' && role !== 'admin') {
            const activeAdminCount = await userRepository.countByRoleAndAccountStatus('admin', 'Active');
            if (activeAdminCount <= 1) {
                req.flash('error_msg', 'You must keep at least one active admin account.');
                return res.redirect('/admin/users');
            }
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

// --- 12. UPDATE USER ACCOUNT STATUS ---
export const updateUserAccountStatus = async (req, res) => {
    try {
        const { accountStatus } = req.body;
        const targetUser = await userRepository.findById(req.params.id);

        if (!targetUser) {
            req.flash('error_msg', 'User not found.');
            return res.redirect('/admin/users');
        }

        if (!validAccountStatuses.includes(accountStatus)) {
            req.flash('error_msg', 'Invalid account status selected.');
            return res.redirect('/admin/users');
        }

        if (req.session.userId?.toString() === targetUser.id.toString() && accountStatus !== 'Active') {
            req.flash('error_msg', 'You cannot block or deactivate your own account.');
            return res.redirect('/admin/users');
        }

        if (targetUser.role === 'admin' && targetUser.accountStatus === 'Active' && accountStatus !== 'Active') {
            const activeAdminCount = await userRepository.countByRoleAndAccountStatus('admin', 'Active');
            if (activeAdminCount <= 1) {
                req.flash('error_msg', 'You must keep at least one active admin account.');
                return res.redirect('/admin/users');
            }
        }

        await userRepository.updateAccountStatus(targetUser.id, accountStatus);

        req.flash('success_msg', `User account status updated to ${accountStatus}.`);
        res.redirect('/admin/users');

    } catch (error) {
        console.error('Update Account Status Error:', error);
        req.flash('error_msg', 'Error updating account status.');
        res.redirect('/admin/users');
    }
};

// --- 13. DELETE USER ---
export const deleteUser = async (req, res) => {
    try {
        const targetUser = await userRepository.findById(req.params.id);

        if (!targetUser) {
            req.flash('error_msg', 'User not found.');
            return res.redirect('/admin/users');
        }

        if (req.session.userId?.toString() === targetUser.id.toString()) {
            req.flash('error_msg', 'You cannot delete your own account while logged in.');
            return res.redirect('/admin/users');
        }

        if (targetUser.role === 'admin' && targetUser.accountStatus === 'Active') {
            const activeAdminCount = await userRepository.countByRoleAndAccountStatus('admin', 'Active');
            if (activeAdminCount <= 1) {
                req.flash('error_msg', 'You must keep at least one active admin account.');
                return res.redirect('/admin/users');
            }
        }

        const blockers = await userRepository.getUserDeleteBlockers(targetUser.id);
        if (userHasDeleteBlockers(blockers)) {
            req.flash('error_msg', 'User cannot be deleted because they are connected to listings or categories.');
            return res.redirect('/admin/users');
        }

        await userRepository.deleteById(targetUser.id);
        req.flash('success_msg', 'User deleted successfully.');
        res.redirect('/admin/users');

    } catch (error) {
        console.error('Delete User Error:', error);
        req.flash('error_msg', 'Error deleting user.');
        res.redirect('/admin/users');
    }
};

// --- 14. SYSTEM STATS ---
export const getStats = async (req, res) => {
    try {
        const stats = {
            users: {
                total: await userRepository.countAll(),
                students: await userRepository.countByRole('student'),
                admins: await userRepository.countByRole('admin'),
                active: await userRepository.countByAccountStatus('Active'),
                blocked: await userRepository.countByAccountStatus('Blocked'),
                deactivated: await userRepository.countByAccountStatus('Deactivated')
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
