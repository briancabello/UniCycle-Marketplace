import express from 'express';
import {
    handleUploadError,
    uploadListingImages,
    validateUploadedImageSignatures
} from '../../../infrastructure/storage/multerListingUpload.js';
import { MAX_LISTING_IMAGES } from '../../../domain/listings/listingRules.js';

export const createListingRoutes = ({ listingController, authMiddleware }) => {
    const router = express.Router();

    router.get('/', listingController.getIndex);
    router.get('/latest', listingController.getLatest);
    router.get('/budget', listingController.getBudget);
    router.get('/like-new', listingController.getLikeNew);
    router.get('/my-listings', authMiddleware.isAuthenticated, listingController.getMyListings);
    router.get('/saved', authMiddleware.isAuthenticated, authMiddleware.isStudent, listingController.getSavedListings);
    router.post('/favorite/:id', authMiddleware.isAuthenticated, authMiddleware.isStudent, listingController.postToggleFavorite);
    router.get('/create', authMiddleware.isAuthenticated, authMiddleware.isStudent, listingController.getCreateListing);
    router.post('/create', authMiddleware.isAuthenticated, authMiddleware.isStudent, listingController.postCreateListing);
    router.get('/upload/:id', authMiddleware.isAuthenticated, listingController.getUploadImages);
    router.post('/upload/:id',
        authMiddleware.isAuthenticated,
        uploadListingImages.array('images', MAX_LISTING_IMAGES),
        validateUploadedImageSignatures,
        handleUploadError,
        listingController.postUploadImages);
    router.get('/edit/:id', authMiddleware.isAuthenticated, listingController.getEditListing);
    router.post('/edit/:id', authMiddleware.isAuthenticated, listingController.postEditListing);
    router.post('/delete/:id', authMiddleware.isAuthenticated, listingController.deleteListing);
    router.post('/status/:id', authMiddleware.isAuthenticated, listingController.updateStatus);
    router.delete('/:id/images/:imageId', authMiddleware.isAuthenticated, listingController.deleteImage);
    router.get('/:id', listingController.getDetails);

    return router;
};
