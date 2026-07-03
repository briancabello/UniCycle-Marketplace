import { CreateListingDTO, UpdateListingDTO, ListingDisplayDTO } from '../dtos/ListingDTO.js';
import { marketplaceReadRepository } from '../repositories/marketplaceReadRepository.js';
import { listingRepository } from '../repositories/listingRepository.js';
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

        const listings = await marketplaceReadRepository.getActiveListings({
            category,
            search,
            sort,
            condition,
            minPrice,
            maxPrice
        });
        const categories = await marketplaceReadRepository.getAllActiveCategories();

        res.render('listings/index', {
            title: 'Browse Listings',
            listings,
            categories,
            filters: { category, search, sort, condition, minPrice, maxPrice },
            user: getUser(req)
        });

    } catch (error) {
        console.error('Listings Index Error:', error);
        req.flash('error_msg', 'Error loading listings.');
        res.redirect('/');
    }
};

// --- 2. LISTING DETAILS ---
export const getDetails = async (req, res) => {
    try {
        const listing = await listingRepository.findById(req.params.id);

        if (!listing) {
            req.flash('error_msg', 'Listing not found.');
            return res.redirect('/listings');
        }

        // Only show active listings to non-owners
        const isOwner = req.session.userId?.toString() === listing.ownerId?.toString();
        const isAdmin = req.session.userRole === 'admin';

        if (listing.status !== 'Active' && !isOwner && !isAdmin) {
            req.flash('error_msg', 'This listing is not available.');
            return res.redirect('/listings');
        }

        // Increment view count (only for non-owners)
        if (!isOwner) {
            await listingRepository.incrementViews(req.params.id);
            listing.views += 1;
        }

        // Get related listings (same category, excluding current)
        const relatedListings = listing.category
            ? await listingRepository.getRelatedActiveListings(listing.category.id, listing.id, 4)
            : [];

        res.render('listings/details', {
            title: listing.title,
            listing,
            relatedListings,
            isOwner,
            user: getUser(req)
        });

    } catch (error) {
        console.error('Listing Details Error:', error);
        req.flash('error_msg', 'Error loading listing details.');
        res.redirect('/listings');
    }
};

// --- 3. CREATE LISTING ---
export const getCreateListing = async (req, res) => {
    try {
        const categories = await marketplaceReadRepository.getAllActiveCategories();

        res.render('listings/create', {
            title: 'Sell Item',
            categories,
            formData: req.flash('formData')[0] || {},
            user: getUser(req)
        });

    } catch (error) {
        console.error('Create Listing Error:', error);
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
        const categoryExists = await listingRepository.findActiveCategoryById(data.category);
        if (!categoryExists) {
            req.flash('error_msg', 'Invalid category selected.');
            req.flash('formData', req.body);
            return res.redirect('/listings/create');
        }

        const newListing = await listingRepository.create(data);

        req.flash('success_msg', 'Item draft created! Now upload your images.');
        res.redirect(`/listings/upload/${newListing._id}`);

    } catch (error) {
        console.error('Create Listing Error:', error);
        req.flash('error_msg', 'Error creating listing. Please try again.');
        req.flash('formData', req.body);
        res.redirect('/listings/create');
    }
};

// --- 4. EDIT LISTING ---
export const getEditListing = async (req, res) => {
    try {
        const listing = await listingRepository.findById(req.params.id);

        if (!listing) {
            req.flash('error_msg', 'Listing not found.');
            return res.redirect('/dashboard');
        }

        // Check ownership (or admin)
        const isOwner = req.session.userId?.toString() === listing.ownerId?.toString();
        const isAdmin = req.session.userRole === 'admin';

        if (!isOwner && !isAdmin) {
            req.flash('error_msg', 'You do not have permission to edit this listing.');
            return res.redirect('/dashboard');
        }

        const categories = await marketplaceReadRepository.getAllActiveCategories();

        res.render('listings/edit', {
            title: 'Edit Listing',
            listing,
            categories,
            user: getUser(req)
        });

    } catch (error) {
        console.error('Edit Listing Error:', error);
        res.redirect('/dashboard');
    }
};

export const postEditListing = async (req, res) => {
    try {
        const listing = await listingRepository.findById(req.params.id);

        if (!listing) {
            req.flash('error_msg', 'Listing not found.');
            return res.redirect('/dashboard');
        }

        // Check ownership (or admin)
        const isOwner = req.session.userId?.toString() === listing.ownerId?.toString();
        const isAdmin = req.session.userRole === 'admin';

        if (!isOwner && !isAdmin) {
            req.flash('error_msg', 'You do not have permission to edit this listing.');
            return res.redirect('/dashboard');
        }

        const data = UpdateListingDTO(req.body);

        await listingRepository.update(req.params.id, data);
        req.flash('success_msg', 'Listing updated successfully.');
        res.redirect(`/listings/${listing._id}`);

    } catch (error) {
        console.error('Edit Listing Error:', error);
        req.flash('error_msg', 'Error updating listing.');
        res.redirect(`/listings/edit/${req.params.id}`);
    }
};

// --- 5. DELETE LISTING ---
export const deleteListing = async (req, res) => {
    try {
        const listing = await listingRepository.findById(req.params.id);

        if (!listing) {
            req.flash('error_msg', 'Listing not found.');
            return res.redirect('/dashboard');
        }

        // Check ownership (or admin)
        const isOwner = req.session.userId?.toString() === listing.ownerId?.toString();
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

        await listingRepository.deleteById(req.params.id);
        req.flash('success_msg', 'Listing deleted successfully.');
        res.redirect('/dashboard');

    } catch (error) {
        console.error('Delete Listing Error:', error);
        req.flash('error_msg', 'Error deleting listing.');
        res.redirect('/dashboard');
    }
};

// --- 6. IMAGE UPLOAD PAGE ---
export const getUploadImages = async (req, res) => {
    try {
        const listing = await listingRepository.findById(req.params.id);

        if (!listing) {
            req.flash('error_msg', 'Listing not found.');
            return res.redirect('/dashboard');
        }

        // Check ownership
        if (req.session.userId?.toString() !== listing.ownerId?.toString()) {
            req.flash('error_msg', 'You do not have permission to upload images.');
            return res.redirect('/dashboard');
        }

        res.render('listings/upload', {
            title: 'Upload Images',
            listing,
            user: getUser(req)
        });

    } catch (error) {
        console.error('Upload Page Error:', error);
        res.redirect('/dashboard');
    }
};

export const postUploadImages = async (req, res) => {
    try {
        const listing = await listingRepository.findById(req.params.id);

        if (!listing) {
            req.flash('error_msg', 'Listing not found.');
            return res.redirect('/dashboard');
        }

        // Check ownership
        if (req.session.userId?.toString() !== listing.ownerId?.toString()) {
            req.flash('error_msg', 'You do not have permission to upload images.');
            return res.redirect('/dashboard');
        }

        // Handle "submit only" case (when max images reached but still Draft)
        if (req.body.submitOnly === 'true') {
            if (listing.status === 'Draft' && listing.images && listing.images.length > 0) {
                await listingRepository.updateStatus(listing.id, 'Pending');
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

        const remainingSlots = 5 - (listing.images ? listing.images.length : 0);
        if (remainingSlots <= 0 || req.files.length > remainingSlots) {
            req.files.forEach(file => {
                if (fs.existsSync(file.path)) {
                    fs.unlinkSync(file.path);
                }
            });
            req.flash('error_msg', `You can upload ${remainingSlots} more image(s).`);
            return res.redirect(`/listings/upload/${req.params.id}`);
        }

        // Add new images to listing
        const newImages = req.files.map(file => ({
            path: `/uploads/listings/${file.filename}`,
            filename: file.filename,
            isApproved: false,
            uploadedAt: new Date()
        }));

        await listingRepository.addImages(listing.id, newImages);

        // Move from Draft to Pending for moderation (BR-005)
        if (listing.status === 'Draft') {
            await listingRepository.updateStatus(listing.id, 'Pending');
        }

        console.log(`Uploaded ${newImages.length} images for listing ${listing._id}. Status: ${listing.status}`);

        req.flash('success_msg', `${newImages.length} image(s) uploaded! Your listing is now pending review.`);
        res.redirect('/listings/my-listings');

    } catch (error) {
        console.error('Upload Error:', error);
        req.flash('error_msg', 'Error uploading images. Please try again.');
        res.redirect(`/listings/upload/${req.params.id}`);
    }
};

// --- 7. DELETE IMAGE ---
export const deleteImage = async (req, res) => {
    try {
        const { id, imageId } = req.params;
        const listing = await listingRepository.findById(id);

        if (!listing) {
            return res.status(404).json({ error: 'Listing not found' });
        }

        // Check ownership
        if (req.session.userId?.toString() !== listing.ownerId?.toString()) {
            return res.status(403).json({ error: 'Permission denied' });
        }

        const image = await listingRepository.findImageById(id, imageId);
        if (!image) {
            return res.status(404).json({ error: 'Image not found' });
        }

        // Delete from filesystem
        const imagePath = path.join(process.cwd(), 'public', image.path);
        if (fs.existsSync(imagePath)) {
            fs.unlinkSync(imagePath);
        }

        await listingRepository.deleteImage(id, imageId);

        res.json({ success: true });

    } catch (error) {
        console.error('Delete Image Error:', error);
        res.status(500).json({ error: 'Error deleting image' });
    }
};

// --- 8. UPDATE LISTING STATUS ---
export const updateStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const listing = await listingRepository.findById(req.params.id);

        if (!listing) {
            req.flash('error_msg', 'Listing not found.');
            return res.redirect('/listings/my-listings');
        }

        // Check ownership (or admin)
        const isOwner = req.session.userId?.toString() === listing.ownerId?.toString();
        const isAdmin = req.session.userRole === 'admin';

        if (!isOwner && !isAdmin) {
            req.flash('error_msg', 'Permission denied.');
            return res.redirect('/listings/my-listings');
        }

        // Validate status transitions
        const validStatuses = ['Draft', 'Pending', 'Active', 'Sold', 'Private'];
        if (!validStatuses.includes(status)) {
            req.flash('error_msg', 'Invalid status.');
            return res.redirect('/listings/my-listings');
        }

        await listingRepository.updateStatus(listing.id, status);

        req.flash('success_msg', `Listing marked as ${status}.`);
        res.redirect('/listings/my-listings');

    } catch (error) {
        console.error('Status Update Error:', error);
        req.flash('error_msg', 'Error updating status.');
        res.redirect('/listings/my-listings');
    }
};

// --- 9. MY LISTINGS PAGE ---
export const getMyListings = async (req, res) => {
    try {
        const { status, sort } = req.query;

        let listings = await marketplaceReadRepository.getUserListings(req.session.userId);

        if (status) {
            listings = listings.filter(listing => listing.status === status);
        }

        if (sort === 'price_asc') {
            listings.sort((a, b) => a.price.asking - b.price.asking);
        } else if (sort === 'price_desc') {
            listings.sort((a, b) => b.price.asking - a.price.asking);
        }

        // Calculate stats
        const stats = await marketplaceReadRepository.getUserListingStats(req.session.userId);

        res.render('listings/my-listings', {
            title: 'My Listings',
            listings,
            stats,
            filters: { status, sort },
            user: getUser(req)
        });

    } catch (error) {
        console.error('My Listings Error:', error);
        req.flash('error_msg', 'Error loading your listings.');
        res.redirect('/dashboard');
    }
};
