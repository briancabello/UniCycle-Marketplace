import assert from 'node:assert/strict';
import test from 'node:test';
import { createMessagingUseCases } from '../../src/application/messaging/messagingUseCases.js';
import { INQUIRY_STATUSES, INQUIRY_TYPES } from '../../src/domain/messaging/messageRules.js';
import {
    NOTIFICATION_TARGET_TYPES,
    NOTIFICATION_TYPES
} from '../../src/domain/notifications/notificationRules.js';

const student = {
    id: 7,
    role: 'student'
};

const seller = {
    id: 9,
    role: 'student'
};

const createUseCases = (overrides = {}) => createMessagingUseCases({
    messagingRepository: {
        createInquiry: async (data) => ({ id: 1, ...data }),
        findOrCreateThread: async () => ({ id: 12, listingId: 3, buyerId: 7, sellerId: 9 }),
        findThreadForUser: async () => ({ id: 12, buyerId: 7, sellerId: 9 }),
        listThreadsForUser: async () => [],
        listMessagesForThread: async () => [],
        createMessage: async (data) => ({ id: 20, ...data }),
        touchThread: async () => {},
        markThreadRead: async () => {},
        listInquiries: async () => [],
        updateInquiry: async (id, data) => ({ id, ...data }),
        ...overrides.messagingRepository
    },
    listingRepository: {
        findById: async () => ({
            id: 3,
            ownerId: seller.id,
            status: 'Active'
        }),
        ...overrides.listingRepository
    },
    unitOfWork: {
        run: async (work) => work({
            messagingRepository: {
                createInquiry: async (data) => ({ id: 1, ...data }),
                findOrCreateThread: async () => ({ id: 12, listingId: 3, buyerId: 7, sellerId: 9 }),
                createMessage: async (data) => ({ id: 20, ...data }),
                touchThread: async () => {},
                hideThreadForUser: async () => {},
                restoreThreadForUser: async () => {},
                markThreadRead: async () => {},
                updateInquiry: async (id, data) => ({ id, ...data }),
                ...overrides.transactionalMessagingRepository
            },
            notificationRepository: {
                createForUsers: async () => {},
                ...overrides.transactionalNotificationRepository
            },
            userRepository: {
                listActiveAdminIds: async () => [1],
                ...overrides.transactionalUserRepository
            }
        }),
        ...overrides.unitOfWork
    }
});

test('startListingThread rejects a missing listing', async () => {
    const messagingUseCases = createUseCases({
        listingRepository: {
            findById: async () => null
        }
    });

    const result = await messagingUseCases.startListingThread(404, student);

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'LISTING_NOT_FOUND');
});

test('startListingThread rejects an inactive listing', async () => {
    const messagingUseCases = createUseCases({
        listingRepository: {
            findById: async () => ({
                id: 3,
                ownerId: seller.id,
                status: 'Pending'
            })
        }
    });

    const result = await messagingUseCases.startListingThread(3, student);

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'THREAD_FORBIDDEN');
});

test('startListingThread rejects self messaging', async () => {
    const messagingUseCases = createUseCases({
        listingRepository: {
            findById: async () => ({
                id: 3,
                ownerId: student.id,
                status: 'Active'
            })
        }
    });

    const result = await messagingUseCases.startListingThread(3, student);

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'THREAD_FORBIDDEN');
});

test('startListingThread reuses an existing listing thread from the repository', async () => {
    const events = [];
    const messagingUseCases = createUseCases({
        transactionalMessagingRepository: {
            findOrCreateThread: async (data) => {
                events.push(['open', data]);
                return { id: 44, ...data };
            },
            restoreThreadForUser: async (threadId, userId) => {
                events.push(['restore', threadId, userId]);
            }
        }
    });

    const result = await messagingUseCases.startListingThread(3, student);

    assert.equal(result.ok, true);
    assert.equal(result.value.thread.id, 44);
    assert.deepEqual(events, [
        ['open', { listingId: 3, buyerId: 7, sellerId: 9 }],
        ['restore', 44, 7]
    ]);
});

test('getStudentInbox rejects a selected thread that does not belong to the user', async () => {
    const messagingUseCases = createUseCases({
        messagingRepository: {
            findThreadForUser: async () => null
        }
    });

    const result = await messagingUseCases.getStudentInbox(student, 99);

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'THREAD_NOT_FOUND');
});

test('sendMessage rejects a thread that does not belong to the user', async () => {
    const messagingUseCases = createUseCases({
        messagingRepository: {
            findThreadForUser: async () => null
        }
    });

    const result = await messagingUseCases.sendMessage(99, { body: 'Is this still available?' }, student);

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'THREAD_NOT_FOUND');
});

test('sendMessage creates a message and updates the thread timestamp', async () => {
    const events = [];
    const messagingUseCases = createUseCases({
        messagingRepository: {
            findThreadForUser: async () => ({
                id: 12,
                buyerId: 7,
                sellerId: 9,
                listing: { title: 'Desk Lamp' }
            })
        },
        transactionalMessagingRepository: {
            createMessage: async (data) => {
                events.push(['message', data]);
                return { id: 30, ...data };
            },
            touchThread: async (threadId) => {
                events.push(['touch', threadId]);
            },
            restoreThreadForUser: async (threadId, userId) => {
                events.push(['restore', threadId, userId]);
            }
        },
        transactionalNotificationRepository: {
            createForUsers: async (data) => {
                events.push(['notification', data]);
            }
        }
    });

    const result = await messagingUseCases.sendMessage(12, { body: 'Can we meet after class?' }, student);

    assert.equal(result.ok, true);
    assert.deepEqual(events, [
        ['message', {
            threadId: 12,
            senderId: 7,
            recipientId: 9,
            body: 'Can we meet after class?'
        }],
        ['touch', 12],
        ['restore', 12, 9],
        ['notification', {
            userIds: [9],
            type: NOTIFICATION_TYPES.NEW_MESSAGE,
            actorId: 7,
            targetType: NOTIFICATION_TARGET_TYPES.THREAD,
            targetId: 12,
            message: 'New message about "Desk Lamp".'
        }]
    ]);
});

test('sendMessage notifies the buyer when the seller replies', async () => {
    const notifications = [];
    const seller = { ...student, id: 9, _id: 9 };
    const messagingUseCases = createUseCases({
        messagingRepository: {
            findThreadForUser: async () => ({
                id: 12,
                buyerId: 7,
                sellerId: 9,
                listing: { title: 'Desk Lamp' }
            })
        },
        transactionalNotificationRepository: {
            createForUsers: async (data) => {
                notifications.push(data);
            }
        }
    });

    const result = await messagingUseCases.sendMessage(12, { body: 'Yes, it is available.' }, seller);

    assert.equal(result.ok, true);
    assert.deepEqual(notifications, [{
        userIds: [7],
        type: NOTIFICATION_TYPES.NEW_MESSAGE,
        actorId: 9,
        targetType: NOTIFICATION_TARGET_TYPES.THREAD,
        targetId: 12,
        message: 'New message about "Desk Lamp".'
    }]);
});

test('removeThreadFromInbox hides the thread only for the current user', async () => {
    const events = [];
    const messagingUseCases = createUseCases({
        transactionalMessagingRepository: {
            markThreadRead: async (threadId, userId) => {
                events.push(['read', threadId, userId]);
            },
            hideThreadForUser: async (threadId, userId) => {
                events.push(['hide', threadId, userId]);
            }
        }
    });

    const result = await messagingUseCases.removeThreadFromInbox(12, student);

    assert.equal(result.ok, true);
    assert.deepEqual(events, [
        ['read', 12, 7],
        ['hide', 12, 7]
    ]);
});

test('removeThreadFromInbox rejects a thread outside the current user scope', async () => {
    const messagingUseCases = createUseCases({
        messagingRepository: {
            findThreadForUser: async () => null
        }
    });

    const result = await messagingUseCases.removeThreadFromInbox(99, student);

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'THREAD_NOT_FOUND');
});

test('getStudentInbox marks the selected thread as read', async () => {
    const events = [];
    const messagingUseCases = createUseCases({
        messagingRepository: {
            findThreadForUser: async () => ({ id: 12, buyerId: 7, sellerId: 9 }),
            markThreadRead: async (threadId, userId) => {
                events.push(['read', threadId, userId]);
            },
            listThreadsForUser: async () => [{ id: 12, buyerId: 7, sellerId: 9 }],
            listMessagesForThread: async () => []
        }
    });

    const result = await messagingUseCases.getStudentInbox(student, 12);

    assert.equal(result.ok, true);
    assert.deepEqual(events, [['read', 12, 7]]);
});

test('submitInquiry rejects missing contact details', async () => {
    const messagingUseCases = createUseCases();

    const result = await messagingUseCases.submitInquiry({
        email: '',
        subject: '',
        message: '',
        inquiryType: INQUIRY_TYPES.GENERAL
    });

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'INVALID_INQUIRY');
});

test('submitInquiry stores a valid public inquiry and notifies active admins', async () => {
    const events = [];
    const messagingUseCases = createUseCases({
        transactionalMessagingRepository: {
            createInquiry: async (data) => {
                events.push(['inquiry', data]);
                return { id: 1, ...data };
            }
        },
        transactionalUserRepository: {
            listActiveAdminIds: async () => [2, 3]
        },
        transactionalNotificationRepository: {
            createForUsers: async (data) => {
                events.push(['notification', data]);
            }
        }
    });

    const result = await messagingUseCases.submitInquiry({
        email: 'student@example.com',
        subject: 'Need help',
        message: 'I cannot upload a listing image.',
        inquiryType: INQUIRY_TYPES.TECHNICAL
    });

    assert.equal(result.ok, true);
    assert.deepEqual(events, [
        ['inquiry', {
            email: 'student@example.com',
            subject: 'Need help',
            message: 'I cannot upload a listing image.',
            inquiryType: INQUIRY_TYPES.TECHNICAL,
            userId: null,
            status: INQUIRY_STATUSES.UNRESOLVED
        }],
        ['notification', {
            userIds: [2, 3],
            type: NOTIFICATION_TYPES.SUPPORT_INQUIRY,
            actorId: null,
            targetType: NOTIFICATION_TARGET_TYPES.INQUIRY,
            targetId: 1,
            message: 'New support request: "Need help".'
        }]
    ]);
});

test('updateInquiry rejects invalid support statuses', async () => {
    const messagingUseCases = createUseCases();

    const result = await messagingUseCases.updateInquiry(1, {
        status: 'Closed',
        adminNote: ''
    }, seller);

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'INVALID_INQUIRY_STATUS');
});

test('updateInquiry notifies a linked user about the admin status change', async () => {
    const events = [];
    const messagingUseCases = createUseCases({
        transactionalMessagingRepository: {
            updateInquiry: async (id, data) => {
                events.push(['inquiry-update', id, data]);
                return {
                    id,
                    userId: 7,
                    subject: 'Upload problem',
                    status: data.status,
                    ...data
                };
            }
        },
        transactionalNotificationRepository: {
            createForUsers: async (data) => events.push(['notification', data])
        }
    });

    const result = await messagingUseCases.updateInquiry(18, {
        status: INQUIRY_STATUSES.RESOLVED,
        adminNote: 'Upload limit explained.'
    }, {
        id: 1,
        role: 'admin'
    });

    assert.equal(result.ok, true);
    assert.deepEqual(events, [
        ['inquiry-update', 18, {
            status: INQUIRY_STATUSES.RESOLVED,
            adminNote: 'Upload limit explained.',
            resolvedBy: 1
        }],
        ['notification', {
            userIds: [7],
            type: NOTIFICATION_TYPES.SUPPORT_UPDATED,
            actorId: 1,
            targetType: NOTIFICATION_TARGET_TYPES.INQUIRY,
            targetId: 18,
            message: 'Your support request "Upload problem" is now resolved.'
        }]
    ]);
});
