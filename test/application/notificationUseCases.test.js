import assert from 'node:assert/strict';
import test from 'node:test';
import { createNotificationUseCases } from '../../src/application/notifications/notificationUseCases.js';
import {
    NOTIFICATION_TARGET_TYPES,
    NOTIFICATION_TYPES
} from '../../src/domain/notifications/notificationRules.js';

const makeNotification = (overrides = {}) => ({
    id: 4,
    userId: 7,
    type: NOTIFICATION_TYPES.NEW_MESSAGE,
    actorId: 9,
    targetType: NOTIFICATION_TARGET_TYPES.THREAD,
    targetId: 12,
    message: 'New message about "Desk Lamp".',
    readAt: null,
    createdAt: new Date('2026-07-10T12:00:00Z'),
    actor: {
        id: 9,
        firstName: 'Maya',
        lastName: 'Chen'
    },
    ...overrides
});

const createUseCases = (overrides = {}) => createNotificationUseCases({
    notificationRepository: {
        createForUsers: async (data) => data.userIds.map((userId, index) => ({ id: index + 1, userId, ...data })),
        listLatestForUser: async () => [makeNotification()],
        countUnreadForUser: async () => 1,
        listForUser: async () => ({ notifications: [makeNotification()], total: 1, page: 1, pageSize: 12 }),
        markReadForUser: async () => true,
        markAllReadForUser: async () => {},
        deleteForUser: async () => true,
        ...overrides.notificationRepository
    }
});

test('getHeaderNotifications maps unread count and notification display data', async () => {
    const result = await createUseCases().getHeaderNotifications(7);

    assert.equal(result.ok, true);
    assert.equal(result.value.unreadCount, 1);
    assert.equal(result.value.notifications[0].href, '/dashboard/messages?thread=12');
    assert.equal(result.value.notifications[0].icon, 'bi-chat-dots');
    assert.equal(result.value.notifications[0].isUnread, true);
});

test('listNotifications returns pagination and mapped target links', async () => {
    const result = await createUseCases({
        notificationRepository: {
            listForUser: async () => ({
                notifications: [makeNotification({
                    type: NOTIFICATION_TYPES.LISTING_PENDING,
                    targetType: NOTIFICATION_TARGET_TYPES.LISTING,
                    targetId: 30
                })],
                total: 13,
                page: 2,
                pageSize: 12
            })
        }
    }).listNotifications(7, 2);

    assert.equal(result.ok, true);
    assert.equal(result.value.pagination.totalPages, 2);
    assert.equal(result.value.notifications[0].href, '/admin/approvals?tab=listings');
});

test('support inquiry notifications link admins to the requested ticket', async () => {
    const result = await createUseCases({
        notificationRepository: {
            listForUser: async () => ({
                notifications: [makeNotification({
                    type: NOTIFICATION_TYPES.SUPPORT_INQUIRY,
                    targetType: NOTIFICATION_TARGET_TYPES.INQUIRY,
                    targetId: 18
                })],
                total: 1,
                page: 1,
                pageSize: 12
            })
        }
    }).listNotifications(7);

    assert.equal(result.ok, true);
    assert.equal(result.value.notifications[0].href, '/admin/support#inquiry-18');
    assert.equal(result.value.notifications[0].icon, 'bi-life-preserver');
});

test('admin decision notifications link users to their affected content', async () => {
    const listingResult = await createUseCases({
        notificationRepository: {
            listForUser: async () => ({
                notifications: [makeNotification({
                    type: NOTIFICATION_TYPES.LISTING_REJECTED,
                    targetType: NOTIFICATION_TARGET_TYPES.LISTING,
                    targetId: 30
                })],
                total: 1,
                page: 1,
                pageSize: 12
            })
        }
    }).listNotifications(7);
    const categoryResult = await createUseCases({
        notificationRepository: {
            listForUser: async () => ({
                notifications: [makeNotification({
                    type: NOTIFICATION_TYPES.CATEGORY_APPROVED,
                    targetType: NOTIFICATION_TARGET_TYPES.CATEGORY,
                    targetId: 14
                })],
                total: 1,
                page: 1,
                pageSize: 12
            })
        }
    }).listNotifications(7);
    const supportResult = await createUseCases({
        notificationRepository: {
            listForUser: async () => ({
                notifications: [makeNotification({
                    type: NOTIFICATION_TYPES.SUPPORT_UPDATED,
                    targetType: NOTIFICATION_TARGET_TYPES.INQUIRY,
                    targetId: 18
                })],
                total: 1,
                page: 1,
                pageSize: 12
            })
        }
    }).listNotifications(7);

    assert.equal(listingResult.value.notifications[0].href, '/listings/30');
    assert.equal(listingResult.value.notifications[0].icon, 'bi-x-circle');
    assert.equal(categoryResult.value.notifications[0].href, '/categories');
    assert.equal(categoryResult.value.notifications[0].icon, 'bi-check-circle');
    assert.equal(supportResult.value.notifications[0].href, '/dashboard/support#inquiry-18');
    assert.equal(supportResult.value.notifications[0].icon, 'bi-life-preserver');
});

test('markRead rejects notifications outside the current user scope', async () => {
    const result = await createUseCases({
        notificationRepository: {
            markReadForUser: async () => false
        }
    }).markRead(99, 7);

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'NOTIFICATION_NOT_FOUND');
});

test('createForUsers validates notification type and target', async () => {
    const result = await createUseCases().createForUsers({
        userIds: [1],
        type: 'bad',
        targetType: NOTIFICATION_TARGET_TYPES.THREAD,
        targetId: 12,
        message: 'Invalid'
    });

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'INVALID_NOTIFICATION_TYPE');
});
