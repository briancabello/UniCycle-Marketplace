import {
    canStartListingThread,
    getThreadRecipientId,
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
import { LISTING_ACTIVITY_TYPES } from '../../domain/listings/listingRules.js';
import {
    CASE_PRIORITIES,
    CASE_STATUSES,
    CASE_SUBJECT_TYPES,
    CASE_TYPES,
    MODERATION_ACTION_TYPES,
    SUPPORT_TOPICS
} from '../../domain/cases/caseRules.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SUBMISSION_KEY_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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

const isMessagingRestrictedFor = async (caseRepository, userId) => {
    const restrictions = await Promise.all([
        MODERATION_ACTION_TYPES.TEMPORARY_MESSAGING_RESTRICTION,
        MODERATION_ACTION_TYPES.TEMPORARY_ACCOUNT_RESTRICTION,
        MODERATION_ACTION_TYPES.PERMANENT_SUSPENSION
    ].map((actionType) => caseRepository.hasActiveRestriction(
        CASE_SUBJECT_TYPES.ACCOUNT,
        userId,
        actionType
    )));
    return restrictions.some(Boolean);
};

export const createMessagingUseCases = ({
    caseRepository = {
        hasActiveRestriction: async () => false,
        isUserBlockedBetween: async () => false,
        findBySubmissionKey: async () => null
    },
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
        const submissionKey = String(input.submissionKey || '').trim();
        if (submissionKey && !SUBMISSION_KEY_PATTERN.test(submissionKey)) {
            return fail('This form has expired. Refresh the page and try again.', 'INVALID_SUBMISSION_KEY');
        }
        if (submissionKey) {
            const existingCase = await caseRepository.findBySubmissionKey(submissionKey);
            if (existingCase) return ok({ inquiry: existingCase, case: existingCase, duplicate: true });
        }

        const inquiry = await unitOfWork.run(async ({
            caseRepository: transactionalCaseRepository,
            notificationRepository: transactionalNotificationRepository,
            userRepository: transactionalUserRepository
        }) => {
            const caseType = CASE_TYPES.SUPPORT;
            const createdCase = await transactionalCaseRepository.createCase({
                caseType,
                internalStatus: CASE_STATUSES.NEW,
                subject: input.subject,
                suggestedPriority: CASE_PRIORITIES.NORMAL,
                createdBy: null,
                submissionKey: submissionKey || null,
                dueAt: new Date(Date.now() + (72 * 60 * 60 * 1000))
            });
            if (createdCase.wasDuplicate) return createdCase;
            await transactionalCaseRepository.addSupportDetails({
                caseId: createdCase.id,
                topic: SUPPORT_TOPICS.GENERAL,
                preferredResponseMethod: 'email',
                contactEmail: input.email
            });
            await transactionalCaseRepository.addMessage({
                caseId: createdCase.id,
                senderId: null,
                authorType: 'requester',
                messageKind: 'initial',
                body: input.message
            });
            await transactionalCaseRepository.addEvent({
                caseId: createdCase.id,
                actorId: null,
                eventType: 'anonymous_contact_received',
                afterData: { caseType, status: CASE_STATUSES.NEW }
            });
            const adminIds = await transactionalUserRepository.listActiveAdminIds();
            await transactionalNotificationRepository.createForUsers({
                userIds: adminIds,
                type: NOTIFICATION_TYPES.CASE_CREATED,
                actorId: null,
                targetType: NOTIFICATION_TARGET_TYPES.CASE,
                targetId: createdCase.id,
                message: `New one-way contact ${createdCase.reference}: "${createdCase.subject}".`
            });
            return createdCase;
        });

        return ok({ inquiry, case: inquiry, duplicate: Boolean(inquiry.wasDuplicate) });
    },

    async submitListingReport(listingId, input, currentUser) {
        return fail('Legacy inquiry reports are read-only. Submit reports through the shared case workflow.', 'LEGACY_INQUIRIES_READ_ONLY');
    },

    async getMySupportRequests(currentUser) {
        const inquiries = await messagingRepository.listInquiriesForUser(currentUser.id);
        const replies = await messagingRepository.listRepliesForInquiries(inquiries.map((inquiry) => inquiry.id));
        const repliesByInquiry = new Map();
        for (const reply of replies) {
            if (!repliesByInquiry.has(reply.inquiryId)) repliesByInquiry.set(reply.inquiryId, []);
            repliesByInquiry.get(reply.inquiryId).push(reply);
        }
        for (const inquiry of inquiries) {
            inquiry.replies = repliesByInquiry.get(inquiry.id) || [];
        }
        return ok({ inquiries });
    },

    async addSupportReply(inquiryId, input, currentUser) {
        return fail('Legacy inquiry replies are read-only. Continue communication through the shared case workflow.', 'LEGACY_INQUIRIES_READ_ONLY');
    },

    async startListingThread(listingId, currentUser) {
        const listing = await listingRepository.findById(listingId);

        if (!listing) {
            return fail('Listing not found.', 'LISTING_NOT_FOUND');
        }

        if (!canStartListingThread(listing, currentUser)) {
            return fail('You cannot start a message thread for this listing.', 'THREAD_FORBIDDEN');
        }

        const [isRestricted, isBlocked] = await Promise.all([
            isMessagingRestrictedFor(caseRepository, currentUser.id),
            caseRepository.isUserBlockedBetween(currentUser.id, listing.ownerId)
        ]);
        if (isRestricted) return fail('Your account is temporarily restricted from messaging.', 'MESSAGING_RESTRICTED');
        if (isBlocked) return fail('Messaging is unavailable between these accounts.', 'USER_BLOCKED');

        const thread = await unitOfWork.run(async ({
            listingRepository: transactionalListingRepository,
            messagingRepository: transactionalMessagingRepository
        }) => {
            const openedThread = await transactionalMessagingRepository.findOrCreateThread({
                listingId: listing.id,
                buyerId: currentUser.id,
                sellerId: listing.ownerId
            });
            if (openedThread.isNew) {
                await transactionalListingRepository.recordActivityEvent(
                    listing.id,
                    LISTING_ACTIVITY_TYPES.INQUIRY,
                    currentUser.id
                );
            }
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

        const [isRestricted, isBlocked] = await Promise.all([
            isMessagingRestrictedFor(caseRepository, currentUser.id),
            caseRepository.isUserBlockedBetween(currentUser.id, recipientId)
        ]);
        if (isRestricted) return fail('Your account is temporarily restricted from messaging.', 'MESSAGING_RESTRICTED');
        if (isBlocked) return fail('Messaging is unavailable between these accounts.', 'USER_BLOCKED');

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
        return fail('Legacy conversation reports are read-only. Submit reports through the shared case workflow.', 'LEGACY_INQUIRIES_READ_ONLY');
    },

    async listSupportInquiries(filters = {}) {
        if (filters.status && !isValidInquiryStatus(filters.status)) {
            return fail('Invalid inquiry status filter.', 'INVALID_INQUIRY_STATUS');
        }

        const inquiries = await messagingRepository.listInquiries(filters);
        const statusCounts = await messagingRepository.countInquiriesByStatus();
        const replies = await messagingRepository.listRepliesForInquiries(inquiries.map((inquiry) => inquiry.id));
        const repliesByInquiry = new Map();
        for (const reply of replies) {
            if (!repliesByInquiry.has(reply.inquiryId)) repliesByInquiry.set(reply.inquiryId, []);
            repliesByInquiry.get(reply.inquiryId).push(reply);
        }
        for (const inquiry of inquiries) {
            inquiry.replies = repliesByInquiry.get(inquiry.id) || [];
        }
        return ok({ inquiries, filters, statusCounts });
    },

    async updateInquiry(id, input, currentUser) {
        return fail('Legacy inquiry updates are read-only. Manage support through the shared case workflow.', 'LEGACY_INQUIRIES_READ_ONLY');
    }
});
