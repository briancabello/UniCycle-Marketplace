import express from 'express';
import {
    getIndex,
    getDetails,
    getCreateListing,
    postCreateListing,
    getEditListing,
    postEditListing,
    deleteListing,
    getUploadImages,
    postUploadImages,
    deleteImage,
    updateStatus,
    getMyListings
} from '../controllers/listingController.js';
import { isAuthenticated, isStudent } from '../middleware/auth.js';
import { uploadListingImages, handleUploadError } from '../config/multer.js';

export const listingRoutes = express.Router();

// --- Public Routes ---
listingRoutes.get('/', getIndex);

// --- Authenticated Routes ---
// My Listings
listingRoutes.get('/my-listings', isAuthenticated, getMyListings);

// Create Listing (Students Only)
listingRoutes.get('/create', isAuthenticated, isStudent, getCreateListing);
listingRoutes.post('/create', isAuthenticated, isStudent, postCreateListing);

// Upload Images
listingRoutes.get('/upload/:id', isAuthenticated, getUploadImages);
listingRoutes.post('/upload/:id',
    isAuthenticated,
    uploadListingImages.array('images', 5),
    handleUploadError,
    postUploadImages
);

// Edit Listing
listingRoutes.get('/edit/:id', isAuthenticated, getEditListing);
listingRoutes.post('/edit/:id', isAuthenticated, postEditListing);

// Delete Listing
listingRoutes.post('/delete/:id', isAuthenticated, deleteListing);

// Update Status
listingRoutes.post('/status/:id', isAuthenticated, updateStatus);

// Delete Image (AJAX)
listingRoutes.delete('/:id/images/:imageId', isAuthenticated, deleteImage);

// --- Listing Details (must be last to avoid route conflicts) ---
listingRoutes.get('/:id', getDetails);
