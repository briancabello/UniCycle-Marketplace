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

export const LISTING_LIMITS = Object.freeze({
    TITLE_MIN_LENGTH: 5,
    TITLE_MAX_LENGTH: 100,
    DESCRIPTION_MIN_LENGTH: 10,
    DESCRIPTION_MAX_LENGTH: 2000,
    MEETUP_LOCATION_MAX_LENGTH: 200
});

export const LISTING_CONDITIONS = Object.freeze({
    NEW: 'New',
    LIKE_NEW: 'Like New',
    GOOD: 'Good',
    FAIR: 'Fair',
    POOR: 'Poor'
});

export const VALID_LISTING_CONDITIONS = Object.freeze(Object.values(LISTING_CONDITIONS));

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
const normalizeMeetupLocation = (value) => normalizeListingText(value) || 'Campus Center';
const normalizeListingPrice = (value) => {
    if (value === null || value === undefined || String(value).trim() === '') return null;
    const normalized = Number(value);
    return Number.isFinite(normalized) ? normalized : null;
};
const normalizeComparableListingPrice = (value) => normalizeListingPrice(value) ?? 0;

export const getListingValidationError = (candidate) => {
    const title = normalizeListingText(candidate?.title);
    if (title.length < LISTING_LIMITS.TITLE_MIN_LENGTH || title.length > LISTING_LIMITS.TITLE_MAX_LENGTH) {
        return {
            field: 'title',
            message: `Title must be between ${LISTING_LIMITS.TITLE_MIN_LENGTH} and ${LISTING_LIMITS.TITLE_MAX_LENGTH} characters.`
        };
    }

    const description = normalizeListingText(candidate?.description);
    if (description.length < LISTING_LIMITS.DESCRIPTION_MIN_LENGTH || description.length > LISTING_LIMITS.DESCRIPTION_MAX_LENGTH) {
        return {
            field: 'description',
            message: `Description must be between ${LISTING_LIMITS.DESCRIPTION_MIN_LENGTH} and ${LISTING_LIMITS.DESCRIPTION_MAX_LENGTH} characters.`
        };
    }

    if (!normalizeListingId(candidate?.category)) {
        return { field: 'category', message: 'Choose a category.' };
    }

    if (!VALID_LISTING_CONDITIONS.includes(candidate?.condition)) {
        return { field: 'condition', message: 'Choose a valid item condition.' };
    }

    const meetupLocation = normalizeMeetupLocation(candidate?.meetupLocation);
    if (meetupLocation.length > LISTING_LIMITS.MEETUP_LOCATION_MAX_LENGTH) {
        return {
            field: 'meetupLocation',
            message: `Meetup location must be ${LISTING_LIMITS.MEETUP_LOCATION_MAX_LENGTH} characters or fewer.`
        };
    }

    const retailPrice = normalizeListingPrice(candidate?.price?.retail);
    if (retailPrice === null || retailPrice < 0 || retailPrice > MAX_LISTING_PRICE) {
        return {
            field: 'retailPrice',
            message: `Original retail price must be between $0 and $${MAX_LISTING_PRICE.toLocaleString('en-US')}.`
        };
    }

    const askingPrice = normalizeListingPrice(candidate?.price?.asking);
    if (candidate?.isFree === true) {
        if (askingPrice !== 0) {
            return { field: 'askingPrice', message: 'Free listings must have an asking price of $0.' };
        }
    } else if (askingPrice === null || askingPrice <= 0 || askingPrice > MAX_LISTING_PRICE) {
        return {
            field: 'askingPrice',
            message: `Asking price must be between $0.01 and $${MAX_LISTING_PRICE.toLocaleString('en-US')}, or mark the listing as free.`
        };
    }

    return null;
};

export const hasListingDetailChanges = (listing, candidate) => [
    normalizeListingText(candidate.title) !== normalizeListingText(listing.title),
    normalizeListingText(candidate.description) !== normalizeListingText(listing.description),
    normalizeListingId(candidate.category) !== normalizeListingId(listing.category),
    normalizeComparableListingPrice(candidate.price?.retail) !== normalizeComparableListingPrice(listing.price?.retail),
    normalizeComparableListingPrice(candidate.price?.asking) !== normalizeComparableListingPrice(listing.price?.asking),
    normalizeListingText(candidate.condition) !== normalizeListingText(listing.condition),
    normalizeMeetupLocation(candidate.meetupLocation) !== normalizeMeetupLocation(listing.meetupLocation)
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
    const approvedOrSubmittedCount = listing.images?.length || 0;
    const pendingCount = listing.pendingImages?.length || 0;
    return MAX_LISTING_IMAGES - approvedOrSubmittedCount - pendingCount;
};
