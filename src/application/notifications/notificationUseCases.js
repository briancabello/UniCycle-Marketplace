import {
    NOTIFICATION_TARGET_TYPES,
    NOTIFICATION_TYPES,
    isValidNotificationTargetType,
    isValidNotificationType
} from '../../domain/notifications/notificationRules.js';
import { fail, ok } from '../../shared/result.js';

const PAGE_SIZE = 12;

const notificationIcon = (type) => {
    if (type === NOTIFICATION_TYPES.LISTING_PENDING || type === NOTIFICATION_TYPES.LISTING_UPDATE) return 'bi-clipboard-check';
    if (type === NOTIFICATION_TYPES.LISTING_APPROVED || type === NOTIFICATION_TYPES.CATEGORY_APPROVED) return 'bi-check-circle';
    if (type === NOTIFICATION_TYPES.LISTING_REJECTED || type === NOTIFICATION_TYPES.CATEGORY_REJECTED) return 'bi-x-circle';
    if (type === NOTIFICATION_TYPES.CATEGORY_PROPOSAL || type === NOTIFICATION_TYPES.CATEGORY_UPDATE) return 'bi-tags';
    if (type === NOTIFICATION_TYPES.SUPPORT_INQUIRY || type === NOTIFICATION_TYPES.SUPPORT_UPDATED || type === NOTIFICATION_TYPES.SUPPORT_REPLY || type === NOTIFICATION_TYPES.SUPPORT_FOLLOW_UP) return 'bi-life-preserver';
    if (type === NOTIFICATION_TYPES.REPORT_CREATED) return 'bi-flag';
    if (type === NOTIFICATION_TYPES.APPEAL_CREATED) return 'bi-arrow-counterclockwise';
    if (type === NOTIFICATION_TYPES.MODERATION_ACTION) return 'bi-shield-exclamation';
    if (type === NOTIFICATION_TYPES.CASE_CREATED || type === NOTIFICATION_TYPES.CASE_REPLY || type === NOTIFICATION_TYPES.CASE_UPDATED) return 'bi-life-preserver';
    if (type === NOTIFICATION_TYPES.NEW_MESSAGE) return 'bi-chat-dots';
    return 'bi-bell';
};

const notificationHref = (notification) => {
    if (notification.targetType === NOTIFICATION_TARGET_TYPES.LISTING) {
        if (notification.type === NOTIFICATION_TYPES.LISTING_APPROVED ||
            notification.type === NOTIFICATION_TYPES.LISTING_REJECTED) {
            return `/listings/${notification.targetId}`;
        }
        return '/admin/approvals?tab=listings';
    }

    if (notification.targetType === NOTIFICATION_TARGET_TYPES.CATEGORY) {
        if (notification.type === NOTIFICATION_TYPES.CATEGORY_APPROVED ||
            notification.type === NOTIFICATION_TYPES.CATEGORY_REJECTED) {
            return '/categories';
        }
        return '/admin/approvals?tab=categories';
    }

    if (notification.targetType === NOTIFICATION_TARGET_TYPES.INQUIRY) {
        if (notification.type === NOTIFICATION_TYPES.SUPPORT_UPDATED ||
            notification.type === NOTIFICATION_TYPES.SUPPORT_REPLY) {
            return `/dashboard/support#inquiry-${notification.targetId}`;
        }
        return `/admin/support#inquiry-${notification.targetId}`;
    }

    if (notification.targetType === NOTIFICATION_TARGET_TYPES.THREAD) {
        return `/dashboard/messages?thread=${notification.targetId}`;
    }

    if (notification.targetType === NOTIFICATION_TARGET_TYPES.CASE) {
        if (notification.type === NOTIFICATION_TYPES.REPORT_CREATED) {
            return `/admin/reports#case-${notification.targetId}`;
        }
        if (notification.type === NOTIFICATION_TYPES.APPEAL_CREATED) {
            return `/admin/appeals#case-${notification.targetId}`;
        }
        if (notification.type === NOTIFICATION_TYPES.CASE_CREATED) {
            return `/admin/support#case-${notification.targetId}`;
        }
        return `/support/cases/${notification.targetId}`;
    }

    if (notification.targetType === NOTIFICATION_TARGET_TYPES.MODERATION_ACTION) {
        return `/support/actions/${notification.targetId}`;
    }

    return '/notifications';
};

const toNotificationView = (notification) => ({
    ...notification,
    icon: notificationIcon(notification.type),
    href: notificationHref(notification),
    isUnread: !notification.readAt
});

export const createNotificationUseCases = ({ notificationRepository }) => ({
    async createForUsers(input) {
        if (!Array.isArray(input.userIds) || input.userIds.length === 0) {
            return ok({ notifications: [] });
        }

        if (!isValidNotificationType(input.type)) {
            return fail('Invalid notification type.', 'INVALID_NOTIFICATION_TYPE');
        }

        if (!isValidNotificationTargetType(input.targetType)) {
            return fail('Invalid notification target.', 'INVALID_NOTIFICATION_TARGET');
        }

        if (!input.targetId || !input.message) {
            return fail('Notification target and message are required.', 'INVALID_NOTIFICATION');
        }

        const notifications = await notificationRepository.createForUsers({
            userIds: input.userIds,
            type: input.type,
            actorId: input.actorId || null,
            targetType: input.targetType,
            targetId: input.targetId,
            message: input.message
        });

        return ok({ notifications });
    },

    async getHeaderNotifications(userId) {
        const [latest, unreadCount] = await Promise.all([
            notificationRepository.listLatestForUser(userId, 5),
            notificationRepository.countUnreadForUser(userId)
        ]);

        return ok({
            notifications: latest.map(toNotificationView),
            unreadCount
        });
    },

    async listNotifications(userId, pageInput = 1) {
        const parsedPage = Number.parseInt(pageInput, 10);
        const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

        const result = await notificationRepository.listForUser(userId, {
            page,
            pageSize: PAGE_SIZE
        });
        const totalPages = Math.max(1, Math.ceil(result.total / PAGE_SIZE));

        return ok({
            notifications: result.notifications.map(toNotificationView),
            pagination: {
                page: result.page,
                pageSize: result.pageSize,
                total: result.total,
                totalPages
            }
        });
    },

    async markRead(id, userId) {
        const updated = await notificationRepository.markReadForUser(id, userId);
        if (!updated) {
            return fail('Notification not found.', 'NOTIFICATION_NOT_FOUND');
        }
        return ok();
    },

    async markAllRead(userId) {
        await notificationRepository.markAllReadForUser(userId);
        return ok();
    },

    async deleteNotification(id, userId) {
        const deleted = await notificationRepository.deleteForUser(id, userId);
        if (!deleted) {
            return fail('Notification not found.', 'NOTIFICATION_NOT_FOUND');
        }
        return ok();
    }
});
