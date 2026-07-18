import iconLibrary from '../../../../data/iconLibrary.js';
import {
    toCreateCategoryCommand,
    toUpdateCategoryCommand
} from '../commands/categoryCommandMapper.js';
import { UserDTO } from '../dtos/UserDTO.js';
import { getCurrentUser } from '../session/currentUser.js';
import { prepareIconPickerItems } from '../view-helpers/lucideIcons.js';
import { hasStaffPermission, STAFF_PERMISSIONS } from '../../../domain/users/userRules.js';

const withCategoryViewModels = (categories) => {
    return categories.map((category) => ({
        ...category,
        createdBy: category.createdBy ? new UserDTO(category.createdBy) : null
    }));
};

export const createCategoryController = ({ categoryUseCases }) => ({
    async getIndex(req, res) {
        try {
            const currentUser = getCurrentUser(req);
            const result = await categoryUseCases.listCategories(currentUser);

            res.render('categories/index', {
                title: 'Categories',
                categories: withCategoryViewModels(result.value.categories),
                canManageCategories: hasStaffPermission(currentUser, STAFF_PERMISSIONS.MANAGE_CATEGORIES),
                user: currentUser
            });
        } catch (error) {
            console.error('Category Index Error:', error);
            req.flash('error_msg', 'Error loading categories.');
            res.redirect('/dashboard');
        }
    },

    async getDetails(req, res) {
        try {
            const currentUser = getCurrentUser(req);
            const result = await categoryUseCases.viewCategory(req.params.id, currentUser);

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                return res.redirect('/categories');
            }

            res.render('categories/details', {
                title: result.value.category.name,
                category: result.value.category,
                listings: result.value.listings,
                canManageCategories: hasStaffPermission(currentUser, STAFF_PERMISSIONS.MANAGE_CATEGORIES),
                user: currentUser
            });
        } catch (error) {
            console.error('Category Details Error:', error);
            req.flash('error_msg', 'Error loading category details.');
            res.redirect('/categories');
        }
    },

    getCreate(req, res) {
        res.render('categories/create', {
            title: 'Create Category',
            user: getCurrentUser(req),
            category: req.flash('formData')[0] || {},
            canManageCategories: true,
            icons: prepareIconPickerItems(iconLibrary)
        });
    },

    async postCreate(req, res) {
        try {
            const result = await categoryUseCases.createCategory(
                toCreateCategoryCommand(req.body),
                getCurrentUser(req)
            );

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                req.flash('formData', req.body);
                return res.redirect('/categories/create');
            }

            req.flash('success_msg', result.value.message);
            res.redirect('/categories');
        } catch (error) {
            console.error('Category Create Error:', error);
            req.flash('error_msg', 'Error creating category.');
            req.flash('formData', req.body);
            res.redirect('/categories/create');
        }
    },

    async getEdit(req, res) {
        try {
            const result = await categoryUseCases.getEditableCategory(req.params.id, getCurrentUser(req));

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                return res.redirect('/categories');
            }

            res.render('categories/edit', {
                title: 'Edit Category',
                user: getCurrentUser(req),
                category: req.flash('formData')[0] || result.value.category,
                canManageCategories: true,
                icons: prepareIconPickerItems(iconLibrary)
            });
        } catch (error) {
            console.error('Category Edit Error:', error);
            res.redirect('/categories');
        }
    },

    async postEdit(req, res) {
        try {
            const result = await categoryUseCases.updateCategory(
                req.params.id,
                toUpdateCategoryCommand(req.body),
                getCurrentUser(req)
            );

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                req.flash('formData', req.body);
                return res.redirect(`/categories/edit/${req.params.id}`);
            }

            req.flash('success_msg', result.value.message);
            res.redirect('/categories');
        } catch (error) {
            console.error('Category Edit Error:', error);
            req.flash('error_msg', 'Update failed.');
            req.flash('formData', req.body);
            res.redirect(`/categories/edit/${req.params.id}`);
        }
    },

    async deleteCategory(req, res) {
        try {
            const result = await categoryUseCases.deleteCategory(req.params.id, getCurrentUser(req));
            req.flash(result.ok ? 'success_msg' : 'error_msg', result.ok ? 'Category deleted.' : result.error.message);
        } catch (error) {
            console.error('Category Delete Error:', error);
            req.flash('error_msg', 'Delete failed.');
        }
        res.redirect('/categories');
    },

    async updateStatus(req, res) {
        try {
            const result = await categoryUseCases.updateCategoryStatus(req.params.id, req.body.status, getCurrentUser(req));
            req.flash(result.ok ? 'success_msg' : 'error_msg', result.ok ? 'Category status updated.' : result.error.message);
        } catch (error) {
            console.error('Category Status Error:', error);
            req.flash('error_msg', 'Status update failed.');
        }
        res.redirect('/categories');
    },

    async approvePendingChanges(req, res) {
        try {
            const result = await categoryUseCases.approvePendingChanges(req.params.id, getCurrentUser(req));
            req.flash(result.ok ? 'success_msg' : 'error_msg', result.ok ? 'Legacy category review approved.' : result.error.message);
        } catch (error) {
            console.error('Category Approve Error:', error);
            req.flash('error_msg', 'Approval failed.');
        }
        res.redirect('/categories');
    },

    async rejectPendingChanges(req, res) {
        try {
            const result = await categoryUseCases.rejectPendingChanges(req.params.id, getCurrentUser(req));
            req.flash(result.ok ? 'success_msg' : 'error_msg', result.ok ? 'Legacy category review rejected.' : result.error.message);
        } catch (error) {
            console.error('Category Reject Error:', error);
            req.flash('error_msg', 'Rejection failed.');
        }
        res.redirect('/categories');
    }
});
