import Category from '../models/Category.js';
import Listing from '../models/Listing.js';
import { CreateCategoryDTO, UpdateCategoryDTO } from '../dtos/CategoryDTO.js';
import { UserDTO } from '../dtos/UserDTO.js';
import iconLibrary from '../data/iconLibrary.js';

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
        const categoriesData = await Category.find({})
            .populate('createdBy', 'firstName lastName username')
            .sort({ name: 1 })
            .lean();

        // Process Data
        const categories = await Promise.all(categoriesData.map(async (cat) => {
            const count = await Listing.countDocuments({ category: cat._id, status: 'Active' });

            let reviewStatus = 'Stable';
            if (cat.pendingStatus === 'Pending Review') reviewStatus = 'Update Requested';
            if (cat.status === 'Proposed') reviewStatus = 'New Proposal';

            const creator = cat.createdBy ? new UserDTO(cat.createdBy) : null;

            return { ...cat, listingCount: count, reviewStatus, createdBy: creator };
        }));

        res.render('categories/index', {
            title: 'Categories',
            categories,
            user: getUser(req),
            formatDate: (date) => date ? new Date(date).toLocaleDateString() : 'N/A'
        });

    } catch (error) {
        console.error('🔴 Category Index Error:', error);
        req.flash('error_msg', 'Error loading categories.');
        res.redirect('/dashboard');
    }
};

// --- 2. DETAILS ---
export const getDetails = async (req, res) => {
    try {
        const category = await Category.findById(req.params.id)
            .populate('createdBy', 'firstName lastName');

        if (!category) {
            req.flash('error_msg', 'Category not found.');
            return res.redirect('/categories');
        }

        const listings = await Listing.find({ category: category._id, status: 'Active' })
            .populate('owner', 'firstName lastName')
            .sort({ createdAt: -1 })
            .limit(10)
            .lean();

        res.render('categories/details', {
            title: category.name,
            category,
            listings,
            user: getUser(req),
            formatDate: (date) => date ? new Date(date).toLocaleDateString() : 'N/A'
        });

    } catch (error) {
        console.error('🔴 Category Details Error:', error);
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
        icons: iconLibrary
    });
};

export const postCreate = async (req, res) => {
    try {
        const data = CreateCategoryDTO(req.body);

        if (!data.name) {
            req.flash('error_msg', 'Category Name is required.');
            req.flash('formData', req.body);
            return res.redirect('/categories/create');
        }

        // Case-insensitive check (e.g., "Books" == "books")
        const existing = await Category.findOne({
            name: { $regex: new RegExp(`^${data.name}$`, 'i') }
        });

        if (existing) {
            req.flash('error_msg', `Category "${data.name}" already exists.`);
            req.flash('formData', req.body);
            return res.redirect('/categories/create');
        }

        const isAdmin = req.session.userRole === 'admin';

        await Category.create({
            ...data,
            createdBy: req.session.userId,
            status: isAdmin ? (req.body.status || 'Active') : 'Proposed',
            approvedBy: isAdmin ? req.session.userId : null,
            approvedAt: isAdmin ? Date.now() : null
        });

        req.flash('success_msg', isAdmin
            ? 'Category created successfully.'
            : 'Category suggestion submitted for review.');
        res.redirect('/categories');

    } catch (error) {
        console.error('🔴 Category Create Error:', error);
        req.flash('error_msg', 'Error creating category.');
        req.flash('formData', req.body);
        res.redirect('/categories/create');
    }
};

// --- 4. EDIT ---
export const getEdit = async (req, res) => {
    try {
        const category = await Category.findById(req.params.id);
        if (!category) {
            req.flash('error_msg', 'Category not found.');
            return res.redirect('/categories');
        }

        res.render('categories/edit', {
            title: 'Edit Category',
            user: getUser(req),
            category: req.flash('formData')[0] || category,
            icons: iconLibrary
        });

    } catch (error) {
        console.error('🔴 Category Edit Error:', error);
        res.redirect('/categories');
    }
};

export const postEdit = async (req, res) => {
    const { id } = req.params;
    try {
        const data = UpdateCategoryDTO(req.body);

        // Ensure name doesn't conflict with OTHER categories (excluding self)
        if (data.name) {
            const existing = await Category.findOne({
                name: { $regex: new RegExp(`^${data.name}$`, 'i') },
                _id: { $ne: id }
            });
            if (existing) {
                req.flash('error_msg', `Category name "${data.name}" is taken.`);
                req.flash('formData', req.body);
                return res.redirect(`/categories/edit/${id}`);
            }
        }

        const category = await Category.findById(id);
        if (!category) {
            req.flash('error_msg', 'Category not found.');
            return res.redirect('/categories');
        }

        if (req.session.userRole === 'admin') {
            // Admin: Direct update
            Object.assign(category, data);
            category.pendingName = undefined;
            category.pendingDescription = undefined;
            category.pendingIcon = undefined;
            category.pendingStatus = 'None';
            req.flash('success_msg', 'Category updated successfully.');
        } else {
            // Student: Submit for review (shadow state)
            category.pendingName = data.name;
            category.pendingDescription = data.description;
            category.pendingIcon = data.icon;
            category.pendingStatus = 'Pending Review';
            req.flash('success_msg', 'Changes submitted for review.');
        }

        await category.save();
        res.redirect('/categories');

    } catch (error) {
        console.error('🔴 Category Edit Error:', error);
        req.flash('error_msg', 'Update failed.');
        req.flash('formData', req.body);
        res.redirect(`/categories/edit/${id}`);
    }
};

// --- 5. DELETE (Admin Only) ---
export const deleteCategory = async (req, res) => {
    try {
        const category = await Category.findById(req.params.id);

        if (!category) {
            req.flash('error_msg', 'Category not found.');
            return res.redirect('/categories');
        }

        // Check if category has active listings
        const listingCount = await Listing.countDocuments({ category: req.params.id });
        if (listingCount > 0) {
            req.flash('error_msg', `Cannot delete: ${listingCount} listings use this category.`);
            return res.redirect('/categories');
        }

        await Category.findByIdAndDelete(req.params.id);
        req.flash('success_msg', 'Category deleted.');

    } catch (error) {
        console.error('🔴 Category Delete Error:', error);
        req.flash('error_msg', 'Delete failed.');
    }
    res.redirect('/categories');
};

// --- 6. UPDATE STATUS (Admin Only) ---
export const updateStatus = async (req, res) => {
    try {
        const { status } = req.body;
        await Category.findByIdAndUpdate(req.params.id, {
            status: status,
            approvedBy: req.session.userId,
            approvedAt: Date.now()
        });
        req.flash('success_msg', 'Category status updated.');

    } catch (error) {
        console.error('🔴 Category Status Error:', error);
        req.flash('error_msg', 'Status update failed.');
    }
    res.redirect('/categories');
};

// --- 7. APPROVE PENDING CHANGES (Admin Only) ---
export const approvePendingChanges = async (req, res) => {
    try {
        const category = await Category.findById(req.params.id);

        if (!category) {
            req.flash('error_msg', 'Category not found.');
            return res.redirect('/categories');
        }

        // Apply pending changes to live data
        if (category.pendingName) category.name = category.pendingName;
        if (category.pendingDescription) category.description = category.pendingDescription;
        if (category.pendingIcon) category.icon = category.pendingIcon;

        // Clear pending state
        category.pendingName = undefined;
        category.pendingDescription = undefined;
        category.pendingIcon = undefined;
        category.pendingStatus = 'None';

        // Update audit trail
        category.approvedBy = req.session.userId;
        category.approvedAt = Date.now();

        await category.save();
        req.flash('success_msg', 'Pending changes approved.');

    } catch (error) {
        console.error('🔴 Category Approve Error:', error);
        req.flash('error_msg', 'Approval failed.');
    }
    res.redirect('/categories');
};

// --- 8. REJECT PENDING CHANGES (Admin Only) ---
export const rejectPendingChanges = async (req, res) => {
    try {
        await Category.findByIdAndUpdate(req.params.id, {
            pendingName: undefined,
            pendingDescription: undefined,
            pendingIcon: undefined,
            pendingStatus: 'Rejected'
        });
        req.flash('success_msg', 'Pending changes rejected.');

    } catch (error) {
        console.error('🔴 Category Reject Error:', error);
        req.flash('error_msg', 'Rejection failed.');
    }
    res.redirect('/categories');
};
