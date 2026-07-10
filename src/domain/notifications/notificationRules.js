export const NOTIFICATION_TYPES = Object.freeze({
    LISTING_PENDING: 'listing_pending',
    CATEGORY_PROPOSAL: 'category_proposal',
    CATEGORY_UPDATE: 'category_update',
    NEW_MESSAGE: 'new_message'
});

export const NOTIFICATION_TARGET_TYPES = Object.freeze({
    LISTING: 'listing',
    CATEGORY: 'category',
    THREAD: 'thread'
});

export const VALID_NOTIFICATION_TYPES = Object.freeze(Object.values(NOTIFICATION_TYPES));
export const VALID_NOTIFICATION_TARGET_TYPES = Object.freeze(Object.values(NOTIFICATION_TARGET_TYPES));

export const isValidNotificationType = (type) => VALID_NOTIFICATION_TYPES.includes(type);

export const isValidNotificationTargetType = (targetType) => VALID_NOTIFICATION_TARGET_TYPES.includes(targetType);
