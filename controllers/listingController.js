import Listing from '../models/Listing.js';
import Category from '../models/Category.js';
import { CreateListingDTO, UpdateListingDTO, ListingDisplayDTO } from '../dtos/ListingDTO.js';
import fs from 'fs';
import path from 'path';

/**
 * Helper: Get user context from session
 */
const getUser = (req) => req.session.userId ? {
    _id: req.session.userId,
    role: req.session.userRole,
    name: req.session.userName
} : null;

// --- 1. BROWSE ALL LISTINGS ---
export const getIndex = async (req, res) => {
    try {
        const { category, search, sort, condition, minPrice, maxPrice } = req.query;

        // Build query
        let query = { status: 'Active' };

        if (category) {
            query.category = category;
        }

        if (search) {
            query.$or = [
                { title: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } }
            ];
        }

        if (condition) {
            query.condition = condition;
        }

        if (minPrice || maxPrice) {
            query['price.asking'] = {};
            if (minPrice) query['price.asking'].$gte = parseFloat(minPrice);
            if (maxPrice) query['price.asking'].$lte = parseFloat(maxPrice);
        }

        // Build sort options
        let sortOption = { createdAt: -1 }; // Default: newest first
        if (sort === 'price_asc') sortOption = { 'price.asking': 1 };
        if (sort === 'price_desc') sortOption = { 'price.asking': -1 };
        if (sort === 'oldest') sortOption = { createdAt: 1 };

        // Execute query
        const listings = await Listing.find(query)
            .populate('category', 'name icon')
            .populate('owner', 'firstName lastName')
            .sort(sortOption)
            .lean();

        // Get all active categories for filter dropdown
        const categories = await Category.find({ status: 'Active' })
            .sort({ name: 1 })
            .lean();

        res.render('listings/index', {
            title: 'Browse Listings',
            listings,
            categories,
            filters: { category, search, sort, condition, minPrice, maxPrice },
            user: getUser(req)
        });

    } catch (error) {
        console.error('🔴 Listings Index Error:', error);
        req.flash('error_msg', 'Error loading listings.');
        res.redirect('/');
    }
};

// --- 2. LISTING DETAILS ---
export const getDetails = async (req, res) => {
    try {
        const listing = await Listing.findById(req.params.id)
            .populate('category', 'name icon')
            .populate('owner', 'firstName lastName email phoneNumber createdAt');

        if (!listing) {
            req.flash('error_msg', 'Listing not found.');
            return res.redirect('/listings');
        }

        // Only show active listings to non-owners
        const isOwner = req.session.userId?.toString() === listing.owner._id.toString();
        const isAdmin = req.session.userRole === 'admin';

        if (listing.status !== 'Active' && !isOwner && !isAdmin) {
            req.flash('error_msg', 'This listing is not available.');
            return res.redirect('/listings');
        }

        // Increment view count (only for non-owners)
        if (!isOwner) {
            await Listing.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } });
        }

        // Get related listings (same category, excluding current)
        const relatedListings = await Listing.find({
            category: listing.category._id,
            _id: { $ne: listing._id },
            status: 'Active'
        })
            .limit(4)
            .lean();

        res.render('listings/details', {
            title: listing.title,
            listing,
            relatedListings,
            isOwner,
            user: getUser(req)
        });

    } catch (error) {
        console.error('🔴 Listing Details Error:', error);
        req.flash('error_msg', 'Error loading listing details.');
        res.redirect('/listings');
    }
};

// --- 3. CREATE LISTING ---
export const getCreateListing = async (req, res) => {
    try {
        const categories = await Category.find({ status: 'Active' })
            .sort({ name: 1 })
            .lean();

        res.render('listings/create', {
            title: 'Sell Item',
            categories,
            formData: req.flash('formData')[0] || {},
            user: getUser(req)
        });

    } catch (error) {
        console.error('🔴 Create Listing Error:', error);
        res.redirect('/dashboard');
    }
};

export const postCreateListing = async (req, res) => {
    try {
        const data = CreateListingDTO(req.body, req.session.userId);

        // Validate required fields
        if (!data.title || !data.description || !data.category) {
            req.flash('error_msg', 'Please fill in all required fields.');
            req.flash('formData', req.body);
            return res.redirect('/listings/create');
        }

        // Verify category exists
        const categoryExists = await Category.findById(data.category);
        if (!categoryExists) {
            req.flash('error_msg', 'Invalid category selected.');
            req.flash('formData', req.body);
            return res.redirect('/listings/create');
        }

        const newListing = new Listing(data);
        await newListing.save();

        req.flash('success_msg', 'Item draft created! Now upload your images.');
        res.redirect(`/listings/upload/${newListing._id}`);

    } catch (error) {
        console.error('🔴 Create Listing Error:', error);
        req.flash('error_msg', 'Error creating listing. Please try again.');
        req.flash('formData', req.body);
        res.redirect('/listings/create');
    }
};

// --- 4. EDIT LISTING ---
export const getEditListing = async (req, res) => {
    try {
        const listing = await Listing.findById(req.params.id);

        if (!listing) {
            req.flash('error_msg', 'Listing not found.');
            return res.redirect('/dashboard');
        }

        // Check ownership (or admin)
        const isOwner = req.session.userId?.toString() === listing.owner.toString();
        const isAdmin = req.session.userRole === 'admin';

        if (!isOwner && !isAdmin) {
            req.flash('error_msg', 'You do not have permission to edit this listing.');
            return res.redirect('/dashboard');
        }

        const categories = await Category.find({ status: 'Active' })
            .sort({ name: 1 })
            .lean();

        res.render('listings/edit', {
            title: 'Edit Listing',
            listing,
            categories,
            user: getUser(req)
        });

    } catch (error) {
        console.error('🔴 Edit Listing Error:', error);
        res.redirect('/dashboard');
    }
};

export const postEditListing = async (req, res) => {
    try {
        const listing = await Listing.findById(req.params.id);

        if (!listing) {
            req.flash('error_msg', 'Listing not found.');
            return res.redirect('/dashboard');
        }

        // Check ownership (or admin)
        const isOwner = req.session.userId?.toString() === listing.owner.toString();
        const isAdmin = req.session.userRole === 'admin';

        if (!isOwner && !isAdmin) {
            req.flash('error_msg', 'You do not have permission to edit this listing.');
            return res.redirect('/dashboard');
        }

        const data = UpdateListingDTO(req.body);
        Object.assign(listing, data);

        await listing.save();
        req.flash('success_msg', 'Listing updated successfully.');
        res.redirect(`/listings/${listing._id}`);

    } catch (error) {
        console.error('🔴 Edit Listing Error:', error);
        req.flash('error_msg', 'Error updating listing.');
        res.redirect(`/listings/edit/${req.params.id}`);
    }
};

// --- 5. DELETE LISTING ---
export const deleteListing = async (req, res) => {
    try {
        const listing = await Listing.findById(req.params.id);

        if (!listing) {
            req.flash('error_msg', 'Listing not found.');
            return res.redirect('/dashboard');
        }

        // Check ownership (or admin)
        const isOwner = req.session.userId?.toString() === listing.owner.toString();
        const isAdmin = req.session.userRole === 'admin';

        if (!isOwner && !isAdmin) {
            req.flash('error_msg', 'You do not have permission to delete this listing.');
            return res.redirect('/dashboard');
        }

        // Delete associated images from filesystem
        if (listing.images && listing.images.length > 0) {
            listing.images.forEach(img => {
                const imagePath = path.join(process.cwd(), 'public', img.path);
                if (fs.existsSync(imagePath)) {
                    fs.unlinkSync(imagePath);
                }
            });
        }

        await Listing.findByIdAndDelete(req.params.id);
        req.flash('success_msg', 'Listing deleted successfully.');
        res.redirect('/dashboard');

    } catch (error) {
        console.error('🔴 Delete Listing Error:', error);
        req.flash('error_msg', 'Error deleting listing.');
        res.redirect('/dashboard');
    }
};

// --- 6. IMAGE UPLOAD PAGE ---
export const getUploadImages = async (req, res) => {
    try {
        const listing = await Listing.findById(req.params.id);

        if (!listing) {
            req.flash('error_msg', 'Listing not found.');
            return res.redirect('/dashboard');
        }

        // Check ownership
        if (req.session.userId?.toString() !== listing.owner.toString()) {
            req.flash('error_msg', 'You do not have permission to upload images.');
            return res.redirect('/dashboard');
        }

        res.render('listings/upload', {
            title: 'Upload Images',
            listing,
            user: getUser(req)
        });

    } catch (error) {
        console.error('🔴 Upload Page Error:', error);
        res.redirect('/dashboard');
    }
};

export const postUploadImages = async (req, res) => {
    try {
        const listing = await Listing.findById(req.params.id);

        if (!listing) {
            req.flash('error_msg', 'Listing not found.');
            return res.redirect('/dashboard');
        }

        // Check ownership
        if (req.session.userId?.toString() !== listing.owner.toString()) {
            req.flash('error_msg', 'You do not have permission to upload images.');
            return res.redirect('/dashboard');
        }

        // Handle "submit only" case (when max images reached but still Draft)
        if (req.body.submitOnly === 'true') {
            if (listing.status === 'Draft' && listing.images && listing.images.length > 0) {
                listing.status = 'Pending';
                await listing.save();
                req.flash('success_msg', 'Listing submitted for review!');
            } else {
                req.flash('error_msg', 'Please upload at least one image.');
            }
            return res.redirect('/listings/my-listings');
        }

        // Check if files were uploaded
        if (!req.files || req.files.length === 0) {
            req.flash('error_msg', 'Please select at least one image to upload.');
            return res.redirect(`/listings/upload/${req.params.id}`);
        }

        // Add new images to listing
        const newImages = req.files.map(file => ({
            path: `/uploads/listings/${file.filename}`,
            filename: file.filename,
            isApproved: false,
            uploadedAt: new Date()
        }));

        listing.images.push(...newImages);

        // Move from Draft to Pending for moderation (BR-005)
        if (listing.status === 'Draft') {
            listing.status = 'Pending';
        }

        await listing.save();

        console.log(`✅ Uploaded ${newImages.length} images for listing ${listing._id}. Status: ${listing.status}`);

        req.flash('success_msg', `${newImages.length} image(s) uploaded! Your listing is now pending review.`);
        res.redirect('/listings/my-listings');

    } catch (error) {
        console.error('🔴 Upload Error:', error);
        req.flash('error_msg', 'Error uploading images. Please try again.');
        res.redirect(`/listings/upload/${req.params.id}`);
    }
};

// --- 7. DELETE IMAGE ---
export const deleteImage = async (req, res) => {
    try {
        const { id, imageId } = req.params;
        const listing = await Listing.findById(id);

        if (!listing) {
            return res.status(404).json({ error: 'Listing not found' });
        }

        // Check ownership
        if (req.session.userId?.toString() !== listing.owner.toString()) {
            return res.status(403).json({ error: 'Permission denied' });
        }

        const image = listing.images.id(imageId);
        if (!image) {
            return res.status(404).json({ error: 'Image not found' });
        }

        // Delete from filesystem
        const imagePath = path.join(process.cwd(), 'public', image.path);
        if (fs.existsSync(imagePath)) {
            fs.unlinkSync(imagePath);
        }

        // Remove from document
        listing.images.pull(imageId);
        await listing.save();

        res.json({ success: true });

    } catch (error) {
        console.error('🔴 Delete Image Error:', error);
        res.status(500).json({ error: 'Error deleting image' });
    }
};

// --- 8. UPDATE LISTING STATUS ---
export const updateStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const listing = await Listing.findById(req.params.id);

        if (!listing) {
            req.flash('error_msg', 'Listing not found.');
            return res.redirect('/dashboard');
        }

        // Check ownership (or admin)
        const isOwner = req.session.userId?.toString() === listing.owner.toString();
        const isAdmin = req.session.userRole === 'admin';

        if (!isOwner && !isAdmin) {
            req.flash('error_msg', 'Permission denied.');
            return res.redirect('/dashboard');
        }

        // Validate status transitions
        const validStatuses = ['Draft', 'Pending', 'Active', 'Sold', 'Private'];
        if (!validStatuses.includes(status)) {
            req.flash('error_msg', 'Invalid status.');
            return res.redirect('/dashboard');
        }

        listing.status = status;
        await listing.save();

        req.flash('success_msg', `Listing marked as ${status}.`);
        res.redirect('/dashboard');

    } catch (error) {
        console.error('🔴 Status Update Error:', error);
        req.flash('error_msg', 'Error updating status.');
        res.redirect('/dashboard');
    }
};

// --- 9. MY LISTINGS PAGE ---
export const getMyListings = async (req, res) => {
    try {
        const { status, sort } = req.query;

        let query = { owner: req.session.userId };
        if (status) query.status = status;

        let sortOption = { createdAt: -1 };
        if (sort === 'price_asc') sortOption = { 'price.asking': 1 };
        if (sort === 'price_desc') sortOption = { 'price.asking': -1 };

        const listings = await Listing.find(query)
            .populate('category', 'name icon')
            .sort(sortOption)
            .lean();

        // Calculate stats
        const allListings = await Listing.find({ owner: req.session.userId }).lean();
        const stats = {
            total: allListings.length,
            active: allListings.filter(l => l.status === 'Active').length,
            pending: allListings.filter(l => l.status === 'Pending').length,
            drafts: allListings.filter(l => l.status === 'Draft').length,
            sold: allListings.filter(l => l.status === 'Sold').length
        };

        res.render('listings/my-listings', {
            title: 'My Listings',
            listings,
            stats,
            filters: { status, sort },
            user: getUser(req)
        });

    } catch (error) {
        console.error('🔴 My Listings Error:', error);
        req.flash('error_msg', 'Error loading your listings.');
        res.redirect('/dashboard');
    }
};
