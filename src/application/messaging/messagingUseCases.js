import {
    canStartListingThread,
    getThreadRecipientId,
    INQUIRY_STATUSES,
    INQUIRY_TYPES,
    isThreadParticipant,
    isValidInquiryStatus,
    isValidInquiryType,
    isValidThreadReportReason,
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

const normalizeTranscriptBody = (body) => String(body || '').replace(/\s+/g, ' ').trim();

const buildThreadReportMessage = ({ thread, messages, currentUser, input }) => {
    const peer = String(thread.buyerId) === String(currentUser.id) ? thread.seller : thread.buyer;
    const reportHeader = [
        `Reason: ${input.reason}`,
        `Reported by: ${currentUser.name || `User #${currentUser.id}`}`,
        `Conversation: #${thread.id}`,
        `Listing: ${thread.listing?.title || `Listing #${thread.listingId}`}`,
        `Other participant: ${peer?.firstName || 'User'} ${peer?.lastName || ''}`.trim(),
        input.note ? `Reporter note: ${input.note}` : null
    ].filter(Boolean).join('\n');
    const transcriptHeading = '\n\nRecent conversation messages:\n';
    const transcriptLines = [];

    for (const message of [...messages].reverse()) {
        const senderName = `${message.sender?.firstName || 'User'} ${message.sender?.lastName || ''}`.trim();
        const timestamp = message.createdAt ? new Date(message.createdAt).toISOString() : 'Unknown time';
        const line = `[${timestamp}] ${senderName}: ${normalizeTranscriptBody(message.body)}`;
        const candidate = [line, ...transcriptLines].join('\n');

        if ((reportHeader + transcriptHeading + candidate).length > MESSAGE_LIMITS.MESSAGE_MAX_LENGTH) break;
        transcriptLines.unshift(line);
    }

    return `${reportHeader}${transcriptHeading}${transcriptLines.join('\n') || 'No messages were available.'}`;
};

export const createMessagingUseCases = ({
    messagingRepository,
    listingRepository,
    notificationRepository,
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

            await Promise.all([
                messagingRepository.markThreadRead(selectedThreadId, currentUser.id),
                notificationRepository.markThreadReadForUser(currentUser.id, selectedThreadId)
            ]);
        }

        const threads = await messagingRepository.listThreadsForUser(currentUser.id);

        if (!activeThread && threads.length > 0) {
            activeThread = threads[0];
            await Promise.all([
                messagingRepository.markThreadRead(activeThread.id, currentUser.id),
                notificationRepository.markThreadReadForUser(currentUser.id, activeThread.id)
            ]);
        }

        const messages = activeThread
            ? await messagingRepository.listMessagesForThread(activeThread.id)
            : [];

        const refreshedThreads = activeThread
            ? await messagingRepository.listThreadsForUser(currentUser.id)
            : threads;
        const [messageUnreadCount, notificationUnreadCount] = await Promise.all([
            messagingRepository.countUnreadForUser(currentUser.id),
            notificationRepository.countUnreadForUser(currentUser.id)
        ]);

        return ok({
            threads: refreshedThreads,
            activeThread,
            messages,
            messageUnreadCount,
            notificationUnreadCount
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

        await unitOfWork.run(async ({
            messagingRepository: transactionalMessagingRepository,
            notificationRepository: transactionalNotificationRepository
        }) => {
            await transactionalMessagingRepository.markThreadRead(thread.id, currentUser.id);
            await transactionalNotificationRepository.markThreadReadForUser(currentUser.id, thread.id);
            await transactionalMessagingRepository.setThreadPinned(thread.id, currentUser.id, false);
            await transactionalMessagingRepository.hideThreadForUser(thread.id, currentUser.id);
        });

        return ok({ threadId: thread.id });
    },

    async markThreadUnread(threadId, currentUser) {
        const thread = await messagingRepository.findThreadForUser(threadId, currentUser.id);
        if (!thread || !isThreadParticipant(thread, currentUser)) {
            return fail('Message thread not found.', 'THREAD_NOT_FOUND');
        }

        const markedUnread = await unitOfWork.run(async ({
            messagingRepository: transactionalMessagingRepository,
            notificationRepository: transactionalNotificationRepository
        }) => {
            const updated = await transactionalMessagingRepository.markThreadUnread(thread.id, currentUser.id);
            if (updated) {
                await transactionalNotificationRepository.markLatestThreadUnreadForUser(currentUser.id, thread.id);
            }
            return updated;
        });

        if (!markedUnread) {
            return fail('There are no received messages to mark as unread.', 'NO_RECEIVED_MESSAGES');
        }

        const [messageUnreadCount, notificationUnreadCount] = await Promise.all([
            messagingRepository.countUnreadForUser(currentUser.id),
            notificationRepository.countUnreadForUser(currentUser.id)
        ]);

        return ok({
            threadId: thread.id,
            messageUnreadCount,
            notificationUnreadCount
        });
    },

    async setThreadPinned(threadId, isPinned, currentUser) {
        const thread = await messagingRepository.findThreadForUser(threadId, currentUser.id);
        if (!thread || !isThreadParticipant(thread, currentUser)) {
            return fail('Message thread not found.', 'THREAD_NOT_FOUND');
        }

        await messagingRepository.setThreadPinned(thread.id, currentUser.id, Boolean(isPinned));
        return ok({ threadId: thread.id, isPinned: Boolean(isPinned) });
    },

    async reportThread(threadId, input, currentUser) {
        const thread = await messagingRepository.findThreadForUser(threadId, currentUser.id);
        if (!thread || !isThreadParticipant(thread, currentUser)) {
            return fail('Message thread not found.', 'THREAD_NOT_FOUND');
        }

        if (!isValidThreadReportReason(input.reason)) {
            return fail('Please select a valid report reason.', 'INVALID_REPORT_REASON');
        }

        if ((input.note || '').length > MESSAGE_LIMITS.REPORT_NOTE_MAX_LENGTH) {
            return fail(`Report details must be ${MESSAGE_LIMITS.REPORT_NOTE_MAX_LENGTH} characters or fewer.`, 'INVALID_REPORT_NOTE');
        }

        if (!requiredText(input.email) || !EMAIL_PATTERN.test(input.email)) {
            return fail('Your account needs a valid email address to submit a report.', 'INVALID_REPORT_EMAIL');
        }

        const messages = await messagingRepository.listMessagesForThread(thread.id);
        const subject = `Reported conversation: ${thread.listing?.title || `Thread #${thread.id}`}`
            .slice(0, MESSAGE_LIMITS.SUBJECT_MAX_LENGTH);
        const reportMessage = buildThreadReportMessage({ thread, messages, currentUser, input });

        const inquiry = await unitOfWork.run(async ({
            messagingRepository: transactionalMessagingRepository,
            notificationRepository: transactionalNotificationRepository,
            userRepository: transactionalUserRepository
        }) => {
            const createdInquiry = await transactionalMessagingRepository.createInquiry({
                email: input.email,
                subject,
                message: reportMessage,
                inquiryType: INQUIRY_TYPES.TECHNICAL,
                userId: currentUser.id,
                status: INQUIRY_STATUSES.UNRESOLVED
            });
            const adminIds = await transactionalUserRepository.listActiveAdminIds();
            await transactionalNotificationRepository.createForUsers({
                userIds: adminIds,
                type: NOTIFICATION_TYPES.SUPPORT_INQUIRY,
                actorId: currentUser.id,
                targetType: NOTIFICATION_TARGET_TYPES.INQUIRY,
                targetId: createdInquiry.id,
                message: `New reported conversation: "${thread.listing?.title || `Thread #${thread.id}`}".`
            });
            return createdInquiry;
        });

        return ok({ inquiry });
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
