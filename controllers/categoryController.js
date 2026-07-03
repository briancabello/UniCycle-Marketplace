import { CreateCategoryDTO, UpdateCategoryDTO } from '../dtos/CategoryDTO.js';
import { UserDTO } from '../dtos/UserDTO.js';
import iconLibrary from '../data/iconLibrary.js';
import { categoryRepository } from '../repositories/categoryRepository.js';
import { marketplaceReadRepository } from '../repositories/marketplaceReadRepository.js';
import { normalizeLucideIconName, prepareIconPickerItems } from '../utils/lucideIcons.js';

/**
 * Helper: Get user context from session
 */
const getUser = (req) => req.session.userId ? {
    _id: req.session.userId,
    role: req.session.userRole,
    name: req.session.userName
} : null;

// --- 1. INDEX (List View) ---
export const getIndex = async (req, res) => {
    try {
        const categoriesData = await categoryRepository.findAllWithCounts();

        // Process Data
        const categories = categoriesData.map((cat) => {
            let reviewStatus = 'Stable';
            if (cat.pendingStatus === 'Pending Review') reviewStatus = 'Update Requested';
            if (cat.status === 'Proposed') reviewStatus = 'New Proposal';

            const creator = cat.createdBy ? new UserDTO(cat.createdBy) : null;

            return { ...cat, reviewStatus, createdBy: creator };
        });

        res.render('categories/index', {
            title: 'Categories',
            categories,
            user: getUser(req),
            formatDate: (date) => date ? new Date(date).toLocaleDateString() : 'N/A'
        });

    } catch (error) {
        console.error('Category Index Error:', error);
        req.flash('error_msg', 'Error loading categories.');
        res.redirect('/dashboard');
    }
};

// --- 2. DETAILS ---
export const getDetails = async (req, res) => {
    try {
        const category = await categoryRepository.findById(req.params.id);

        if (!category) {
            req.flash('error_msg', 'Category not found.');
            return res.redirect('/categories');
        }

        const listings = await marketplaceReadRepository.getActiveListings({
            category: category.id
        });

        res.render('categories/details', {
            title: category.name,
            category,
            listings,
            user: getUser(req),
            formatDate: (date) => date ? new Date(date).toLocaleDateString() : 'N/A'
        });

    } catch (error) {
        console.error('Category Details Error:', error);
        req.flash('error_msg', 'Error loading category details.');
        res.redirect('/categories');
    }
};

// --- 3. CREATE ---
export const getCreate = (req, res) => {
    res.render('categories/create', {
        title: 'Create Category',
        user: getUser(req),
        category: req.flash('formData')[0] || {},
        icons: prepareIconPickerItems(iconLibrary)
    });
};

export const postCreate = async (req, res) => {
    try {
        const data = CreateCategoryDTO(req.body);
        data.icon = normalizeLucideIconName(data.icon);

        if (!data.name) {
            req.flash('error_msg', 'Category Name is required.');
            req.flash('formData', req.body);
            return res.redirect('/categories/create');
        }

        // Case-insensitive check (e.g., "Books" == "books")
        const existing = await categoryRepository.findByName(data.name);

        if (existing) {
            req.flash('error_msg', `Category "${data.name}" already exists.`);
            req.flash('formData', req.body);
            return res.redirect('/categories/create');
        }

        const isAdmin = req.session.userRole === 'admin';

        await categoryRepository.create({
            ...data,
            createdBy: req.session.userId,
            status: isAdmin ? (req.body.status || 'Active') : 'Proposed',
            approvedBy: isAdmin ? req.session.userId : null,
            approvedAt: isAdmin ? new Date() : null
        });

        req.flash('success_msg', isAdmin
            ? 'Category created successfully.'
            : 'Category suggestion submitted for review.');
        res.redirect('/categories');

    } catch (error) {
        console.error('Category Create Error:', error);
        req.flash('error_msg', 'Error creating category.');
        req.flash('formData', req.body);
        res.redirect('/categories/create');
    }
};

// --- 4. EDIT ---
export const getEdit = async (req, res) => {
    try {
        const category = await categoryRepository.findById(req.params.id);
        if (!category) {
            req.flash('error_msg', 'Category not found.');
            return res.redirect('/categories');
        }

        res.render('categories/edit', {
            title: 'Edit Category',
            user: getUser(req),
            category: req.flash('formData')[0] || category,
            icons: prepareIconPickerItems(iconLibrary)
        });

    } catch (error) {
        console.error('Category Edit Error:', error);
        res.redirect('/categories');
    }
};

export const postEdit = async (req, res) => {
    const { id } = req.params;
    try {
        const data = UpdateCategoryDTO(req.body);
        data.icon = normalizeLucideIconName(data.icon);

        // Ensure name doesn't conflict with OTHER categories (excluding self)
        if (data.name) {
            const existing = await categoryRepository.findByName(data.name, id);
            if (existing) {
                req.flash('error_msg', `Category name "${data.name}" is taken.`);
                req.flash('formData', req.body);
                return res.redirect(`/categories/edit/${id}`);
            }
        }

        const category = await categoryRepository.findById(id);
        if (!category) {
            req.flash('error_msg', 'Category not found.');
            return res.redirect('/categories');
        }

        if (req.session.userRole === 'admin') {
            // Admin: Direct update
            await categoryRepository.updateDirect(id, {
                ...data,
                status: data.status || category.status
            }, req.session.userId);
            req.flash('success_msg', 'Category updated successfully.');
        } else {
            // Student: Submit for review (shadow state)
            await categoryRepository.submitPendingChanges(id, data);
            req.flash('success_msg', 'Changes submitted for review.');
        }

        res.redirect('/categories');

    } catch (error) {
        console.error('Category Edit Error:', error);
        req.flash('error_msg', 'Update failed.');
        req.flash('formData', req.body);
        res.redirect(`/categories/edit/${id}`);
    }
};

// --- 5. DELETE (Admin Only) ---
export const deleteCategory = async (req, res) => {
    try {
        const category = await categoryRepository.findById(req.params.id);

        if (!category) {
            req.flash('error_msg', 'Category not found.');
            return res.redirect('/categories');
        }

        // Check if category has active listings
        const listingCount = await categoryRepository.countListings(req.params.id);
        if (listingCount > 0) {
            req.flash('error_msg', `Cannot delete: ${listingCount} listings use this category.`);
            return res.redirect('/categories');
        }

        await categoryRepository.deleteById(req.params.id);
        req.flash('success_msg', 'Category deleted.');

    } catch (error) {
        console.error('Category Delete Error:', error);
        req.flash('error_msg', 'Delete failed.');
    }
    res.redirect('/categories');
};

// --- 6. UPDATE STATUS (Admin Only) ---
export const updateStatus = async (req, res) => {
    try {
        const { status } = req.body;
        await categoryRepository.updateStatus(req.params.id, status, req.session.userId);
        req.flash('success_msg', 'Category status updated.');

    } catch (error) {
        console.error('Category Status Error:', error);
        req.flash('error_msg', 'Status update failed.');
    }
    res.redirect('/categories');
};

// --- 7. APPROVE PENDING CHANGES (Admin Only) ---
export const approvePendingChanges = async (req, res) => {
    try {
        const category = await categoryRepository.findById(req.params.id);

        if (!category) {
            req.flash('error_msg', 'Category not found.');
            return res.redirect('/categories');
        }

        await categoryRepository.approvePendingChanges(req.params.id, req.session.userId);
        req.flash('success_msg', 'Pending changes approved.');

    } catch (error) {
        console.error('Category Approve Error:', error);
        req.flash('error_msg', 'Approval failed.');
    }
    res.redirect('/categories');
};

// --- 8. REJECT PENDING CHANGES (Admin Only) ---
export const rejectPendingChanges = async (req, res) => {
    try {
        await categoryRepository.rejectPendingChanges(req.params.id);
        req.flash('success_msg', 'Pending changes rejected.');

    } catch (error) {
        console.error('Category Reject Error:', error);
        req.flash('error_msg', 'Rejection failed.');
    }
    res.redirect('/categories');
};
