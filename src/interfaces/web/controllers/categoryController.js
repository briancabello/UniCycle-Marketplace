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
                // Treat the public directory as a landing/public page so it gets the
                // full-width landing shell + the shared landing footer (admins still
                // render in the portal layout regardless of this flag).
                publicPage: true,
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

            // Public model: a category = a filter on the marketplace board. Non-managers
            // are sent to the filtered browse (the canonical surface); managers keep the
            // detail page for category management.
            if (!hasStaffPermission(currentUser, STAFF_PERMISSIONS.MANAGE_CATEGORIES)) {
                return res.redirect(`/listings?category=${encodeURIComponent(req.params.id)}`);
            }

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
            title: 'Add Category',
            user: getCurrentUser(req),
            // formData is already read from flash by globalMiddleware into
            // res.locals (connect-flash clears on read, so don't re-read it here).
            category: res.locals.formData || {},
            nameError: req.flash('nameError')[0] || null,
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
                // Duplicate name surfaces inline under the Name field; other
                // errors use the page banner.
                if (result.error.code === 'CATEGORY_ALREADY_EXISTS') {
                    req.flash('nameError', result.error.message);
                } else {
                    req.flash('error_msg', result.error.message);
                }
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

            // Use the flash values already parsed into res.locals by globalMiddleware
            // (re-reading req.flash here would return empty and wipe the fields).
            const flashedFormData = res.locals.formData && Object.keys(res.locals.formData).length > 0
                ? res.locals.formData
                : null;
            const category = flashedFormData
                ? { ...result.value.category, ...flashedFormData }
                : result.value.category;

            res.render('categories/edit', {
                title: 'Edit Category',
                user: getCurrentUser(req),
                category,
                nameError: req.flash('nameError')[0] || null,
                originalStatus: result.value.category.status,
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
                if (result.error.code === 'CATEGORY_ALREADY_EXISTS') {
                    req.flash('nameError', result.error.message);
                } else {
                    req.flash('error_msg', result.error.message);
                }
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
    }
});
