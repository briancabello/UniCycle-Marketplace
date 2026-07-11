import {
    canStartListingThread,
    getThreadRecipientId,
    INQUIRY_STATUSES,
    INQUIRY_TYPES,
    isThreadParticipant,
    isValidInquiryStatus,
    isValidInquiryType,
    MESSAGE_LIMITS
} from '../../domain/messaging/messageRules.js';
import {
    NOTIFICATION_TARGET_TYPES,
    NOTIFICATION_TYPES
} from '../../domain/notifications/notificationRules.js';
import { fail, ok } from '../../shared/result.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const requiredText = (value) => typeof value === 'string' && value.trim().length > 0;

const validateInquiry = (input) => {
    if (!requiredText(input.email) || !EMAIL_PATTERN.test(input.email)) {
        return 'Please enter a valid email address.';
    }

    if (!requiredText(input.subject)) {
        return 'Please enter a subject.';
    }

    if (input.subject.length > MESSAGE_LIMITS.SUBJECT_MAX_LENGTH) {
        return `Subject must be ${MESSAGE_LIMITS.SUBJECT_MAX_LENGTH} characters or fewer.`;
    }

    if (!requiredText(input.message)) {
        return 'Please enter a message.';
    }

    if (input.message.length > MESSAGE_LIMITS.MESSAGE_MAX_LENGTH) {
        return `Message must be ${MESSAGE_LIMITS.MESSAGE_MAX_LENGTH} characters or fewer.`;
    }

    if (!isValidInquiryType(input.inquiryType)) {
        return 'Invalid inquiry type selected.';
    }

    return null;
};

const validateMessageBody = (body) => {
    if (!requiredText(body)) {
        return 'Please enter a message.';
    }

    if (body.length > MESSAGE_LIMITS.THREAD_BODY_MAX_LENGTH) {
        return `Message must be ${MESSAGE_LIMITS.THREAD_BODY_MAX_LENGTH} characters or fewer.`;
    }

    return null;
};

export const createMessagingUseCases = ({
    messagingRepository,
    listingRepository,
    unitOfWork
}) => ({
    async submitInquiry(input) {
        const validationMessage = validateInquiry(input);
        if (validationMessage) {
            return fail(validationMessage, 'INVALID_INQUIRY');
        }

        const inquiry = await unitOfWork.run(async ({
            messagingRepository: transactionalMessagingRepository,
            notificationRepository: transactionalNotificationRepository,
            userRepository: transactionalUserRepository
        }) => {
            const createdInquiry = await transactionalMessagingRepository.createInquiry({
                email: input.email,
                subject: input.subject,
                message: input.message,
                inquiryType: input.inquiryType || INQUIRY_TYPES.GENERAL,
                userId: input.userId || null,
                status: INQUIRY_STATUSES.UNRESOLVED
            });
            const adminIds = await transactionalUserRepository.listActiveAdminIds();
            await transactionalNotificationRepository.createForUsers({
                userIds: adminIds,
                type: NOTIFICATION_TYPES.SUPPORT_INQUIRY,
                actorId: input.userId || null,
                targetType: NOTIFICATION_TARGET_TYPES.INQUIRY,
                targetId: createdInquiry.id,
                message: `New support request: "${createdInquiry.subject}".`
            });
            return createdInquiry;
        });

        return ok({ inquiry });
    },

    async startListingThread(listingId, currentUser) {
        const listing = await listingRepository.findById(listingId);

        if (!listing) {
            return fail('Listing not found.', 'LISTING_NOT_FOUND');
        }

        if (!canStartListingThread(listing, currentUser)) {
            return fail('You cannot start a message thread for this listing.', 'THREAD_FORBIDDEN');
        }

        const thread = await unitOfWork.run(async ({ messagingRepository: transactionalMessagingRepository }) => {
            const openedThread = await transactionalMessagingRepository.findOrCreateThread({
                listingId: listing.id,
                buyerId: currentUser.id,
                sellerId: listing.ownerId
            });
            await transactionalMessagingRepository.restoreThreadForUser(openedThread.id, currentUser.id);
            return openedThread;
        });

        return ok({ thread });
    },

    async getStudentInbox(currentUser, selectedThreadId = null) {
        let activeThread = null;

        if (selectedThreadId) {
            activeThread = await messagingRepository.findThreadForUser(selectedThreadId, currentUser.id);
            if (!activeThread) {
                return fail('Message thread not found.', 'THREAD_NOT_FOUND');
            }

            await messagingRepository.markThreadRead(selectedThreadId, currentUser.id);
        }

        const threads = await messagingRepository.listThreadsForUser(currentUser.id);

        if (!activeThread && threads.length > 0) {
            activeThread = threads[0];
            await messagingRepository.markThreadRead(activeThread.id, currentUser.id);
        }

        const messages = activeThread
            ? await messagingRepository.listMessagesForThread(activeThread.id)
            : [];

        const refreshedThreads = activeThread
            ? await messagingRepository.listThreadsForUser(currentUser.id)
            : threads;

        return ok({
            threads: refreshedThreads,
            activeThread,
            messages
        });
    },

    async sendMessage(threadId, input, currentUser) {
        const bodyValidation = validateMessageBody(input.body);
        if (bodyValidation) {
            return fail(bodyValidation, 'INVALID_MESSAGE');
        }

        const thread = await messagingRepository.findThreadForUser(threadId, currentUser.id);
        if (!thread || !isThreadParticipant(thread, currentUser)) {
            return fail('Message thread not found.', 'THREAD_NOT_FOUND');
        }

        const recipientId = getThreadRecipientId(thread, currentUser.id);
        if (!recipientId) {
            return fail('You cannot send a message in this thread.', 'THREAD_FORBIDDEN');
        }

        const message = await unitOfWork.run(async ({
            messagingRepository: transactionalMessagingRepository,
            notificationRepository: transactionalNotificationRepository
        }) => {
            const createdMessage = await transactionalMessagingRepository.createMessage({
                threadId: thread.id,
                senderId: currentUser.id,
                recipientId,
                body: input.body
            });
            await transactionalMessagingRepository.touchThread(thread.id);
            await transactionalMessagingRepository.restoreThreadForUser(thread.id, recipientId);
            await transactionalNotificationRepository.createForUsers({
                userIds: [recipientId],
                type: NOTIFICATION_TYPES.NEW_MESSAGE,
                actorId: currentUser.id,
                targetType: NOTIFICATION_TARGET_TYPES.THREAD,
                targetId: thread.id,
                message: `New message about "${thread.listing?.title || 'a listing'}".`
            });
            return createdMessage;
        });

        return ok({ message });
    },

    async removeThreadFromInbox(threadId, currentUser) {
        const thread = await messagingRepository.findThreadForUser(threadId, currentUser.id);
        if (!thread || !isThreadParticipant(thread, currentUser)) {
            return fail('Message thread not found.', 'THREAD_NOT_FOUND');
        }

        await unitOfWork.run(async ({ messagingRepository: transactionalMessagingRepository }) => {
            await transactionalMessagingRepository.markThreadRead(thread.id, currentUser.id);
            await transactionalMessagingRepository.hideThreadForUser(thread.id, currentUser.id);
        });

        return ok({ threadId: thread.id });
    },

    async listSupportInquiries(filters = {}) {
        if (filters.status && !isValidInquiryStatus(filters.status)) {
            return fail('Invalid inquiry status filter.', 'INVALID_INQUIRY_STATUS');
        }

        const inquiries = await messagingRepository.listInquiries(filters);
        return ok({ inquiries, filters });
    },

    async updateInquiry(id, input, currentUser) {
        if (!isValidInquiryStatus(input.status)) {
            return fail('Invalid inquiry status.', 'INVALID_INQUIRY_STATUS');
        }

        if ((input.adminNote || '').length > MESSAGE_LIMITS.ADMIN_NOTE_MAX_LENGTH) {
            return fail(`Admin note must be ${MESSAGE_LIMITS.ADMIN_NOTE_MAX_LENGTH} characters or fewer.`, 'INVALID_ADMIN_NOTE');
        }

        const updatedInquiry = await unitOfWork.run(async ({
            messagingRepository: transactionalMessagingRepository,
            notificationRepository: transactionalNotificationRepository
        }) => {
            const savedInquiry = await transactionalMessagingRepository.updateInquiry(id, {
                status: input.status,
                adminNote: input.adminNote || '',
                resolvedBy: input.status === INQUIRY_STATUSES.RESOLVED ? currentUser.id : null
            });

            if (savedInquiry?.userId) {
                await transactionalNotificationRepository.createForUsers({
                    userIds: [savedInquiry.userId],
                    type: NOTIFICATION_TYPES.SUPPORT_UPDATED,
                    actorId: currentUser.id,
                    targetType: NOTIFICATION_TARGET_TYPES.INQUIRY,
                    targetId: savedInquiry.id,
                    message: `Your support request "${savedInquiry.subject}" is now ${savedInquiry.status.toLowerCase()}.`
                });
            }

            return savedInquiry;
        });

        if (!updatedInquiry) {
            return fail('Inquiry not found.', 'INQUIRY_NOT_FOUND');
        }

        return ok({ inquiry: updatedInquiry });
    }
});
