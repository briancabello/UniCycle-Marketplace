import {
    canManageListing,
    canUploadListingImages,
    canViewListing,
    getListingValidationError,
    hasListingDetailChanges,
    isValidCustomPaymentMethod,
    isValidSalePrice,
    LISTING_ACTIVITY_TYPES,
    LISTING_STATUSES,
    remainingImageSlots,
    SALE_PAYMENT_METHODS,
    VALID_LISTING_CONDITIONS,
    VALID_SALE_PAYMENT_METHODS,
    VALID_SALE_PAYMENT_STATUSES,
    VALID_LISTING_STATUS_UPDATES
} from '../../domain/listings/listingRules.js';
import {
    NOTIFICATION_TARGET_TYPES,
    NOTIFICATION_TYPES
} from '../../domain/notifications/notificationRules.js';
import { fail, ok } from '../../shared/result.js';
import { attachBuyerCandidates } from './saleBuyerCandidates.js';

const sortOwnedListings = (listings, sort) => {
    if (sort === 'price_asc') {
        return [...listings].sort((a, b) => a.price.asking - b.price.asking);
    }

    if (sort === 'price_desc') {
        return [...listings].sort((a, b) => b.price.asking - a.price.asking);
    }

    return listings;
};

const requiresImageReview = (listing) => [
    LISTING_STATUSES.ACTIVE,
    LISTING_STATUSES.SOLD
].includes(listing.status);

export const createListingUseCases = ({
    listingRepository,
    marketplaceReadRepository,
    messagingRepository,
    listingImageStorage,
    unitOfWork
}) => ({
    async browseListings(filters, page) {
        const pageSize = 12;
        const parsedPage = Number.parseInt(page, 10);
        const currentPage = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

        const { listings, total } = await marketplaceReadRepository.getActiveListingsPage({
            ...filters,
            page: currentPage,
            pageSize
        });
        const categories = await marketplaceReadRepository.getAllActiveCategories();
        const totalPages = Math.max(1, Math.ceil(total / pageSize));

        return ok({
            listings,
            categories,
            filters,
            pagination: { page: currentPage, pageSize, total, totalPages }
        });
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
        if (isOwner && listing.status === LISTING_STATUSES.ACTIVE) {
            const candidates = await messagingRepository.listBuyerCandidatesForListings(
                [listing.id],
                currentUser.id
            );
            listing.buyerCandidates = candidates;
        }
        if (!isOwner) {
            await unitOfWork.run(async ({ listingRepository: transactionalListingRepository }) => {
                await transactionalListingRepository.incrementViews(id);
                await transactionalListingRepository.recordActivityEvent(
                    listing.id,
                    LISTING_ACTIVITY_TYPES.VIEW,
                    currentUser?.id || null
                );
            });
            listing.views += 1;
        }

        const relatedListings = listing.category
            ? await listingRepository.getRelatedActiveListings(listing.category.id, listing.id, 4)
            : [];

        return ok({ listing, relatedListings, isOwner });
    },

    async getCreateListingForm() {
        const categories = await marketplaceReadRepository.getAllActiveCategories();
        return ok({ categories, conditions: VALID_LISTING_CONDITIONS });
    },

    async createListing(command) {
        const validationError = getListingValidationError(command);
        if (validationError) {
            return fail(validationError.message, 'INVALID_LISTING', { field: validationError.field });
        }

        const categoryExists = await listingRepository.findActiveCategoryById(command.category);
        if (!categoryExists) {
            return fail('Choose an active category.', 'INVALID_CATEGORY');
        }

        const listing = await listingRepository.create(command);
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
        return ok({ listing, categories, conditions: VALID_LISTING_CONDITIONS });
    },

    async updateListing(id, command, currentUser) {
        const listing = await listingRepository.findById(id);
        if (!listing) {
            return fail('Listing not found.', 'LISTING_NOT_FOUND');
        }

        if (!canManageListing(listing, currentUser)) {
            return fail('You do not have permission to edit this listing.', 'LISTING_FORBIDDEN');
        }

        const validationError = getListingValidationError(command);
        if (validationError) {
            return fail(validationError.message, 'INVALID_LISTING', { field: validationError.field });
        }

        const categoryExists = await listingRepository.findActiveCategoryById(command.category);
        if (!categoryExists) {
            return fail('Choose an active category.', 'INVALID_CATEGORY');
        }

        if (!hasListingDetailChanges(listing, command)) {
            return fail('Make at least one change before saving.', 'NO_LISTING_CHANGES');
        }

        if (listing.status === LISTING_STATUSES.ACTIVE && currentUser.role !== 'admin') {
            const updatedListing = await unitOfWork.run(async ({
                listingRepository: transactionalListingRepository,
                notificationRepository: transactionalNotificationRepository,
                userRepository: transactionalUserRepository
            }) => {
                const pendingListing = await transactionalListingRepository.submitPendingChanges(id, command);
                const adminIds = await transactionalUserRepository.listActiveAdminIds();
                await transactionalNotificationRepository.createForUsers({
                    userIds: adminIds,
                    type: NOTIFICATION_TYPES.LISTING_UPDATE,
                    actorId: currentUser.id,
                    targetType: NOTIFICATION_TARGET_TYPES.LISTING,
                    targetId: listing.id,
                    message: `Listing update for "${command.title || listing.title}" needs review.`
                });
                return pendingListing;
            });

            return ok({ listing: updatedListing, pendingReview: true });
        }

        const updatedListing = await listingRepository.update(id, command);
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

        await unitOfWork.run(async ({ listingRepository: transactionalListingRepository }) => {
            await transactionalListingRepository.deleteById(id);
        });

        listingImageStorage.removeListingImages([
            ...(listing.images || []),
            ...(listing.pendingImages || [])
        ]);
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
                await unitOfWork.run(async ({
                    listingRepository: transactionalListingRepository,
                    notificationRepository: transactionalNotificationRepository,
                    userRepository: transactionalUserRepository
                }) => {
                    await transactionalListingRepository.updateStatus(listing.id, LISTING_STATUSES.PENDING);
                    await transactionalListingRepository.recordStatusEvent({
                        listingId: listing.id,
                        fromStatus: listing.status,
                        toStatus: LISTING_STATUSES.PENDING,
                        changedBy: currentUser.id
                    });
                    const adminIds = await transactionalUserRepository.listActiveAdminIds();
                    await transactionalNotificationRepository.createForUsers({
                        userIds: adminIds,
                        type: NOTIFICATION_TYPES.LISTING_PENDING,
                        actorId: currentUser.id,
                        targetType: NOTIFICATION_TARGET_TYPES.LISTING,
                        targetId: listing.id,
                        message: `New listing "${listing.title}" is awaiting review.`
                    });
                });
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

        try {
            const imageReviewRequired = requiresImageReview(listing);
            const images = listingImageStorage.toListingImages(files).map((image) => ({
                ...image,
                isPending: imageReviewRequired
            }));

            await unitOfWork.run(async ({
                listingRepository: transactionalListingRepository,
                notificationRepository: transactionalNotificationRepository,
                userRepository: transactionalUserRepository
            }) => {
                await transactionalListingRepository.addImages(listing.id, images);

                if (listing.status === LISTING_STATUSES.DRAFT) {
                    await transactionalListingRepository.updateStatus(listing.id, LISTING_STATUSES.PENDING);
                    await transactionalListingRepository.recordStatusEvent({
                        listingId: listing.id,
                        fromStatus: listing.status,
                        toStatus: LISTING_STATUSES.PENDING,
                        changedBy: currentUser.id
                    });
                    const adminIds = await transactionalUserRepository.listActiveAdminIds();
                    await transactionalNotificationRepository.createForUsers({
                        userIds: adminIds,
                        type: NOTIFICATION_TYPES.LISTING_PENDING,
                        actorId: currentUser.id,
                        targetType: NOTIFICATION_TARGET_TYPES.LISTING,
                        targetId: listing.id,
                        message: `New listing "${listing.title}" is awaiting review.`
                    });
                } else if (imageReviewRequired) {
                    await transactionalListingRepository.markPendingImageReview(listing.id);
                    const adminIds = await transactionalUserRepository.listActiveAdminIds();
                    await transactionalNotificationRepository.createForUsers({
                        userIds: adminIds,
                        type: NOTIFICATION_TYPES.LISTING_UPDATE,
                        actorId: currentUser.id,
                        targetType: NOTIFICATION_TARGET_TYPES.LISTING,
                        targetId: listing.id,
                        message: `New photos for "${listing.title}" need review.`
                    });
                }
            });

            return ok({
                uploadedCount: images.length,
                submittedForReview: listing.status === LISTING_STATUSES.DRAFT,
                pendingReview: imageReviewRequired
            });
        } catch (error) {
            listingImageStorage.removeUploadedFiles(files);
            throw error;
        }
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

        if (requiresImageReview(listing) && image.isApproved && !image.isPending && listing.images.length <= 1) {
            return fail(
                'Upload and receive approval for a replacement photo before removing the final public photo.',
                'LAST_APPROVED_IMAGE_REQUIRED'
            );
        }

        if (listing.status === LISTING_STATUSES.PENDING && !image.isPending && listing.images.length <= 1) {
            return fail(
                'A listing under review must keep at least one photo.',
                'LAST_SUBMITTED_IMAGE_REQUIRED'
            );
        }

        await unitOfWork.run(async ({ listingRepository: transactionalListingRepository }) => {
            await transactionalListingRepository.deleteImage(listingId, imageId);
            if (requiresImageReview(listing)) {
                await transactionalListingRepository.clearPendingImageReviewIfEmpty(listingId);
            }
        });

        listingImageStorage.removeStoredImage(image);
        return ok();
    },

    async updateListingStatus(id, command, currentUser) {
        const listing = await listingRepository.findById(id);
        if (!listing) {
            return fail('Listing not found.', 'LISTING_NOT_FOUND');
        }

        if (!canManageListing(listing, currentUser)) {
            return fail('Permission denied.', 'LISTING_FORBIDDEN');
        }

        const status = command?.status;
        if (!VALID_LISTING_STATUS_UPDATES.includes(status)) {
            return fail('Invalid status.', 'INVALID_LISTING_STATUS');
        }

        if (listing.status === status) {
            return fail(`Listing is already ${status.toLowerCase()}.`, 'LISTING_STATUS_UNCHANGED');
        }

        if (currentUser.role !== 'admin' &&
            !(listing.status === LISTING_STATUSES.ACTIVE && status === LISTING_STATUSES.SOLD)) {
            return fail('This status change is not allowed.', 'INVALID_LISTING_TRANSITION');
        }

        const salePrice = command.salePrice;
        if (status === LISTING_STATUSES.SOLD && !isValidSalePrice(salePrice)) {
            return fail('Enter a valid actual sale price.', 'INVALID_SALE_PRICE');
        }
        const normalizedSalePrice = status === LISTING_STATUSES.SOLD
            ? Math.round(salePrice * 100) / 100
            : null;

        const buyerId = status === LISTING_STATUSES.SOLD && command.buyerId != null
            ? Number(command.buyerId)
            : null;
        if (status === LISTING_STATUSES.SOLD && buyerId !== null && !Number.isInteger(buyerId)) {
            return fail('Select a valid buyer.', 'INVALID_SALE_BUYER');
        }

        const paymentStatus = status === LISTING_STATUSES.SOLD ? command.paymentStatus : null;
        if (status === LISTING_STATUSES.SOLD && !VALID_SALE_PAYMENT_STATUSES.includes(paymentStatus)) {
            return fail('Select the payment status.', 'INVALID_PAYMENT_STATUS');
        }

        const paymentMethod = status === LISTING_STATUSES.SOLD ? command.paymentMethod : null;
        if (status === LISTING_STATUSES.SOLD && !VALID_SALE_PAYMENT_METHODS.includes(paymentMethod)) {
            return fail('Select the payment method.', 'INVALID_PAYMENT_METHOD');
        }

        const paymentMethodOther = status === LISTING_STATUSES.SOLD && paymentMethod === SALE_PAYMENT_METHODS.OTHER
            ? command.paymentMethodOther
            : null;
        if (status === LISTING_STATUSES.SOLD && !isValidCustomPaymentMethod(paymentMethod, paymentMethodOther)) {
            return fail('Enter a valid custom payment method.', 'INVALID_CUSTOM_PAYMENT_METHOD');
        }

        const saleDetails = {
            salePrice: normalizedSalePrice,
            buyerId,
            paymentStatus,
            paymentMethod,
            paymentMethodOther
        };

        const statusUpdated = await unitOfWork.run(async ({
            listingRepository: transactionalListingRepository,
            messagingRepository: transactionalMessagingRepository
        }) => {
            if (status === LISTING_STATUSES.SOLD && buyerId !== null) {
                const buyerThread = await transactionalMessagingRepository.findBuyerThreadForListing({
                    listingId: listing.id,
                    buyerId,
                    sellerId: listing.ownerId
                });
                if (!buyerThread) return false;
            }

            if (status === LISTING_STATUSES.SOLD) {
                await transactionalListingRepository.markSold(listing.id, saleDetails);
            } else {
                await transactionalListingRepository.updateStatus(listing.id, status);
            }

            await transactionalListingRepository.recordStatusEvent({
                listingId: listing.id,
                fromStatus: listing.status,
                toStatus: status,
                changedBy: currentUser.id,
                ...saleDetails
            });

            return true;
        });

        if (!statusUpdated) {
            return fail('The selected buyer is not linked to this listing.', 'INVALID_SALE_BUYER');
        }

        return ok({ status, ...saleDetails });
    },

    async getMyListings(userId, filters = {}) {
        let listings = await marketplaceReadRepository.getUserListings(userId);
        const activeListingIds = listings
            .filter(listing => listing.status === LISTING_STATUSES.ACTIVE)
            .map(listing => listing.id);
        const buyerCandidates = await messagingRepository.listBuyerCandidatesForListings(
            activeListingIds,
            userId
        );
        listings = attachBuyerCandidates(listings, buyerCandidates);

        if (filters.status) {
            listings = listings.filter((listing) => listing.status === filters.status);
        }

        listings = sortOwnedListings(listings, filters.sort);
        const stats = await marketplaceReadRepository.getUserListingStats(userId);

        return ok({ listings, stats, filters });
    }
});
