export const NOTIFICATION_TYPES = Object.freeze({
    LISTING_PENDING: 'listing_pending',
    LISTING_UPDATE: 'listing_update',
    LISTING_APPROVED: 'listing_approved',
    LISTING_REJECTED: 'listing_rejected',
    CATEGORY_PROPOSAL: 'category_proposal',
    CATEGORY_UPDATE: 'category_update',
    CATEGORY_APPROVED: 'category_approved',
    CATEGORY_REJECTED: 'category_rejected',
    SUPPORT_INQUIRY: 'support_inquiry',
    SUPPORT_UPDATED: 'support_updated',
    SUPPORT_REPLY: 'support_reply',
    SUPPORT_FOLLOW_UP: 'support_follow_up',
    CASE_CREATED: 'case_created',
    CASE_REPLY: 'case_reply',
    CASE_UPDATED: 'case_updated',
    REPORT_CREATED: 'report_created',
    APPEAL_CREATED: 'appeal_created',
    MODERATION_ACTION: 'moderation_action',
    NEW_MESSAGE: 'new_message'
});

export const NOTIFICATION_TARGET_TYPES = Object.freeze({
    LISTING: 'listing',
    CATEGORY: 'category',
    INQUIRY: 'inquiry',
    CASE: 'case',
    MODERATION_ACTION: 'moderation_action',
    THREAD: 'thread'
});

export const VALID_NOTIFICATION_TYPES = Object.freeze(Object.values(NOTIFICATION_TYPES));
export const VALID_NOTIFICATION_TARGET_TYPES = Object.freeze(Object.values(NOTIFICATION_TARGET_TYPES));

export const isValidNotificationType = (type) => VALID_NOTIFICATION_TYPES.includes(type);

export const isValidNotificationTargetType = (targetType) => VALID_NOTIFICATION_TARGET_TYPES.includes(targetType);
