import {
    canManageListing,
    canUploadListingImages,
    canViewListing,
    LISTING_STATUSES,
    remainingImageSlots,
    VALID_LISTING_STATUS_UPDATES
} from '../../domain/listings/listingRules.js';
import { fail, ok } from '../../shared/result.js';

const toCreateListingData = (body, userId) => ({
    title: body.title ? body.title.trim() : null,
    description: body.description ? body.description.trim() : null,
    category: body.category || null,
    price: {
        retail: parseFloat(body.retailPrice) || 0,
        asking: parseFloat(body.askingPrice) || 0
    },
    condition: body.condition || 'Good',
    meetupLocation: body.meetupLocation ? body.meetupLocation.trim() : 'Campus Center',
    owner: userId,
    status: LISTING_STATUSES.DRAFT
});

const toUpdateListingData = (body) => {
    const data = {};

    if (body.title) data.title = body.title.trim();
    if (body.description) data.description = body.description.trim();
    if (body.category) data.category = body.category;
    if (body.retailPrice !== undefined) {
        data.price = data.price || {};
        data.price.retail = parseFloat(body.retailPrice);
    }
    if (body.askingPrice !== undefined) {
        data.price = data.price || {};
        data.price.asking = parseFloat(body.askingPrice);
    }
    if (body.condition) data.condition = body.condition;
    if (body.meetupLocation) data.meetupLocation = body.meetupLocation.trim();
    if (body.status) data.status = body.status;

    return data;
};

const sortOwnedListings = (listings, sort) => {
    if (sort === 'price_asc') {
        return [...listings].sort((a, b) => a.price.asking - b.price.asking);
    }

    if (sort === 'price_desc') {
        return [...listings].sort((a, b) => b.price.asking - a.price.asking);
    }

    return listings;
};

export const createListingUseCases = ({
    listingRepository,
    marketplaceReadRepository,
    listingImageStorage
}) => ({
    async browseListings(filters) {
        const listings = await marketplaceReadRepository.getActiveListings(filters);
        const categories = await marketplaceReadRepository.getAllActiveCategories();
        return ok({ listings, categories, filters });
    },

    async viewListing(id, currentUser) {
        const listing = await listingRepository.findById(id);
        if (!listing) {
            return fail('Listing not found.', 'LISTING_NOT_FOUND');
        }

        if (!canViewListing(listing, currentUser)) {
            return fail('This listing is not available.', 'LISTING_NOT_AVAILABLE');
        }

        const isOwner = currentUser?.id?.toString() === listing.ownerId?.toString();
        if (!isOwner) {
            await listingRepository.incrementViews(id);
            listing.views += 1;
        }

        const relatedListings = listing.category
            ? await listingRepository.getRelatedActiveListings(listing.category.id, listing.id, 4)
            : [];

        return ok({ listing, relatedListings, isOwner });
    },

    async getCreateListingForm() {
        const categories = await marketplaceReadRepository.getAllActiveCategories();
        return ok({ categories });
    },

    async createListing(input, ownerId) {
        const data = toCreateListingData(input, ownerId);

        if (!data.title || !data.description || !data.category) {
            return fail('Please fill in all required fields.', 'INVALID_LISTING');
        }

        const categoryExists = await listingRepository.findActiveCategoryById(data.category);
        if (!categoryExists) {
            return fail('Invalid category selected.', 'INVALID_CATEGORY');
        }

        const listing = await listingRepository.create(data);
        return ok({ listing });
    },

    async getEditableListing(id, currentUser) {
        const listing = await listingRepository.findById(id);
        if (!listing) {
            return fail('Listing not found.', 'LISTING_NOT_FOUND');
        }

        if (!canManageListing(listing, currentUser)) {
            return fail('You do not have permission to edit this listing.', 'LISTING_FORBIDDEN');
        }

        const categories = await marketplaceReadRepository.getAllActiveCategories();
        return ok({ listing, categories });
    },

    async updateListing(id, input, currentUser) {
        const listing = await listingRepository.findById(id);
        if (!listing) {
            return fail('Listing not found.', 'LISTING_NOT_FOUND');
        }

        if (!canManageListing(listing, currentUser)) {
            return fail('You do not have permission to edit this listing.', 'LISTING_FORBIDDEN');
        }

        const updatedListing = await listingRepository.update(id, toUpdateListingData(input));
        return ok({ listing: updatedListing || listing });
    },

    async deleteListing(id, currentUser) {
        const listing = await listingRepository.findById(id);
        if (!listing) {
            return fail('Listing not found.', 'LISTING_NOT_FOUND');
        }

        if (!canManageListing(listing, currentUser)) {
            return fail('You do not have permission to delete this listing.', 'LISTING_FORBIDDEN');
        }

        listingImageStorage.removeListingImages(listing.images);
        await listingRepository.deleteById(id);
        return ok();
    },

    async getUploadListing(id, currentUser) {
        const listing = await listingRepository.findById(id);
        if (!listing) {
            return fail('Listing not found.', 'LISTING_NOT_FOUND');
        }

        if (!canUploadListingImages(listing, currentUser)) {
            return fail('You do not have permission to upload images.', 'LISTING_FORBIDDEN');
        }

        return ok({ listing });
    },

    async uploadListingImages(id, files, input, currentUser) {
        const listing = await listingRepository.findById(id);
        if (!listing) {
            listingImageStorage.removeUploadedFiles(files);
            return fail('Listing not found.', 'LISTING_NOT_FOUND');
        }

        if (!canUploadListingImages(listing, currentUser)) {
            listingImageStorage.removeUploadedFiles(files);
            return fail('You do not have permission to upload images.', 'LISTING_FORBIDDEN');
        }

        if (input.submitOnly === 'true') {
            if (listing.status === LISTING_STATUSES.DRAFT && listing.images?.length > 0) {
                await listingRepository.updateStatus(listing.id, LISTING_STATUSES.PENDING);
                return ok({ submittedOnly: true });
            }

            return fail('Please upload at least one image.', 'IMAGE_REQUIRED');
        }

        if (!files || files.length === 0) {
            return fail('Please select at least one image to upload.', 'IMAGE_REQUIRED');
        }

        const slots = remainingImageSlots(listing);
        if (slots <= 0 || files.length > slots) {
            listingImageStorage.removeUploadedFiles(files);
            return fail(`You can upload ${slots} more image(s).`, 'IMAGE_LIMIT_EXCEEDED');
        }

        const images = listingImageStorage.toListingImages(files);
        await listingRepository.addImages(listing.id, images);

        if (listing.status === LISTING_STATUSES.DRAFT) {
            await listingRepository.updateStatus(listing.id, LISTING_STATUSES.PENDING);
        }

        return ok({ uploadedCount: images.length });
    },

    async deleteListingImage(listingId, imageId, currentUser) {
        const listing = await listingRepository.findById(listingId);
        if (!listing) {
            return fail('Listing not found.', 'LISTING_NOT_FOUND');
        }

        if (!canUploadListingImages(listing, currentUser)) {
            return fail('Permission denied.', 'LISTING_FORBIDDEN');
        }

        const image = await listingRepository.findImageById(listingId, imageId);
        if (!image) {
            return fail('Image not found.', 'IMAGE_NOT_FOUND');
        }

        listingImageStorage.removeStoredImage(image);
        await listingRepository.deleteImage(listingId, imageId);
        return ok();
    },

    async updateListingStatus(id, status, currentUser) {
        const listing = await listingRepository.findById(id);
        if (!listing) {
            return fail('Listing not found.', 'LISTING_NOT_FOUND');
        }

        if (!canManageListing(listing, currentUser)) {
            return fail('Permission denied.', 'LISTING_FORBIDDEN');
        }

        if (!VALID_LISTING_STATUS_UPDATES.includes(status)) {
            return fail('Invalid status.', 'INVALID_LISTING_STATUS');
        }

        await listingRepository.updateStatus(listing.id, status);
        return ok();
    },

    async getMyListings(userId, filters = {}) {
        let listings = await marketplaceReadRepository.getUserListings(userId);

        if (filters.status) {
            listings = listings.filter((listing) => listing.status === filters.status);
        }

        listings = sortOwnedListings(listings, filters.sort);
        const stats = await marketplaceReadRepository.getUserListingStats(userId);

        return ok({ listings, stats, filters });
    }
});
