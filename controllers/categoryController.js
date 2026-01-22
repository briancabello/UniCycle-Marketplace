import Category from '../models/Category.js';
import Listing from '../models/Listing.js';
import { CreateCategoryDTO, UpdateCategoryDTO } from '../dtos/CategoryDTO.js';
import { UserDTO } from '../dtos/UserDTO.js';
import iconLibrary from '../data/iconLibrary.js';

const getUser = (req) => req.session.userId ? {
    _id: req.session.userId,
    role: req.session.userRole,
    name: req.session.userName
} : null;

// --- 1. INDEX (List View) ---
export const getIndex = async (req, res) => {
    try {
        const categoriesData = await Category.find({})
            .populate('createdBy')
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
        console.error('Index Error:', error);
        res.redirect('/dashboard');
    }
};

// --- 2. DETAILS ---
export const getDetails = async (req, res) => {
    try {
        const category = await Category.findById(req.params.id).populate('createdBy', 'name');
        if (!category) {
            req.flash('error_msg', 'Category not found.');
            return res.redirect('/categories');
        }
        const listings = await Listing.find({ category: category._id, status: 'Active' }).limit(5);
        res.render('categories/details', {
            title: category.name,
            category,
            listings,
            user: getUser(req),
            formatDate: (date) => date ? new Date(date).toLocaleDateString() : 'N/A'
        });
    } catch (error) {
        console.error('Details Error:', error);
        res.redirect('/categories');
    }
};

// --- 3. CREATE ---
export const getCreate = (req, res) => {
    res.render('categories/create', {
        title: 'Create Category',
        user: getUser(req),
        category: req.flash('formData')[0] || {},
        icons: iconLibrary // Pass Icons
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

        req.flash('success_msg', isAdmin ? 'Category created successfully.' : 'Category suggestion submitted for review.');
        res.redirect('/categories');

    } catch (error) {
        console.error('Create Error:', error);
        req.flash('error_msg', 'Error creating category.');
        req.flash('formData', req.body);
        res.redirect('/categories/create');
    }
};

// --- 4. EDIT ---
export const getEdit = async (req, res) => {
    try {
        const category = await Category.findById(req.params.id);
        if (!category) return res.redirect('/categories');

        res.render('categories/edit', {
            title: 'Edit Category',
            user: getUser(req),
            category: req.flash('formData')[0] || category,
            icons: iconLibrary // Pass Icons
        });
    } catch (error) {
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
                _id: { $ne: id } // Exclude current ID
            });
            if (existing) {
                req.flash('error_msg', `Category name "${data.name}" is taken.`);
                req.flash('formData', req.body);
                return res.redirect(`/categories/edit/${id}`);
            }
        }

        const category = await Category.findById(id);
        if (!category) return res.redirect('/categories');

        if (req.session.userRole === 'admin') {
            Object.assign(category, data);
            category.pendingName = undefined;
            category.pendingDescription = undefined;
            category.pendingStatus = 'None';
            req.flash('success_msg', 'Category updated successfully.');
        } else {
            category.pendingName = data.name;
            category.pendingDescription = data.description;
            category.pendingStatus = 'Pending Review';
            req.flash('success_msg', 'Changes submitted for review.');
        }

        await category.save();
        res.redirect('/categories');

    } catch (error) {
        console.error('Edit Error:', error);
        req.flash('error_msg', 'Update failed.');
        req.flash('formData', req.body);
        res.redirect(`/categories/edit/${id}`);
    }
};

// --- 5. ADMIN UTILS ---
export const deleteCategory = async (req, res) => {
    try {
        await Category.findByIdAndDelete(req.params.id);
        req.flash('success_msg', 'Category deleted.');
    } catch (error) {
        req.flash('error_msg', 'Delete failed.');
    }
    res.redirect('/categories');
};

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
        req.flash('error_msg', 'Status update failed.');
    }
    res.redirect('/categories');
};