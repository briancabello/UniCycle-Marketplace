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
export const MAX_LISTING_PRICE = 99999999.99;
export const MAX_CUSTOM_PAYMENT_METHOD_LENGTH = 60;

export const SALE_PAYMENT_STATUSES = Object.freeze({
    PAID: 'Paid',
    PENDING: 'Pending'
});

export const SALE_PAYMENT_METHODS = Object.freeze({
    CASH: 'Cash',
    E_TRANSFER: 'E-Transfer',
    VENMO: 'Venmo',
    CASH_APP: 'Cash App',
    TRADE_SWAP: 'Trade / Swap',
    OTHER: 'Other'
});

export const VALID_SALE_PAYMENT_STATUSES = Object.freeze(Object.values(SALE_PAYMENT_STATUSES));
export const VALID_SALE_PAYMENT_METHODS = Object.freeze(Object.values(SALE_PAYMENT_METHODS));

export const LISTING_ACTIVITY_TYPES = Object.freeze({
    VIEW: 'View',
    SAVE: 'Save',
    INQUIRY: 'Inquiry'
});

export const isValidSalePrice = (salePrice) => Number.isFinite(salePrice) &&
    salePrice >= 0 &&
    salePrice <= MAX_LISTING_PRICE;

export const isValidCustomPaymentMethod = (paymentMethod, customMethod) => {
    if (paymentMethod !== SALE_PAYMENT_METHODS.OTHER) return true;
    return typeof customMethod === 'string' &&
        customMethod.length > 0 &&
        customMethod.length <= MAX_CUSTOM_PAYMENT_METHOD_LENGTH;
};

const normalizeListingText = (value) => typeof value === 'string' ? value.trim() : '';
const normalizeListingId = (value) => String(value?._id ?? value?.id ?? value ?? '');
const normalizeListingPrice = (value) => {
    const normalized = Number(value);
    return Number.isFinite(normalized) ? normalized : null;
};

export const hasListingDetailChanges = (listing, candidate) => [
    normalizeListingText(candidate.title) !== normalizeListingText(listing.title),
    normalizeListingText(candidate.description) !== normalizeListingText(listing.description),
    normalizeListingId(candidate.category) !== normalizeListingId(listing.category),
    normalizeListingPrice(candidate.price?.retail) !== normalizeListingPrice(listing.price?.retail),
    normalizeListingPrice(candidate.price?.asking) !== normalizeListingPrice(listing.price?.asking),
    normalizeListingText(candidate.condition) !== normalizeListingText(listing.condition),
    normalizeListingText(candidate.meetupLocation) !== normalizeListingText(listing.meetupLocation)
].some(Boolean);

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
