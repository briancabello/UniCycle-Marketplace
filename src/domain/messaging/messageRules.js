export const INQUIRY_TYPES = Object.freeze({
    GENERAL: 'General Info',
    TECHNICAL: 'Technical Support',
    REPORT: 'Listing Report'
});

export const INQUIRY_STATUSES = Object.freeze({
    UNRESOLVED: 'Unresolved',
    IN_PROGRESS: 'In Progress',
    RESOLVED: 'Resolved'
});

export const THREAD_STATUSES = Object.freeze({
    OPEN: 'Open',
    ARCHIVED: 'Archived'
});

export const MESSAGE_LIMITS = Object.freeze({
    SUBJECT_MAX_LENGTH: 120,
    MESSAGE_MAX_LENGTH: 2000,
    THREAD_BODY_MAX_LENGTH: 1500,
    ADMIN_NOTE_MAX_LENGTH: 1000,
    REPORT_NOTE_MAX_LENGTH: 500,
    REPLY_MAX_LENGTH: 2000
});

export const THREAD_REPORT_REASONS = Object.freeze([
    'Harassment or abusive language',
    'Spam or scam',
    'Unsafe meetup or behavior',
    'Prohibited item',
    'Other'
]);

export const VALID_INQUIRY_TYPES = Object.freeze(Object.values(INQUIRY_TYPES));
export const VALID_INQUIRY_STATUSES = Object.freeze(Object.values(INQUIRY_STATUSES));
export const VALID_THREAD_STATUSES = Object.freeze(Object.values(THREAD_STATUSES));

export const isValidInquiryStatus = (status) => VALID_INQUIRY_STATUSES.includes(status);

export const isValidInquiryType = (type) => VALID_INQUIRY_TYPES.includes(type);

export const isValidThreadReportReason = (reason) => THREAD_REPORT_REASONS.includes(reason);

export const canStartListingThread = (listing, currentUser) => {
    if (!listing || !currentUser) return false;
    if (currentUser.role !== 'student') return false;
    if (listing.status !== 'Active') return false;
    return listing.ownerId?.toString() !== currentUser.id?.toString();
};

export const isThreadParticipant = (thread, currentUser) => {
    if (!thread || !currentUser) return false;
    return thread.buyerId?.toString() === currentUser.id?.toString() ||
        thread.sellerId?.toString() === currentUser.id?.toString();
};

export const getThreadRecipientId = (thread, senderId) => {
    if (!thread || !senderId) return null;

    if (thread.buyerId?.toString() === senderId.toString()) {
        return thread.sellerId;
    }

    if (thread.sellerId?.toString() === senderId.toString()) {
        return thread.buyerId;
    }

    return null;
};
