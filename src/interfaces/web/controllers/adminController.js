import { STAFF_ROLES } from '../../../domain/users/userRules.js';
import { getCurrentUser, preserveSafeFormData, syncSessionUser } from '../session/currentUser.js';

const staffRoles = Object.values(STAFF_ROLES);

export const createAdminController = ({ adminUseCases }) => ({
    async getApprovals(req, res) {
        try {
            const result = await adminUseCases.getApprovals();
            res.render('admin/approvals', {
                title: 'Pending Approvals',
                pendingListings: result.value.pendingListings,
                pendingCategories: result.value.pendingCategories,
                activeTab: req.query.tab === 'categories' ? 'categories' : 'listings',
                user: getCurrentUser(req)
            });
        } catch (error) {
            console.error('Admin Approvals Error:', error);
            req.flash('error_msg', 'Error loading approvals.');
            res.redirect('/dashboard');
        }
    },

    async approveListing(req, res) {
        try {
            const result = await adminUseCases.approveListing(req.params.id, req.session.userId);
            req.flash(result.ok ? 'success_msg' : 'error_msg', result.ok ? result.value.message : result.error.message);
        } catch (error) {
            console.error('Approve Listing Error:', error);
            req.flash('error_msg', 'Error approving listing.');
        }
        res.redirect('/admin/approvals?tab=listings');
    },

    async rejectListing(req, res) {
        try {
            const result = await adminUseCases.rejectListing(req.params.id, req.session.userId, req.body.reason);
            req.flash(result.ok ? 'success_msg' : 'error_msg', result.ok ? result.value.message : result.error.message);
        } catch (error) {
            console.error('Reject Listing Error:', error);
            req.flash('error_msg', 'Error rejecting listing.');
        }
        res.redirect('/admin/approvals?tab=listings');
    },

    async approveCategory(req, res) {
        try {
            const result = await adminUseCases.approveCategory(req.params.id, req.session.userId);
            req.flash(result.ok ? 'success_msg' : 'error_msg', result.ok ? 'Category approved.' : result.error.message);
        } catch (error) {
            console.error('Approve Category Error:', error);
            req.flash('error_msg', 'Error approving category.');
        }
        res.redirect('/admin/approvals?tab=categories');
    },

    async rejectCategory(req, res) {
        try {
            const result = await adminUseCases.rejectCategory(req.params.id, req.session.userId);
            req.flash(result.ok ? 'success_msg' : 'error_msg', result.ok ? result.value.message : result.error.message);
        } catch (error) {
            console.error('Reject Category Error:', error);
            req.flash('error_msg', 'Error rejecting category.');
        }
        res.redirect('/admin/approvals?tab=categories');
    },

    async getUsers(req, res) {
        try {
            const { role, accountStatus, search, sort, page } = req.query;
            const result = await adminUseCases.listUsers({ role, accountStatus, search, sort, page });

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                return res.redirect('/admin/users');
            }

            res.render('admin/users', {
                title: 'Manage Users',
                users: result.value.users,
                filters: result.value.filters,
                pagination: result.value.pagination,
                user: getCurrentUser(req)
            });
        } catch (error) {
            console.error('Admin Users Error:', error);
            req.flash('error_msg', 'Error loading users.');
            res.redirect('/dashboard');
        }
    },

    getCreateUser(req, res) {
        res.render('admin/user-form', {
            title: 'Create User',
            mode: 'create',
            formAction: '/admin/users/create',
            formData: res.locals.formData || {},
            staffRoles,
            user: getCurrentUser(req)
        });
    },

    async createUser(req, res) {
        try {
            const result = await adminUseCases.createUser(req.body);

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                preserveSafeFormData(req, ['password', 'confirmPassword']);
                return res.redirect('/admin/users/create');
            }

            req.flash('success_msg', 'User created successfully.');
            res.redirect('/admin/users');
        } catch (error) {
            console.error('Create User Error:', error);
            req.flash('error_msg', 'Error creating user.');
            preserveSafeFormData(req, ['password', 'confirmPassword']);
            res.redirect('/admin/users/create');
        }
    },

    async getEditUser(req, res) {
        try {
            const result = await adminUseCases.getEditableUser(req.params.id);

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                return res.redirect('/admin/users');
            }

            const savedFormData = res.locals.formData || {};
            const formData = Object.keys(savedFormData).length > 0 ? savedFormData : result.value.formData;

            res.render('admin/user-form', {
                title: 'Edit User',
                mode: 'edit',
                formAction: `/admin/users/${result.value.targetUser.id}/edit`,
                targetUser: result.value.targetUser,
                formData,
                staffRoles,
                user: getCurrentUser(req)
            });
        } catch (error) {
            console.error('Edit User Page Error:', error);
            req.flash('error_msg', 'Error loading user.');
            res.redirect('/admin/users');
        }
    },

    async updateUser(req, res) {
        try {
            const result = await adminUseCases.updateUser(req.params.id, req.body, req.user);

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                preserveSafeFormData(req, ['password', 'confirmPassword']);
                return res.redirect(`/admin/users/${req.params.id}/edit`);
            }

            if (req.session.userId?.toString() === result.value.user.id.toString()) {
                syncSessionUser(req, result.value.user);
            }

            req.flash('success_msg', 'User updated successfully.');
            res.redirect('/admin/users');
        } catch (error) {
            console.error('Update User Error:', error);
            req.flash('error_msg', 'Error updating user.');
            preserveSafeFormData(req, ['password', 'confirmPassword']);
            res.redirect(`/admin/users/${req.params.id}/edit`);
        }
    },

    async updateUserRole(req, res) {
        try {
            const result = await adminUseCases.updateUserRole(req.params.id, req.body.role, req.user);
            req.flash(result.ok ? 'success_msg' : 'error_msg', result.ok ? `User role updated to ${req.body.role}.` : result.error.message);
        } catch (error) {
            console.error('Update Role Error:', error);
            req.flash('error_msg', 'Error updating user role.');
        }
        res.redirect('/admin/users');
    },

    async updateUserAccountStatus(req, res) {
        try {
            const result = await adminUseCases.updateUserAccountStatus(
                req.params.id,
                req.body.accountStatus,
                req.user
            );
            req.flash(result.ok ? 'success_msg' : 'error_msg',
                result.ok ? `User account status updated to ${req.body.accountStatus}.` : result.error.message);
        } catch (error) {
            console.error('Update Account Status Error:', error);
            req.flash('error_msg', 'Error updating account status.');
        }
        res.redirect('/admin/users');
    },

    async deleteUser(req, res) {
        try {
            const result = await adminUseCases.deleteUser(req.params.id, req.user);
            req.flash(result.ok ? 'success_msg' : 'error_msg', result.ok ? 'User deleted successfully.' : result.error.message);
        } catch (error) {
            console.error('Delete User Error:', error);
            req.flash('error_msg', 'Error deleting user.');
        }
        res.redirect('/admin/users');
    },

    async getStats(req, res) {
        try {
            const result = await adminUseCases.getStats();
            res.render('admin/stats', {
                title: 'System Statistics',
                stats: result.value.stats,
                recentListings: result.value.recentListings,
                recentUsers: result.value.recentUsers,
                trends: result.value.trends,
                user: getCurrentUser(req)
            });
        } catch (error) {
            console.error('Admin Stats Error:', error);
            req.flash('error_msg', 'Error loading statistics.');
            res.redirect('/dashboard');
        }
    }
});
