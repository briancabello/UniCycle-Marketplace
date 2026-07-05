export const LISTING_STATUSES = Object.freeze({
    DRAFT: 'Draft',
    PENDING: 'Pending',
    ACTIVE: 'Active',
    SOLD: 'Sold',
    PRIVATE: 'Private',
    REJECTED: 'Rejected'
});

export const VALID_LISTING_STATUS_UPDATES = Object.freeze([
    LISTING_STATUSES.DRAFT,
    LISTING_STATUSES.PENDING,
    LISTING_STATUSES.ACTIVE,
    LISTING_STATUSES.SOLD,
    LISTING_STATUSES.PRIVATE
]);

export const MAX_LISTING_IMAGES = 5;

export const canManageListing = (listing, currentUser) => {
    if (!listing || !currentUser) return false;
    return listing.ownerId?.toString() === currentUser.id?.toString() ||
        currentUser.role === 'admin';
};

export const canViewListing = (listing, currentUser) => {
    if (!listing) return false;
    if (listing.status === LISTING_STATUSES.ACTIVE) return true;
    return canManageListing(listing, currentUser);
};

export const canUploadListingImages = (listing, currentUser) => {
    if (!listing || !currentUser) return false;
    return listing.ownerId?.toString() === currentUser.id?.toString();
};

export const remainingImageSlots = (listing) => {
    return MAX_LISTING_IMAGES - (listing.images?.length || 0);
};
