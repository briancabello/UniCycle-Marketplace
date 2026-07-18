import {
    CASE_MESSAGE_LIMITS,
    CASE_POLICY_LIMITS,
    CASE_PRIORITIES,
    CASE_STATUSES,
    CASE_SUBJECT_TYPES,
    CASE_TYPES,
    MODERATION_ACTION_TYPES,
    REPORT_REASONS,
    SUPPORT_TOPICS,
    canAppealModerationAction,
    canReviewAppeal,
    canTransitionCaseStatus,
    canWithdrawReport,
    isAppealableModerationAction,
    isCaseOpenForEvidence,
    isPermanentModerationAction,
    isReversibleModerationAction,
    isValidCasePriority,
    isValidCaseStatus,
    isValidCaseType,
    isValidReportReason,
    isValidSupportTopic,
    requiresSecondApproval,
    suggestReportPriority
} from '../../domain/cases/caseRules.js';
import {
    NOTIFICATION_TARGET_TYPES,
    NOTIFICATION_TYPES
} from '../../domain/notifications/notificationRules.js';
import {
    STAFF_PERMISSIONS,
    hasStaffPermission
} from '../../domain/users/userRules.js';
import { LISTING_STATUSES } from '../../domain/listings/listingRules.js';
import { fail, ok } from '../../shared/result.js';

const requiredText = (value) => typeof value === 'string' && value.trim().length > 0;

const normalizeText = (value) => String(value || '').trim();

const submissionKeyPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const resolveSubmission = async ({ input, currentUser, caseRepository }) => {
    const submissionKey = normalizeText(input?.submissionKey);
    if (!submissionKey) return { submissionKey: null, existingCase: null };
    if (!submissionKeyPattern.test(submissionKey)) {
        return { error: 'This form has expired. Refresh the page and try again.' };
    }
    return {
        submissionKey,
        existingCase: await caseRepository.findBySubmissionKeyForUser(submissionKey, currentUser.id)
    };
};

const safeJson = (value, fallback = {}) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return fallback;
    return value;
};

const dueAtForPriority = (priority, now = new Date()) => {
    const hours = {
        [CASE_PRIORITIES.URGENT]: 4,
        [CASE_PRIORITIES.HIGH]: 24,
        [CASE_PRIORITIES.NORMAL]: 72,
        [CASE_PRIORITIES.LOW]: 120
    }[priority] || 72;
    return new Date(now.getTime() + (hours * 60 * 60 * 1000));
};

const validateCaseMessage = ({ subject, body }) => {
    if (!requiredText(subject)) return 'Please enter a subject.';
    if (subject.length > CASE_MESSAGE_LIMITS.SUBJECT_MAX_LENGTH) {
        return `Subject must be ${CASE_MESSAGE_LIMITS.SUBJECT_MAX_LENGTH} characters or fewer.`;
    }
    if (!requiredText(body)) return 'Please describe what happened.';
    if (body.length > CASE_MESSAGE_LIMITS.BODY_MAX_LENGTH) {
        return `Message must be ${CASE_MESSAGE_LIMITS.BODY_MAX_LENGTH} characters or fewer.`;
    }
    return null;
};

const supportCaseTypeForTopic = (topic) => {
    if (topic === SUPPORT_TOPICS.TECHNICAL_ISSUE) return CASE_TYPES.TECHNICAL_ISSUE;
    if (topic === SUPPORT_TOPICS.FEEDBACK) return CASE_TYPES.FEEDBACK;
    return CASE_TYPES.SUPPORT;
};

const publicParticipantIds = (participants) => [...new Set(participants
    .filter((participant) => participant.canViewPublicMessages)
    .filter((participant) => ['requester', 'reporter'].includes(participant.participantRole))
    .map((participant) => participant.userId))];

const listingEvidenceSnapshot = (listing) => ({
    id: listing.id,
    title: listing.title,
    description: listing.description,
    categoryId: listing.categoryId || listing.category?._id || listing.category?.id || null,
    ownerId: listing.ownerId,
    retailPrice: listing.price?.retail ?? listing.retailPrice ?? null,
    askingPrice: listing.price?.asking ?? listing.askingPrice ?? null,
    condition: listing.condition,
    status: listing.status,
    meetupLocation: listing.meetupLocation || null,
    images: (listing.images || []).map((image) => ({
        id: image.id || image._id,
        path: image.path,
        filename: image.filename || null
    })),
    capturedAt: new Date().toISOString()
});

const messageEvidenceSnapshot = ({ thread, messages, selectedMessageId }) => {
    const selectedIndex = selectedMessageId
        ? messages.findIndex((message) => String(message.id) === String(selectedMessageId))
        : messages.length - 1;
    const anchorIndex = selectedIndex >= 0 ? selectedIndex : Math.max(0, messages.length - 1);
    const start = Math.max(0, anchorIndex - 5);
    const end = Math.min(messages.length, anchorIndex + 6);
    const selectedMessages = messages.slice(start, end);

    return {
        thread: {
            id: thread.id,
            listingId: thread.listingId,
            buyerId: thread.buyerId,
            sellerId: thread.sellerId,
            status: thread.status
        },
        selectedMessageId: selectedMessageId || selectedMessages.at(-1)?.id || null,
        contextWindow: {
            before: Math.max(0, anchorIndex - start),
            after: Math.max(0, end - anchorIndex - 1)
        },
        messages: selectedMessages.map((message) => ({
            id: message.id,
            senderId: message.senderId,
            recipientId: message.recipientId,
            body: message.body,
            createdAt: message.createdAt,
            readAt: message.readAt || null
        })),
        capturedAt: new Date().toISOString()
    };
};

const publicCaseMilestones = (events) => {
    const actionTakenEvent = events.find((event) => {
        if (event.eventType === 'moderation_action_applied') return true;
        if (event.eventType !== 'status_changed') return false;

        const afterData = typeof event.afterData === 'string'
            ? (() => {
                try {
                    return JSON.parse(event.afterData);
                } catch {
                    return null;
                }
            })()
            : event.afterData;
        return afterData?.status === CASE_STATUSES.ACTION_TAKEN;
    });

    return {
        actionTakenAt: actionTakenEvent?.createdAt || null
    };
};

const withAttachmentReceipts = (attachments, events) => {
    const receiptEvents = new Map();
    events.forEach((event) => {
        if (event.eventType !== 'private_attachment_received' || event.targetType !== 'case_attachment') return;
        receiptEvents.set(String(event.targetId), event);
    });
    return attachments.map((attachment) => {
        const receipt = receiptEvents.get(String(attachment.id));
        return {
            ...attachment,
            receivedAt: receipt?.createdAt || null,
            receivedBy: receipt?.actor || null
        };
    });
};

const mayManagePrivateEvidence = (supportCase, currentUser) => {
    if (currentUser?.role !== 'admin') return false;
    if ([CASE_TYPES.SUPPORT, CASE_TYPES.TECHNICAL_ISSUE, CASE_TYPES.FEEDBACK].includes(supportCase.caseType)) {
        return hasStaffPermission(currentUser, STAFF_PERMISSIONS.MANAGE_SUPPORT);
    }
    if (supportCase.caseType === CASE_TYPES.REPORT) {
        return hasStaffPermission(currentUser, STAFF_PERMISSIONS.MANAGE_REPORTS) &&
            hasStaffPermission(currentUser, STAFF_PERMISSIONS.VIEW_SENSITIVE_EVIDENCE);
    }
    if (supportCase.caseType === CASE_TYPES.APPEAL) {
        return hasStaffPermission(currentUser, STAFF_PERMISSIONS.REVIEW_APPEALS) &&
            hasStaffPermission(currentUser, STAFF_PERMISSIONS.VIEW_SENSITIVE_EVIDENCE);
    }
    return false;
};

const hydrateStudentCase = async (caseRepository, supportCase) => {
    const [messages, subjects, attachments, events] = await Promise.all([
        caseRepository.listMessages(supportCase.id),
        caseRepository.listSubjects(supportCase.id),
        caseRepository.listAttachments(supportCase.id),
        caseRepository.listEvents(supportCase.id)
    ]);
    return {
        ...supportCase,
        messages,
        subjects,
        attachments: withAttachmentReceipts(attachments, events),
        publicMilestones: publicCaseMilestones(events)
    };
};

const hydrateAdminCase = async (caseRepository, supportCase) => {
    const [messages, subjects, participants, internalNotes, evidence, events, moderationActions, attachments] = await Promise.all([
        caseRepository.listMessages(supportCase.id),
        caseRepository.listSubjects(supportCase.id),
        caseRepository.listParticipants(supportCase.id),
        caseRepository.listInternalNotes(supportCase.id),
        caseRepository.listEvidence(supportCase.id),
        caseRepository.listEvents(supportCase.id),
        caseRepository.listModerationActions(supportCase.id),
        caseRepository.listAttachments(supportCase.id)
    ]);
    const reportedParticipant = participants.find((participant) => participant.participantRole === 'reported_student');
    const [accountContext, relatedCases] = await Promise.all([
        reportedParticipant
            ? caseRepository.getAccountModerationContext(reportedParticipant.userId, supportCase.id)
            : null,
        caseRepository.listRelatedCasesForSubjects(supportCase.id, subjects)
    ]);
    return {
        ...supportCase,
        messages,
        subjects,
        participants,
        internalNotes,
        evidence,
        events,
        moderationActions,
        attachments: withAttachmentReceipts(attachments, events),
        accountContext,
        relatedCases
    };
};

const findActionTargetUserId = async ({ action, listingRepository }) => {
    if (action.targetType === CASE_SUBJECT_TYPES.ACCOUNT) return Number(action.targetId);
    if (action.targetType === CASE_SUBJECT_TYPES.LISTING) {
        const listing = await listingRepository.findById(action.targetId);
        return listing?.ownerId || null;
    }
    return null;
};

export const createCaseUseCases = ({
    caseRepository,
    listingRepository,
    marketplaceReadRepository,
    messagingRepository,
    notificationRepository,
    userRepository,
    caseEvidenceStorage,
    unitOfWork
}) => ({
    async getReportOptions(currentUser) {
        if (!currentUser?.id) return fail('Authentication is required.', 'AUTHENTICATION_REQUIRED');

        const [allListings, threads] = await Promise.all([
            marketplaceReadRepository.getActiveListings(),
            messagingRepository.listThreadsForUser(currentUser.id)
        ]);
        const listings = allListings
            .filter((listing) => String(listing.ownerId) !== String(currentUser.id))
            .slice(0, 50)
            .map((listing) => ({
                type: CASE_SUBJECT_TYPES.LISTING,
                id: listing.id,
                label: listing.title,
                description: `Listing by ${listing.owner?.firstName || 'another student'}`
            }));

        const accountsById = new Map();
        const conversations = [];
        const messages = [];
        for (const thread of threads.slice(0, 30)) {
            const peer = String(thread.buyerId) === String(currentUser.id) ? thread.seller : thread.buyer;
            if (peer?.id && String(peer.id) !== String(currentUser.id)) {
                accountsById.set(String(peer.id), {
                    type: CASE_SUBJECT_TYPES.ACCOUNT,
                    id: peer.id,
                    label: `${peer.firstName} ${peer.lastName}`.trim(),
                    description: `Student in conversation about ${thread.listing?.title || `listing #${thread.listingId}`}`
                });
            }
            conversations.push({
                type: CASE_SUBJECT_TYPES.CONVERSATION,
                id: thread.id,
                label: thread.listing?.title || `Conversation #${thread.id}`,
                description: peer ? `Conversation with ${peer.firstName} ${peer.lastName}` : `Conversation #${thread.id}`
            });
            const threadMessages = await messagingRepository.listMessagesForThread(thread.id);
            threadMessages
                .filter((message) => String(message.recipientId) === String(currentUser.id))
                .slice(-10)
                .forEach((message) => messages.push({
                    type: CASE_SUBJECT_TYPES.MESSAGE,
                    id: message.id,
                    conversationId: thread.id,
                    label: `${message.sender?.firstName || 'Student'}: ${String(message.body || '').slice(0, 72)}`,
                    description: thread.listing?.title || `Conversation #${thread.id}`
                }));
        }

        return ok({
            listings,
            accounts: [...accountsById.values()],
            conversations,
            messages
        });
    },

    async getReportContext(input, currentUser) {
        if (!currentUser?.id) return fail('Authentication is required.', 'AUTHENTICATION_REQUIRED');
        const targetType = normalizeText(input?.targetType);
        const targetId = Number.parseInt(input?.targetId, 10);
        if (!Object.values(CASE_SUBJECT_TYPES).includes(targetType) || !Number.isInteger(targetId)) {
            return fail('Choose a valid marketplace object to report.', 'INVALID_REPORT_TARGET');
        }

        if (targetType === CASE_SUBJECT_TYPES.LISTING) {
            const listing = await listingRepository.findById(targetId);
            if (!listing || String(listing.ownerId) === String(currentUser.id)) {
                return fail('That listing is not available to report.', 'INVALID_REPORT_TARGET');
            }
            return ok({ type: targetType, id: listing.id, label: listing.title, description: 'Listing details will be preserved when submitted.' });
        }
        if (targetType === CASE_SUBJECT_TYPES.CONVERSATION) {
            const thread = await messagingRepository.findThreadForUser(targetId, currentUser.id);
            if (!thread) return fail('That conversation is not available to report.', 'INVALID_REPORT_TARGET');
            return ok({ type: targetType, id: thread.id, label: thread.listing?.title || `Conversation #${thread.id}`, description: 'Relevant conversation context will be preserved.' });
        }
        if (targetType === CASE_SUBJECT_TYPES.MESSAGE) {
            const message = await messagingRepository.findReceivedMessageForUser(targetId, currentUser.id);
            if (!message || (input.conversationId && String(message.threadId) !== String(input.conversationId))) {
                return fail('Only a message you received can be reported.', 'INVALID_REPORT_TARGET');
            }
            const thread = await messagingRepository.findThreadForUser(message.threadId, currentUser.id);
            if (!thread) return fail('That message is not available to report.', 'INVALID_REPORT_TARGET');
            return ok({
                type: targetType,
                id: message.id,
                conversationId: message.threadId,
                label: `${message.sender?.firstName || 'Student'}: ${String(message.body || '').slice(0, 72)}`,
                description: thread.listing?.title || `Conversation #${message.threadId}`
            });
        }
        if (targetType === CASE_SUBJECT_TYPES.ACCOUNT) {
            const account = await userRepository.findById(targetId);
            const isCompromisedSelfReport = String(account?.id) === String(currentUser.id)
                && input.context === 'compromised_account';
            if (!account || account.role !== 'student'
                || (String(account.id) === String(currentUser.id) && !isCompromisedSelfReport)) {
                return fail('That account is not available to report.', 'INVALID_REPORT_TARGET');
            }
            return ok({
                type: targetType,
                id: account.id,
                context: isCompromisedSelfReport ? 'compromised_account' : '',
                label: isCompromisedSelfReport ? 'My account security' : `${account.firstName} ${account.lastName}`,
                description: isCompromisedSelfReport ? 'Report signs that someone else accessed your account.' : 'Account details will be preserved when submitted.'
            });
        }
        return fail('Choose a supported report target.', 'INVALID_REPORT_TARGET');
    },

    async submitSupport(input, currentUser) {
        if (!currentUser?.id) return fail('Authentication is required.', 'AUTHENTICATION_REQUIRED');
        const submission = await resolveSubmission({ input, currentUser, caseRepository });
        if (submission.error) return fail(submission.error, 'INVALID_SUBMISSION_KEY');
        if (submission.existingCase) return ok({ case: submission.existingCase, duplicate: true });

        const topic = normalizeText(input.topic) || SUPPORT_TOPICS.GENERAL;
        if (!isValidSupportTopic(topic)) return fail('Please choose a valid support topic.', 'INVALID_SUPPORT_TOPIC');

        const subject = normalizeText(input.subject);
        const body = normalizeText(input.body);
        const validationMessage = validateCaseMessage({ subject, body });
        if (validationMessage) return fail(validationMessage, 'INVALID_SUPPORT_CASE');

        const caseType = supportCaseTypeForTopic(topic);
        const supportCase = await unitOfWork.run(async ({
            caseRepository: transactionalCaseRepository,
            notificationRepository: transactionalNotificationRepository,
            userRepository: transactionalUserRepository
        }) => {
            const createdCase = await transactionalCaseRepository.createCase({
                caseType,
                internalStatus: CASE_STATUSES.NEW,
                subject,
                suggestedPriority: CASE_PRIORITIES.NORMAL,
                createdBy: currentUser.id,
                submissionKey: submission.submissionKey,
                dueAt: dueAtForPriority(CASE_PRIORITIES.NORMAL)
            });
            if (createdCase.wasDuplicate) return createdCase;
            await transactionalCaseRepository.addSupportDetails({
                caseId: createdCase.id,
                topic,
                diagnostics: safeJson(input.diagnostics, null)
            });
            await transactionalCaseRepository.addParticipant({
                caseId: createdCase.id,
                userId: currentUser.id,
                participantRole: 'requester'
            });
            await transactionalCaseRepository.addMessage({
                caseId: createdCase.id,
                senderId: currentUser.id,
                authorType: 'requester',
                messageKind: 'initial',
                body
            });
            await transactionalCaseRepository.addEvent({
                caseId: createdCase.id,
                actorId: currentUser.id,
                eventType: 'case_created',
                afterData: { caseType, status: CASE_STATUSES.NEW, topic }
            });
            const adminIds = await transactionalUserRepository.listActiveAdminIds();
            await transactionalNotificationRepository.createForUsers({
                userIds: adminIds,
                type: NOTIFICATION_TYPES.CASE_CREATED,
                actorId: currentUser.id,
                targetType: NOTIFICATION_TARGET_TYPES.CASE,
                targetId: createdCase.id,
                message: `New ${caseType.replace('_', ' ')} case ${createdCase.reference}: "${subject}".`
            });
            return createdCase;
        });

        return ok({ case: supportCase, duplicate: Boolean(supportCase.wasDuplicate) });
    },

    async submitPublicContact(input) {
        // Anonymous public contact creates a one-way case (created_by NULL);
        // staff replies are blocked by the ANONYMOUS_CASE_ONE_WAY guard, and the
        // contact email is stored on support_case_details for manual follow-up.
        const email = normalizeText(input.email).toLowerCase();
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return fail('Please provide a valid email address.', 'INVALID_CONTACT_EMAIL');
        }

        const topic = normalizeText(input.topic) || SUPPORT_TOPICS.GENERAL;
        const resolvedTopic = isValidSupportTopic(topic) ? topic : SUPPORT_TOPICS.GENERAL;
        const subject = normalizeText(input.subject);
        const body = normalizeText(input.body);
        const validationMessage = validateCaseMessage({ subject, body });
        if (validationMessage) return fail(validationMessage, 'INVALID_SUPPORT_CASE');

        const caseType = supportCaseTypeForTopic(resolvedTopic);
        const supportCase = await unitOfWork.run(async ({
            caseRepository: transactionalCaseRepository,
            notificationRepository: transactionalNotificationRepository,
            userRepository: transactionalUserRepository
        }) => {
            const createdCase = await transactionalCaseRepository.createCase({
                caseType,
                internalStatus: CASE_STATUSES.NEW,
                subject,
                suggestedPriority: CASE_PRIORITIES.NORMAL,
                createdBy: null,
                submissionKey: null,
                dueAt: dueAtForPriority(CASE_PRIORITIES.NORMAL)
            });
            await transactionalCaseRepository.addSupportDetails({
                caseId: createdCase.id,
                topic: resolvedTopic,
                preferredResponseMethod: 'email',
                contactEmail: email
            });
            await transactionalCaseRepository.addMessage({
                caseId: createdCase.id,
                senderId: null,
                authorType: 'requester',
                messageKind: 'initial',
                body
            });
            await transactionalCaseRepository.addEvent({
                caseId: createdCase.id,
                actorId: null,
                eventType: 'case_created',
                afterData: { caseType, status: CASE_STATUSES.NEW, topic: resolvedTopic, anonymous: true }
            });
            const adminIds = await transactionalUserRepository.listActiveAdminIds();
            await transactionalNotificationRepository.createForUsers({
                userIds: adminIds,
                type: NOTIFICATION_TYPES.CASE_CREATED,
                actorId: null,
                targetType: NOTIFICATION_TARGET_TYPES.CASE,
                targetId: createdCase.id,
                message: `New public contact case ${createdCase.reference}: "${subject}".`
            });
            return createdCase;
        });

        return ok({ case: supportCase });
    },

    async submitListingReport(listingId, input, currentUser) {
        if (!currentUser?.id) return fail('Authentication is required.', 'AUTHENTICATION_REQUIRED');
        const submission = await resolveSubmission({ input, currentUser, caseRepository });
        if (submission.error) return fail(submission.error, 'INVALID_SUBMISSION_KEY');
        if (submission.existingCase) return ok({ case: submission.existingCase, duplicate: true });

        const reason = normalizeText(input.reason) || REPORT_REASONS.OTHER;
        const subject = normalizeText(input.subject) || 'Reported listing';
        const body = normalizeText(input.body || input.message);
        if (!isValidReportReason(reason)) return fail('Please choose a valid report reason.', 'INVALID_REPORT_REASON');
        const validationMessage = validateCaseMessage({ subject, body });
        if (validationMessage) return fail(validationMessage, 'INVALID_REPORT');

        const listing = await listingRepository.findById(listingId);
        if (!listing) return fail('Listing not found.', 'LISTING_NOT_FOUND');
        if (String(listing.ownerId) === String(currentUser.id)) {
            return fail('You cannot report your own listing.', 'OWN_LISTING');
        }

        const immediateDanger = Boolean(input.immediateDanger);
        const suggestedPriority = suggestReportPriority({ reason, immediateDanger });
        const reportCase = await unitOfWork.run(async ({
            caseRepository: transactionalCaseRepository,
            notificationRepository: transactionalNotificationRepository,
            userRepository: transactionalUserRepository
        }) => {
            const createdCase = await transactionalCaseRepository.createCase({
                caseType: CASE_TYPES.REPORT,
                internalStatus: CASE_STATUSES.NEW,
                subject: subject === 'Reported listing' ? `Report: ${listing.title}` : subject,
                suggestedPriority,
                createdBy: currentUser.id,
                submissionKey: submission.submissionKey,
                dueAt: dueAtForPriority(suggestedPriority)
            });
            if (createdCase.wasDuplicate) return createdCase;
            await transactionalCaseRepository.addReportDetails({
                caseId: createdCase.id,
                reason,
                incidentAnswers: safeJson(input.incidentAnswers),
                immediateDanger
            });
            await transactionalCaseRepository.addParticipant({
                caseId: createdCase.id,
                userId: currentUser.id,
                participantRole: 'reporter'
            });
            await transactionalCaseRepository.addParticipant({
                caseId: createdCase.id,
                userId: listing.ownerId,
                participantRole: 'reported_student',
                canViewPublicMessages: false
            });
            await transactionalCaseRepository.addSubject({
                caseId: createdCase.id,
                subjectType: CASE_SUBJECT_TYPES.LISTING,
                subjectId: listing.id,
                label: listing.title
            });
            await transactionalCaseRepository.addSubject({
                caseId: createdCase.id,
                subjectType: CASE_SUBJECT_TYPES.ACCOUNT,
                subjectId: listing.ownerId,
                label: `Listing owner #${listing.ownerId}`
            });
            await transactionalCaseRepository.addMessage({
                caseId: createdCase.id,
                senderId: currentUser.id,
                authorType: 'requester',
                messageKind: 'initial',
                body
            });
            await transactionalCaseRepository.addEvidence({
                caseId: createdCase.id,
                subjectType: CASE_SUBJECT_TYPES.LISTING,
                subjectId: listing.id,
                evidenceType: 'listing_snapshot',
                snapshot: listingEvidenceSnapshot(listing),
                capturedBy: currentUser.id
            });
            await transactionalCaseRepository.addEvent({
                caseId: createdCase.id,
                actorId: currentUser.id,
                eventType: 'report_created',
                targetType: CASE_SUBJECT_TYPES.LISTING,
                targetId: listing.id,
                afterData: { reason, suggestedPriority, immediateDanger }
            });
            const adminIds = await transactionalUserRepository.listActiveAdminIds();
            await transactionalNotificationRepository.createForUsers({
                userIds: adminIds,
                type: NOTIFICATION_TYPES.REPORT_CREATED,
                actorId: currentUser.id,
                targetType: NOTIFICATION_TARGET_TYPES.CASE,
                targetId: createdCase.id,
                message: `New listing report ${createdCase.reference}: "${listing.title}".`
            });
            return createdCase;
        });

        return ok({ case: reportCase, duplicate: Boolean(reportCase.wasDuplicate) });
    },

    async submitAccountReport(accountId, input, currentUser) {
        if (!currentUser?.id) return fail('Authentication is required.', 'AUTHENTICATION_REQUIRED');
        const submission = await resolveSubmission({ input, currentUser, caseRepository });
        if (submission.error) return fail(submission.error, 'INVALID_SUBMISSION_KEY');
        if (submission.existingCase) return ok({ case: submission.existingCase, duplicate: true });

        const targetId = Number.parseInt(accountId, 10);
        const reason = normalizeText(input.reason) || REPORT_REASONS.OTHER;
        const body = normalizeText(input.body || input.message);
        const compromisedAccount = Boolean(input.incidentAnswers?.compromisedAccount);
        if (!Number.isInteger(targetId)
            || (String(targetId) === String(currentUser.id) && !compromisedAccount)) {
            return fail('Please choose a valid account to report.', 'INVALID_REPORT_TARGET');
        }
        if (!isValidReportReason(reason)) return fail('Please choose a valid report reason.', 'INVALID_REPORT_REASON');
        const validationMessage = validateCaseMessage({ subject: 'Reported account', body });
        if (validationMessage) return fail(validationMessage, 'INVALID_REPORT');

        const targetUser = await userRepository.findById(targetId);
        if (!targetUser || targetUser.role !== 'student') return fail('Account not found.', 'ACCOUNT_NOT_FOUND');

        const immediateDanger = Boolean(input.immediateDanger);
        const suggestedPriority = suggestReportPriority({ reason, immediateDanger });
        const reportCase = await unitOfWork.run(async ({
            caseRepository: transactionalCaseRepository,
            notificationRepository: transactionalNotificationRepository,
            userRepository: transactionalUserRepository
        }) => {
            const subject = (compromisedAccount
                ? 'Compromised account concern'
                : `Report: ${targetUser.firstName} ${targetUser.lastName}`)
                .slice(0, CASE_MESSAGE_LIMITS.SUBJECT_MAX_LENGTH);
            const createdCase = await transactionalCaseRepository.createCase({
                caseType: CASE_TYPES.REPORT,
                internalStatus: CASE_STATUSES.NEW,
                subject,
                suggestedPriority,
                createdBy: currentUser.id,
                submissionKey: submission.submissionKey,
                dueAt: dueAtForPriority(suggestedPriority)
            });
            if (createdCase.wasDuplicate) return createdCase;
            await transactionalCaseRepository.addReportDetails({
                caseId: createdCase.id,
                reason,
                incidentAnswers: safeJson(input.incidentAnswers),
                immediateDanger
            });
            await transactionalCaseRepository.addParticipant({
                caseId: createdCase.id,
                userId: currentUser.id,
                participantRole: 'reporter'
            });
            if (String(targetId) !== String(currentUser.id)) {
                await transactionalCaseRepository.addParticipant({
                    caseId: createdCase.id,
                    userId: targetId,
                    participantRole: 'reported_student',
                    canViewPublicMessages: false
                });
            }
            await transactionalCaseRepository.addSubject({
                caseId: createdCase.id,
                subjectType: CASE_SUBJECT_TYPES.ACCOUNT,
                subjectId: targetId,
                label: compromisedAccount ? 'Requesting student account' : `${targetUser.firstName} ${targetUser.lastName}`
            });
            await transactionalCaseRepository.addMessage({
                caseId: createdCase.id,
                senderId: currentUser.id,
                authorType: 'requester',
                messageKind: 'initial',
                body
            });
            await transactionalCaseRepository.addEvidence({
                caseId: createdCase.id,
                subjectType: CASE_SUBJECT_TYPES.ACCOUNT,
                subjectId: targetId,
                evidenceType: 'account_snapshot',
                snapshot: {
                    id: targetUser.id,
                    username: targetUser.username,
                    role: targetUser.role,
                    accountStatus: targetUser.accountStatus,
                    capturedAt: new Date().toISOString()
                },
                capturedBy: currentUser.id
            });
            await transactionalCaseRepository.addEvent({
                caseId: createdCase.id,
                actorId: currentUser.id,
                eventType: 'report_created',
                targetType: CASE_SUBJECT_TYPES.ACCOUNT,
                targetId,
                afterData: { reason, suggestedPriority, immediateDanger }
            });
            const adminIds = await transactionalUserRepository.listActiveAdminIds();
            await transactionalNotificationRepository.createForUsers({
                userIds: adminIds,
                type: NOTIFICATION_TYPES.REPORT_CREATED,
                actorId: currentUser.id,
                targetType: NOTIFICATION_TARGET_TYPES.CASE,
                targetId: createdCase.id,
                message: `New account report ${createdCase.reference}.`
            });
            return createdCase;
        });

        return ok({ case: reportCase, duplicate: Boolean(reportCase.wasDuplicate) });
    },

    async submitConversationReport(threadId, input, currentUser) {
        if (!currentUser?.id) return fail('Authentication is required.', 'AUTHENTICATION_REQUIRED');
        const submission = await resolveSubmission({ input, currentUser, caseRepository });
        if (submission.error) return fail(submission.error, 'INVALID_SUBMISSION_KEY');
        if (submission.existingCase) return ok({ case: submission.existingCase, duplicate: true });

        const reason = normalizeText(input.reason) || REPORT_REASONS.OTHER;
        const note = normalizeText(input.body || input.note);
        if (!isValidReportReason(reason)) return fail('Please choose a valid report reason.', 'INVALID_REPORT_REASON');
        if (!requiredText(note)) return fail('Please describe what happened.', 'INVALID_REPORT');
        if (note.length > CASE_MESSAGE_LIMITS.REPORT_NOTE_MAX_LENGTH) {
            return fail(`Report details must be ${CASE_MESSAGE_LIMITS.REPORT_NOTE_MAX_LENGTH} characters or fewer.`, 'INVALID_REPORT');
        }

        const thread = await messagingRepository.findThreadForUser(threadId, currentUser.id);
        if (!thread) return fail('Message thread not found.', 'THREAD_NOT_FOUND');
        const messages = await messagingRepository.listMessagesForThread(thread.id);
        const isMessageReport = input.targetType === CASE_SUBJECT_TYPES.MESSAGE;
        const selectedMessage = isMessageReport
            ? messages.find((message) => String(message.id) === String(input.selectedMessageId))
            : null;
        if (isMessageReport && (!selectedMessage
            || String(selectedMessage.recipientId) !== String(currentUser.id))) {
            return fail('Only a message you received can be reported.', 'INVALID_REPORT_TARGET');
        }
        const otherParticipantId = String(thread.buyerId) === String(currentUser.id)
            ? thread.sellerId
            : thread.buyerId;
        const immediateDanger = Boolean(input.immediateDanger);
        const suggestedPriority = suggestReportPriority({ reason, immediateDanger });
        const evidenceSnapshot = messageEvidenceSnapshot({
            thread,
            messages,
            selectedMessageId: input.selectedMessageId
        });
        const subject = `${isMessageReport ? 'Reported message' : 'Reported conversation'}: ${thread.listing?.title || `Thread #${thread.id}`}`
            .slice(0, CASE_MESSAGE_LIMITS.SUBJECT_MAX_LENGTH);

        const reportCase = await unitOfWork.run(async ({
            caseRepository: transactionalCaseRepository,
            notificationRepository: transactionalNotificationRepository,
            userRepository: transactionalUserRepository
        }) => {
            const createdCase = await transactionalCaseRepository.createCase({
                caseType: CASE_TYPES.REPORT,
                internalStatus: CASE_STATUSES.NEW,
                subject,
                suggestedPriority,
                createdBy: currentUser.id,
                submissionKey: submission.submissionKey,
                dueAt: dueAtForPriority(suggestedPriority)
            });
            if (createdCase.wasDuplicate) return createdCase;
            await transactionalCaseRepository.addReportDetails({
                caseId: createdCase.id,
                reason,
                incidentAnswers: safeJson(input.incidentAnswers),
                immediateDanger
            });
            await transactionalCaseRepository.addParticipant({
                caseId: createdCase.id,
                userId: currentUser.id,
                participantRole: 'reporter'
            });
            await transactionalCaseRepository.addParticipant({
                caseId: createdCase.id,
                userId: otherParticipantId,
                participantRole: 'reported_student',
                canViewPublicMessages: false
            });
            await transactionalCaseRepository.addSubject({
                caseId: createdCase.id,
                subjectType: CASE_SUBJECT_TYPES.CONVERSATION,
                subjectId: thread.id,
                label: `Conversation #${thread.id}`
            });
            if (selectedMessage) {
                await transactionalCaseRepository.addSubject({
                    caseId: createdCase.id,
                    subjectType: CASE_SUBJECT_TYPES.MESSAGE,
                    subjectId: selectedMessage.id,
                    label: `Message from ${selectedMessage.sender?.firstName || 'student'}`
                });
            }
            await transactionalCaseRepository.addSubject({
                caseId: createdCase.id,
                subjectType: CASE_SUBJECT_TYPES.LISTING,
                subjectId: thread.listingId,
                label: thread.listing?.title || `Listing #${thread.listingId}`
            });
            await transactionalCaseRepository.addSubject({
                caseId: createdCase.id,
                subjectType: CASE_SUBJECT_TYPES.ACCOUNT,
                subjectId: otherParticipantId,
                label: `Reported account #${otherParticipantId}`
            });
            await transactionalCaseRepository.addMessage({
                caseId: createdCase.id,
                senderId: currentUser.id,
                authorType: 'requester',
                messageKind: 'initial',
                body: note
            });
            await transactionalCaseRepository.addEvidence({
                caseId: createdCase.id,
                subjectType: isMessageReport ? CASE_SUBJECT_TYPES.MESSAGE : CASE_SUBJECT_TYPES.CONVERSATION,
                subjectId: selectedMessage?.id || thread.id,
                evidenceType: 'message_context',
                snapshot: evidenceSnapshot,
                capturedBy: currentUser.id
            });
            await transactionalCaseRepository.addEvent({
                caseId: createdCase.id,
                actorId: currentUser.id,
                eventType: 'report_created',
                targetType: isMessageReport ? CASE_SUBJECT_TYPES.MESSAGE : CASE_SUBJECT_TYPES.CONVERSATION,
                targetId: selectedMessage?.id || thread.id,
                afterData: {
                    reason,
                    selectedMessageId: evidenceSnapshot.selectedMessageId,
                    suggestedPriority,
                    immediateDanger
                }
            });
            const adminIds = await transactionalUserRepository.listActiveAdminIds();
            await transactionalNotificationRepository.createForUsers({
                userIds: adminIds,
                type: NOTIFICATION_TYPES.REPORT_CREATED,
                actorId: currentUser.id,
                targetType: NOTIFICATION_TARGET_TYPES.CASE,
                targetId: createdCase.id,
                message: `New ${isMessageReport ? 'message' : 'conversation'} report ${createdCase.reference}.`
            });
            return createdCase;
        });

        return ok({ case: reportCase, duplicate: Boolean(reportCase.wasDuplicate) });
    },

    async listMyCases(currentUser) {
        if (!currentUser?.id) return fail('Authentication is required.', 'AUTHENTICATION_REQUIRED');
        const cases = await caseRepository.listForUser(currentUser.id);
        return ok({ cases: await Promise.all(cases.map((item) => hydrateStudentCase(caseRepository, item))) });
    },

    async getMyCase(caseId, currentUser) {
        if (!currentUser?.id) return fail('Authentication is required.', 'AUTHENTICATION_REQUIRED');
        const supportCase = await caseRepository.findForParticipant(caseId, currentUser.id);
        if (!supportCase) return fail('Case not found.', 'CASE_NOT_FOUND');
        return ok({ case: await hydrateStudentCase(caseRepository, supportCase) });
    },

    async replyToCase(caseId, input, currentUser) {
        const body = normalizeText(input.body);
        const messageKind = normalizeText(input.messageKind) || 'reply';
        if (!requiredText(body)) return fail('Reply cannot be empty.', 'INVALID_CASE_REPLY');
        if (body.length > CASE_MESSAGE_LIMITS.BODY_MAX_LENGTH) {
            return fail(`Reply must be ${CASE_MESSAGE_LIMITS.BODY_MAX_LENGTH} characters or fewer.`, 'INVALID_CASE_REPLY');
        }
        if (!['reply', 'information_request', 'resolution_summary'].includes(messageKind)) {
            return fail('Invalid case message type.', 'INVALID_CASE_REPLY');
        }

        const isStaff = currentUser?.role === 'admin';
        const supportCase = isStaff
            ? await caseRepository.findById(caseId)
            : await caseRepository.findForParticipant(caseId, currentUser?.id);
        if (!supportCase) return fail('Case not found.', 'CASE_NOT_FOUND');

        if (isStaff) {
            if (!supportCase.createdById && [CASE_TYPES.SUPPORT, CASE_TYPES.TECHNICAL_ISSUE, CASE_TYPES.FEEDBACK]
                .includes(supportCase.caseType)) {
                return fail('Public contact inquiries are one-way and cannot receive case replies.', 'ANONYMOUS_CASE_ONE_WAY');
            }
            const replyPermission = supportCase.caseType === CASE_TYPES.REPORT
                ? STAFF_PERMISSIONS.MANAGE_REPORTS
                : supportCase.caseType === CASE_TYPES.APPEAL
                    ? STAFF_PERMISSIONS.REVIEW_APPEALS
                    : STAFF_PERMISSIONS.MANAGE_SUPPORT;
            if (!hasStaffPermission(currentUser, replyPermission)) {
                return fail('You do not have permission to reply to this case.', 'CASE_REPLY_FORBIDDEN');
            }
        }

        const message = await unitOfWork.run(async ({
            caseRepository: transactionalCaseRepository,
            notificationRepository: transactionalNotificationRepository,
            userRepository: transactionalUserRepository
        }) => {
            if (!isStaff && [CASE_STATUSES.RESOLVED, CASE_STATUSES.CLOSED].includes(supportCase.internalStatus)) {
                await transactionalCaseRepository.updateStatus(supportCase.id, CASE_STATUSES.REOPENED);
                await transactionalCaseRepository.addEvent({
                    caseId: supportCase.id,
                    actorId: currentUser.id,
                    eventType: 'case_reopened',
                    beforeData: { status: supportCase.internalStatus },
                    afterData: { status: CASE_STATUSES.REOPENED },
                    reason: 'Requester replied after resolution.'
                });
            }

            const createdMessage = await transactionalCaseRepository.addMessage({
                caseId: supportCase.id,
                senderId: currentUser.id,
                authorType: isStaff ? 'staff' : 'requester',
                messageKind,
                body
            });
            await transactionalCaseRepository.addEvent({
                caseId: supportCase.id,
                actorId: currentUser.id,
                eventType: isStaff ? 'staff_replied' : 'requester_replied',
                targetType: 'case_message',
                targetId: createdMessage.id
            });

            if (isStaff) {
                const participants = await transactionalCaseRepository.listParticipants(supportCase.id);
                await transactionalNotificationRepository.createForUsers({
                    userIds: publicParticipantIds(participants),
                    type: NOTIFICATION_TYPES.CASE_REPLY,
                    actorId: currentUser.id,
                    targetType: NOTIFICATION_TARGET_TYPES.CASE,
                    targetId: supportCase.id,
                    message: `Support replied to case ${supportCase.reference}.`
                });
            } else {
                const adminIds = await transactionalUserRepository.listActiveAdminIds();
                await transactionalNotificationRepository.createForUsers({
                    userIds: adminIds,
                    type: NOTIFICATION_TYPES.CASE_REPLY,
                    actorId: currentUser.id,
                    targetType: NOTIFICATION_TARGET_TYPES.CASE,
                    targetId: supportCase.id,
                    message: `New reply on case ${supportCase.reference}.`
                });
            }
            return createdMessage;
        });

        return ok({ message });
    },

    async addAttachment(caseId, file, currentUser) {
        if (!file) return fail('Choose an evidence file to upload.', 'EVIDENCE_REQUIRED');
        const isStaff = currentUser?.role === 'admin';
        const supportCase = isStaff
            ? await caseRepository.findById(caseId)
            : await caseRepository.findForParticipant(caseId, currentUser?.id);
        if (!supportCase) return fail('Case not found.', 'CASE_NOT_FOUND');
        if (!isCaseOpenForEvidence(supportCase.internalStatus)) {
            return fail('Reopen this case before uploading private evidence.', 'CASE_EVIDENCE_LOCKED');
        }
        if (isStaff) {
            const mayAddSupportEvidence = [CASE_TYPES.SUPPORT, CASE_TYPES.TECHNICAL_ISSUE, CASE_TYPES.FEEDBACK]
                .includes(supportCase.caseType) && hasStaffPermission(currentUser, STAFF_PERMISSIONS.MANAGE_SUPPORT);
            const mayAddRestrictedEvidence = [CASE_TYPES.REPORT, CASE_TYPES.APPEAL].includes(supportCase.caseType) &&
                hasStaffPermission(currentUser, STAFF_PERMISSIONS.VIEW_SENSITIVE_EVIDENCE);
            if (!mayAddSupportEvidence && !mayAddRestrictedEvidence) {
                return fail('You do not have permission to add private evidence.', 'STAFF_PERMISSION_REQUIRED');
            }
        }
        const attachmentCount = await caseRepository.countAttachments(caseId);
        if (attachmentCount >= CASE_POLICY_LIMITS.MAX_PRIVATE_ATTACHMENTS) {
            return fail(`A case can have up to ${CASE_POLICY_LIMITS.MAX_PRIVATE_ATTACHMENTS} private attachments.`, 'ATTACHMENT_LIMIT_REACHED');
        }

        const stored = await caseEvidenceStorage.store(file);
        try {
            const attachment = await unitOfWork.run(async ({ caseRepository: transactionalCaseRepository }) => {
                const createdAttachment = await transactionalCaseRepository.addAttachment({
                    caseId,
                    uploadedBy: currentUser.id,
                    ...stored
                });
                await transactionalCaseRepository.addEvent({
                    caseId,
                    actorId: currentUser.id,
                    eventType: 'private_attachment_added',
                    targetType: 'case_attachment',
                    targetId: createdAttachment.id,
                    afterData: { mimeType: createdAttachment.mimeType, byteSize: createdAttachment.byteSize }
                });
                return createdAttachment;
            });
            return ok({ attachment });
        } catch (error) {
            await caseEvidenceStorage.remove(stored.storageKey);
            throw error;
        }
    },

    async getAttachment(attachmentId, currentUser) {
        const attachment = await caseRepository.findAttachmentById(attachmentId);
        if (!attachment) return fail('Evidence not found.', 'ATTACHMENT_NOT_FOUND');
        const isStaff = currentUser?.role === 'admin';
        const supportCase = isStaff
            ? await caseRepository.findById(attachment.caseId)
            : await caseRepository.findForParticipant(attachment.caseId, currentUser?.id);
        if (!supportCase) {
            await caseRepository.addEvent({
                caseId: attachment.caseId,
                actorId: currentUser?.id || null,
                eventType: 'evidence_access_denied',
                targetType: 'case_attachment',
                targetId: attachment.id,
                reason: 'The authenticated user was not an authorized case participant.'
            });
            return fail('Evidence not found.', 'ATTACHMENT_NOT_FOUND');
        }
        if (isStaff) {
            const mayViewSupportEvidence = [CASE_TYPES.SUPPORT, CASE_TYPES.TECHNICAL_ISSUE, CASE_TYPES.FEEDBACK]
                .includes(supportCase.caseType) && hasStaffPermission(currentUser, STAFF_PERMISSIONS.VIEW_SUPPORT);
            const mayViewRestrictedEvidence = [CASE_TYPES.REPORT, CASE_TYPES.APPEAL].includes(supportCase.caseType) &&
                hasStaffPermission(currentUser, STAFF_PERMISSIONS.VIEW_SENSITIVE_EVIDENCE);
            if (!mayViewSupportEvidence && !mayViewRestrictedEvidence) {
                await caseRepository.addEvent({
                    caseId: attachment.caseId,
                    actorId: currentUser.id,
                    eventType: 'evidence_access_denied',
                    targetType: 'case_attachment',
                    targetId: attachment.id,
                    reason: 'The staff member lacked permission to view this evidence class.'
                });
                return fail('You do not have permission to view private evidence.', 'STAFF_PERMISSION_REQUIRED');
            }
        }
        const absolutePath = caseEvidenceStorage.resolve(attachment.storageKey);
        if (!absolutePath) return fail('Evidence not found.', 'ATTACHMENT_NOT_FOUND');
        await caseRepository.addEvent({
            caseId: attachment.caseId,
            actorId: currentUser.id,
            eventType: 'private_attachment_accessed',
            targetType: 'case_attachment',
            targetId: attachment.id,
            reason: isStaff ? 'Authorized staff evidence access.' : 'Authorized participant evidence access.'
        });
        return ok({ attachment, absolutePath });
    },

    async confirmAttachmentReceipt(caseId, attachmentId, currentUser) {
        const supportCase = await caseRepository.findById(caseId);
        if (!supportCase) return fail('Case not found.', 'CASE_NOT_FOUND');
        if (!mayManagePrivateEvidence(supportCase, currentUser)) {
            return fail('You do not have permission to manage private evidence.', 'STAFF_PERMISSION_REQUIRED');
        }
        const attachment = await caseRepository.findAttachmentRecordById(attachmentId);
        if (!attachment || String(attachment.caseId) !== String(caseId) ||
            !['active', 'quarantined'].includes(attachment.storageStatus)) {
            return fail('Evidence not found.', 'ATTACHMENT_NOT_FOUND');
        }
        const receiptRecorded = await caseRepository.recordAttachmentReceipt({
            caseId: supportCase.id,
            attachmentId: attachment.id,
            actorId: currentUser.id
        });
        if (receiptRecorded) return ok({ attachment, alreadyConfirmed: false });

        const events = await caseRepository.listEvents(caseId);
        const existingReceipt = events.find((event) => event.eventType === 'private_attachment_received' &&
            event.targetType === 'case_attachment' && String(event.targetId) === String(attachment.id));
        return existingReceipt
            ? ok({ attachment, alreadyConfirmed: true })
            : fail('Evidence not found.', 'ATTACHMENT_NOT_FOUND');
    },

    async deleteAttachment(caseId, attachmentId, currentUser) {
        const isStaff = currentUser?.role === 'admin';
        const supportCase = isStaff
            ? await caseRepository.findById(caseId)
            : await caseRepository.findForParticipant(caseId, currentUser?.id);
        if (!supportCase) return fail('Case not found.', 'CASE_NOT_FOUND');
        if (!isStaff && !isCaseOpenForEvidence(supportCase.internalStatus)) {
            return fail('Reopen this case before removing private evidence.', 'CASE_EVIDENCE_LOCKED');
        }
        if (isStaff && !mayManagePrivateEvidence(supportCase, currentUser)) {
            return fail('You do not have permission to manage private evidence.', 'STAFF_PERMISSION_REQUIRED');
        }
        const attachment = await caseRepository.findAttachmentRecordById(attachmentId);
        if (!attachment || String(attachment.caseId) !== String(caseId) ||
            !['active', 'quarantined'].includes(attachment.storageStatus)) {
            return fail('Evidence not found.', 'ATTACHMENT_NOT_FOUND');
        }
        if (!isStaff && String(attachment.uploadedBy) !== String(currentUser?.id)) {
            return fail('You can remove only evidence that you uploaded.', 'ATTACHMENT_NOT_OWNED');
        }

        const markedPending = isStaff
            ? await caseRepository.markAttachmentPendingDeletion(attachment.id)
            : await caseRepository.markAttachmentPendingDeletionIfUnconfirmed(attachment.id, currentUser.id);
        if (!markedPending) {
            return isStaff
                ? fail('Evidence not found.', 'ATTACHMENT_NOT_FOUND')
                : fail('Support has already confirmed this evidence, so it can no longer be removed.', 'ATTACHMENT_RECEIPT_CONFIRMED');
        }
        try {
            await caseEvidenceStorage.remove(attachment.storageKey);
        } catch (error) {
            await caseRepository.restoreAttachmentStorageStatus(attachment.id, attachment.storageStatus);
            throw error;
        }

        await unitOfWork.run(async ({ caseRepository: transactionalCaseRepository }) => {
            await transactionalCaseRepository.markAttachmentDeleted(attachment.id);
            await transactionalCaseRepository.addEvent({
                caseId: supportCase.id,
                actorId: currentUser.id,
                eventType: isStaff ? 'private_attachment_deleted' : 'private_attachment_removed_by_uploader',
                targetType: 'case_attachment',
                targetId: attachment.id,
                beforeData: {
                    originalFilename: attachment.originalFilename,
                    storageStatus: attachment.storageStatus
                },
                afterData: { storageStatus: 'deleted' },
                reason: isStaff ? 'Staff deleted private evidence.' : 'The uploader removed unconfirmed private evidence.'
            });
        });
        return ok({ attachment });
    },

    async convertSupportToReport(caseId, input, currentUser) {
        const supportCase = await caseRepository.findById(caseId);
        if (!supportCase || ![CASE_TYPES.SUPPORT, CASE_TYPES.TECHNICAL_ISSUE, CASE_TYPES.FEEDBACK].includes(supportCase.caseType)) {
            return fail('Support case not found.', 'CASE_NOT_FOUND');
        }
        if (!hasStaffPermission(currentUser, STAFF_PERMISSIONS.MANAGE_REPORTS)) {
            return fail('A moderator is required to open a linked report.', 'STAFF_PERMISSION_REQUIRED');
        }
        const reason = normalizeText(input.reason);
        if (!isValidReportReason(reason)) return fail('Choose a valid report reason.', 'INVALID_REPORT_REASON');
        const [messages, subjects] = await Promise.all([
            caseRepository.listMessages(caseId),
            caseRepository.listSubjects(caseId)
        ]);
        const priority = suggestReportPriority({ reason, immediateDanger: Boolean(input.immediateDanger) });

        const reportCase = await unitOfWork.run(async ({
            caseRepository: transactionalCaseRepository,
            notificationRepository: transactionalNotificationRepository,
            userRepository: transactionalUserRepository
        }) => {
            const createdCase = await transactionalCaseRepository.createCase({
                caseType: CASE_TYPES.REPORT,
                internalStatus: CASE_STATUSES.NEW,
                subject: `Safety follow-up: ${supportCase.subject}`.slice(0, CASE_MESSAGE_LIMITS.SUBJECT_MAX_LENGTH),
                suggestedPriority: priority,
                createdBy: supportCase.createdById,
                dueAt: dueAtForPriority(priority)
            });
            await transactionalCaseRepository.addReportDetails({
                caseId: createdCase.id,
                reason,
                incidentAnswers: { sourceCaseId: supportCase.id },
                immediateDanger: Boolean(input.immediateDanger)
            });
            if (supportCase.createdById) {
                await transactionalCaseRepository.addParticipant({
                    caseId: createdCase.id,
                    userId: supportCase.createdById,
                    participantRole: 'reporter'
                });
            }
            if (subjects.length) {
                for (const subject of subjects) {
                    await transactionalCaseRepository.addSubject({
                        caseId: createdCase.id,
                        subjectType: subject.subjectType,
                        subjectId: subject.subjectId,
                        label: subject.label
                    });
                }
            } else {
                await transactionalCaseRepository.addSubject({
                    caseId: createdCase.id,
                    subjectType: CASE_SUBJECT_TYPES.OTHER,
                    subjectId: supportCase.id,
                    label: `Disclosure in ${supportCase.reference}`
                });
            }
            await transactionalCaseRepository.addEvidence({
                caseId: createdCase.id,
                subjectType: CASE_SUBJECT_TYPES.OTHER,
                subjectId: supportCase.id,
                evidenceType: 'support_disclosure_snapshot',
                snapshot: {
                    sourceCaseReference: supportCase.reference,
                    messages: messages.map((message) => ({
                        id: message.id,
                        senderId: message.senderId,
                        authorType: message.authorType,
                        body: message.body,
                        createdAt: message.createdAt
                    })),
                    capturedAt: new Date().toISOString()
                },
                capturedBy: currentUser.id
            });
            await transactionalCaseRepository.createCaseLink({
                sourceCaseId: supportCase.id,
                targetCaseId: createdCase.id,
                linkType: 'converted_from_support',
                createdBy: currentUser.id
            });
            await transactionalCaseRepository.addEvent({
                caseId: supportCase.id,
                actorId: currentUser.id,
                eventType: 'linked_report_created',
                targetType: 'case',
                targetId: createdCase.id,
                afterData: { reference: createdCase.reference },
                reason: normalizeText(input.internalReason) || 'Safety disclosure required moderation review.'
            });
            await transactionalCaseRepository.addEvent({
                caseId: createdCase.id,
                actorId: currentUser.id,
                eventType: 'report_created_from_support',
                targetType: 'case',
                targetId: supportCase.id
            });
            const adminIds = await transactionalUserRepository.listActiveAdminIds();
            await transactionalNotificationRepository.createForUsers({
                userIds: adminIds,
                type: NOTIFICATION_TYPES.REPORT_CREATED,
                actorId: currentUser.id,
                targetType: NOTIFICATION_TARGET_TYPES.CASE,
                targetId: createdCase.id,
                message: `Linked report ${createdCase.reference} requires review.`
            });
            return createdCase;
        });
        return ok({ case: reportCase });
    },

    async listAdminCases(queue, filters, currentUser) {
        const permission = queue === 'reports'
            ? STAFF_PERMISSIONS.VIEW_REPORTS
            : queue === 'appeals'
                ? STAFF_PERMISSIONS.REVIEW_APPEALS
                : STAFF_PERMISSIONS.VIEW_SUPPORT;
        if (!hasStaffPermission(currentUser, permission)) {
            return fail('You do not have permission to view this queue.', 'STAFF_PERMISSION_REQUIRED');
        }

        const caseTypes = queue === 'reports'
            ? [CASE_TYPES.REPORT]
            : queue === 'appeals'
                ? [CASE_TYPES.APPEAL]
                : [CASE_TYPES.SUPPORT, CASE_TYPES.TECHNICAL_ISSUE, CASE_TYPES.FEEDBACK];
        if (filters.status && !isValidCaseStatus(filters.status)) {
            return fail('Invalid case status filter.', 'INVALID_CASE_STATUS');
        }
        if (filters.priority && !isValidCasePriority(filters.priority)) {
            return fail('Invalid priority filter.', 'INVALID_CASE_PRIORITY');
        }
        if (filters.reason && !isValidReportReason(filters.reason)) {
            return fail('Invalid report reason filter.', 'INVALID_REPORT_REASON');
        }
        if (filters.subjectType && !['listing', 'account', 'messages'].includes(filters.subjectType)) {
            return fail('Invalid report type filter.', 'INVALID_REPORT_TYPE');
        }
        if (filters.context && !['transactions', 'safety'].includes(filters.context)) {
            return fail('Invalid report context filter.', 'INVALID_REPORT_CONTEXT');
        }
        if (filters.attention && !['needs_review', 'waiting', 'resolved_week'].includes(filters.attention)) {
            return fail('Invalid attention filter.', 'INVALID_ATTENTION_FILTER');
        }
        if ((filters.dateFrom && !/^\d{4}-\d{2}-\d{2}$/.test(filters.dateFrom))
            || (filters.dateTo && !/^\d{4}-\d{2}-\d{2}$/.test(filters.dateTo))) {
            return fail('Invalid date filter.', 'INVALID_DATE_FILTER');
        }

        const [cases, allCases, staff, counts] = await Promise.all([
            caseRepository.listForAdmin({ ...filters, caseTypes }),
            caseRepository.listForAdmin({ caseTypes }),
            caseRepository.listActiveAdminUsers(),
            caseRepository.countOpenByType()
        ]);
        const now = Date.now();
        const terminal = new Set([CASE_STATUSES.RESOLVED, CASE_STATUSES.CLOSED, CASE_STATUSES.WITHDRAWN]);
        const activeCases = allCases.filter((item) => !terminal.has(item.internalStatus));
        const metrics = {
            needsReview: activeCases.filter((item) => [CASE_STATUSES.NEW, CASE_STATUSES.TRIAGED].includes(item.internalStatus)).length,
            urgent: activeCases.filter((item) => item.priority === CASE_PRIORITIES.URGENT).length,
            unassigned: activeCases.filter((item) => !item.assignedToId).length,
            waitingOnStudent: activeCases.filter((item) => [CASE_STATUSES.WAITING_ON_REQUESTER, CASE_STATUSES.WAITING_ON_REPORTED_STUDENT].includes(item.internalStatus)).length,
            overdue: activeCases.filter((item) => item.dueAt && new Date(item.dueAt).getTime() < now).length,
            resolvedThisWeek: allCases.filter((item) => item.resolvedAt && now - new Date(item.resolvedAt).getTime() <= 7 * 24 * 60 * 60 * 1000).length
        };
        return ok({
            cases: await Promise.all(cases.map((item) => hydrateAdminCase(caseRepository, item))),
            filters,
            staff,
            counts,
            metrics
        });
    },

    async listModerationHistory(filters, currentUser) {
        if (!hasStaffPermission(currentUser, STAFF_PERMISSIONS.VIEW_REPORTS)) {
            return fail('You do not have permission to view moderation history.', 'STAFF_PERMISSION_REQUIRED');
        }
        const actionType = normalizeText(filters.actionType);
        const status = normalizeText(filters.status);
        if (actionType && !Object.values(MODERATION_ACTION_TYPES).includes(actionType)) {
            return fail('Invalid action filter.', 'INVALID_MODERATION_ACTION');
        }
        if (status && !['active', 'reversed', 'expired'].includes(status)) {
            return fail('Invalid action status.', 'INVALID_ACTION_STATUS');
        }
        const actions = await caseRepository.listModerationHistory({
            actionType,
            status,
            search: normalizeText(filters.search)
        });
        return ok({ actions, filters: { actionType, status, search: normalizeText(filters.search) } });
    },

    async getAdminCase(caseId, currentUser) {
        const supportCase = await caseRepository.findById(caseId);
        if (!supportCase) return fail('Case not found.', 'CASE_NOT_FOUND');
        const permission = supportCase.caseType === CASE_TYPES.REPORT
            ? STAFF_PERMISSIONS.VIEW_REPORTS
            : supportCase.caseType === CASE_TYPES.APPEAL
                ? STAFF_PERMISSIONS.REVIEW_APPEALS
                : STAFF_PERMISSIONS.VIEW_SUPPORT;
        if (!hasStaffPermission(currentUser, permission)) {
            return fail('You do not have permission to view this case.', 'STAFF_PERMISSION_REQUIRED');
        }
        return ok({ case: await hydrateAdminCase(caseRepository, supportCase) });
    },

    async updateCase(caseId, input, currentUser) {
        const supportCase = await caseRepository.findById(caseId);
        if (!supportCase) return fail('Case not found.', 'CASE_NOT_FOUND');
        const managePermission = supportCase.caseType === CASE_TYPES.REPORT
            ? STAFF_PERMISSIONS.MANAGE_REPORTS
            : supportCase.caseType === CASE_TYPES.APPEAL
                ? STAFF_PERMISSIONS.REVIEW_APPEALS
                : STAFF_PERMISSIONS.MANAGE_SUPPORT;
        if (!hasStaffPermission(currentUser, managePermission)) {
            return fail('You do not have permission to update this case.', 'STAFF_PERMISSION_REQUIRED');
        }

        const nextStatus = normalizeText(input.status) || supportCase.internalStatus;
        const priority = normalizeText(input.priority) || supportCase.finalPriority || supportCase.suggestedPriority;
        const assignment = input.assignedTo === '' || input.assignedTo === null
            ? null
            : Number.parseInt(input.assignedTo, 10);
        const reason = normalizeText(input.reason);
        const note = normalizeText(input.internalNote);

        if (!isValidCaseStatus(nextStatus)) return fail('Invalid case status.', 'INVALID_CASE_STATUS');
        if (!isValidCasePriority(priority)) return fail('Invalid case priority.', 'INVALID_CASE_PRIORITY');
        if (assignment !== null) {
            if (!Number.isInteger(assignment) || assignment <= 0) {
                return fail('Choose a valid staff assignee.', 'INVALID_CASE_ASSIGNEE');
            }
            const staff = await caseRepository.listActiveAdminUsers();
            const assignee = staff.find((member) => Number(member.id) === assignment);
            if (!assignee || !hasStaffPermission({ role: 'admin', staffRole: assignee.staffRole }, managePermission)) {
                return fail('That staff member is not eligible for this case queue.', 'INVALID_CASE_ASSIGNEE');
            }
        }
        if (priority !== (supportCase.finalPriority || supportCase.suggestedPriority) && !requiredText(reason)) {
            return fail('A reason is required when changing priority.', 'PRIORITY_REASON_REQUIRED');
        }
        if (note.length > CASE_MESSAGE_LIMITS.INTERNAL_NOTE_MAX_LENGTH) {
            return fail(`Internal note must be ${CASE_MESSAGE_LIMITS.INTERNAL_NOTE_MAX_LENGTH} characters or fewer.`, 'INVALID_INTERNAL_NOTE');
        }

        if (nextStatus !== supportCase.internalStatus && !canTransitionCaseStatus(
            supportCase.internalStatus,
            nextStatus,
            { caseType: supportCase.caseType }
        )) {
            return fail(`Cannot move this case from ${supportCase.internalStatus} to ${nextStatus}.`, 'INVALID_CASE_TRANSITION');
        }
        if (nextStatus === CASE_STATUSES.RESOLVED && supportCase.internalStatus !== CASE_STATUSES.RESOLVED) {
            const unconfirmedEvidenceCount = await caseRepository.countUnconfirmedAttachments(caseId);
            if (unconfirmedEvidenceCount > 0) {
                return fail('Confirm all private evidence before resolving this case.', 'EVIDENCE_CONFIRMATION_REQUIRED');
            }
        }

        const updatedCase = await unitOfWork.run(async ({
            caseRepository: transactionalCaseRepository,
            notificationRepository: transactionalNotificationRepository
        }) => {
            let savedCase = supportCase;
            if (nextStatus !== supportCase.internalStatus) {
                savedCase = await transactionalCaseRepository.updateStatus(caseId, nextStatus);
                await transactionalCaseRepository.addEvent({
                    caseId,
                    actorId: currentUser.id,
                    eventType: 'status_changed',
                    beforeData: { status: supportCase.internalStatus },
                    afterData: { status: nextStatus },
                    reason
                });
            }
            if (priority !== (supportCase.finalPriority || supportCase.suggestedPriority)) {
                savedCase = await transactionalCaseRepository.updatePriority(caseId, priority);
                await transactionalCaseRepository.addEvent({
                    caseId,
                    actorId: currentUser.id,
                    eventType: 'priority_changed',
                    beforeData: { priority: supportCase.finalPriority || supportCase.suggestedPriority },
                    afterData: { priority },
                    reason
                });
            }
            if ((assignment || null) !== (supportCase.assignedToId || null)) {
                savedCase = await transactionalCaseRepository.assignCase(caseId, assignment);
                if (assignment) {
                    await transactionalCaseRepository.addParticipant({
                        caseId,
                        userId: assignment,
                        participantRole: supportCase.caseType === CASE_TYPES.REPORT ? 'moderator' : 'support_agent',
                        canViewPublicMessages: false
                    });
                }
                await transactionalCaseRepository.addEvent({
                    caseId,
                    actorId: currentUser.id,
                    eventType: 'assignment_changed',
                    beforeData: { assignedTo: supportCase.assignedToId },
                    afterData: { assignedTo: assignment },
                    reason
                });
            }
            if (note) {
                const noteId = await transactionalCaseRepository.addInternalNote({
                    caseId,
                    authorId: currentUser.id,
                    body: note
                });
                await transactionalCaseRepository.addEvent({
                    caseId,
                    actorId: currentUser.id,
                    eventType: 'internal_note_added',
                    targetType: 'case_internal_note',
                    targetId: noteId
                });
            }

            if (nextStatus !== supportCase.internalStatus) {
                const participants = await transactionalCaseRepository.listParticipants(caseId);
                await transactionalNotificationRepository.createForUsers({
                    userIds: publicParticipantIds(participants),
                    type: NOTIFICATION_TYPES.CASE_UPDATED,
                    actorId: currentUser.id,
                    targetType: NOTIFICATION_TARGET_TYPES.CASE,
                    targetId: caseId,
                    message: `Case ${supportCase.reference} is now ${savedCase.publicStatus}.`
                });
            }
            return savedCase;
        });

        return ok({ case: updatedCase });
    },

    async withdrawReport(caseId, currentUser) {
        const reportCase = await caseRepository.findForParticipant(caseId, currentUser?.id);
        if (!reportCase || reportCase.caseType !== CASE_TYPES.REPORT) {
            return fail('Report not found.', 'REPORT_NOT_FOUND');
        }
        const hasEnforcementAction = await caseRepository.hasEnforcementAction(caseId);
        if (!canWithdrawReport({
            caseType: reportCase.caseType,
            status: reportCase.internalStatus,
            isSafetyRelated: reportCase.reportDetails?.immediateDanger,
            hasEnforcementAction
        })) {
            return fail('This report can no longer be withdrawn.', 'REPORT_WITHDRAWAL_FORBIDDEN');
        }

        await unitOfWork.run(async ({ caseRepository: transactionalCaseRepository }) => {
            await transactionalCaseRepository.markReportWithdrawn(caseId, currentUser.id);
            await transactionalCaseRepository.addEvent({
                caseId,
                actorId: currentUser.id,
                eventType: 'report_withdrawn',
                beforeData: { status: reportCase.internalStatus },
                afterData: { status: CASE_STATUSES.WITHDRAWN },
                reason: 'Reporter withdrew the report before enforcement.'
            });
        });
        return ok();
    },

    async setUserBlock(blockedUserId, isBlocked, currentUser) {
        const targetId = Number.parseInt(blockedUserId, 10);
        if (!currentUser?.id || !Number.isInteger(targetId) || String(targetId) === String(currentUser.id)) {
            return fail('Invalid account block request.', 'INVALID_USER_BLOCK');
        }

        if (isBlocked) {
            await caseRepository.createUserBlock(currentUser.id, targetId);
        } else {
            await caseRepository.removeUserBlock(currentUser.id, targetId);
        }
        return ok({ blockedUserId: targetId, isBlocked: Boolean(isBlocked) });
    },

    async applyModerationAction(caseId, input, currentUser) {
        const reportCase = await caseRepository.findById(caseId);
        if (!reportCase || reportCase.caseType !== CASE_TYPES.REPORT) {
            return fail('Report case not found.', 'REPORT_NOT_FOUND');
        }
        if ([CASE_STATUSES.WITHDRAWN, CASE_STATUSES.CLOSED].includes(reportCase.internalStatus)) {
            return fail('A closed or withdrawn report cannot receive a new moderation action.', 'REPORT_ACTION_FORBIDDEN');
        }
        if (!hasStaffPermission(currentUser, STAFF_PERMISSIONS.ENFORCE_REVERSIBLE)) {
            return fail('You do not have permission to enforce this action.', 'STAFF_PERMISSION_REQUIRED');
        }

        const actionType = normalizeText(input.actionType);
        const targetType = normalizeText(input.targetType);
        const targetId = Number.parseInt(input.targetId, 10);
        const policyReason = normalizeText(input.policyReason);
        const internalExplanation = normalizeText(input.internalExplanation);
        const studentExplanation = normalizeText(input.studentExplanation);
        if (!isReversibleModerationAction(actionType) && !isPermanentModerationAction(actionType)) {
            return fail('Invalid moderation action.', 'INVALID_MODERATION_ACTION');
        }
        if (![CASE_SUBJECT_TYPES.LISTING, CASE_SUBJECT_TYPES.ACCOUNT].includes(targetType) || !Number.isInteger(targetId)) {
            return fail('Invalid moderation target.', 'INVALID_MODERATION_TARGET');
        }
        if (!policyReason || !internalExplanation || !studentExplanation) {
            return fail('Policy reason and internal/student explanations are required.', 'MODERATION_REASON_REQUIRED');
        }
        const listingActions = [
            MODERATION_ACTION_TYPES.LISTING_HIDE,
            MODERATION_ACTION_TYPES.LISTING_REMOVE,
            MODERATION_ACTION_TYPES.LISTING_RESTORE
        ];
        const accountActions = [
            MODERATION_ACTION_TYPES.EDUCATION,
            MODERATION_ACTION_TYPES.WARNING,
            MODERATION_ACTION_TYPES.TEMPORARY_ACCOUNT_RESTRICTION,
            MODERATION_ACTION_TYPES.TEMPORARY_MESSAGING_RESTRICTION,
            MODERATION_ACTION_TYPES.PERMANENT_SUSPENSION
        ];
        if ((listingActions.includes(actionType) && targetType !== CASE_SUBJECT_TYPES.LISTING) ||
            (accountActions.includes(actionType) && targetType !== CASE_SUBJECT_TYPES.ACCOUNT)) {
            return fail('That action is not valid for the selected target.', 'INVALID_MODERATION_TARGET');
        }

        const subjects = await caseRepository.listSubjects(caseId);
        const verifiedTarget = subjects.some((subject) =>
            subject.subjectType === targetType && String(subject.subjectId) === String(targetId));
        if (!verifiedTarget) return fail('The moderation target is not linked to this report.', 'UNVERIFIED_MODERATION_TARGET');

        let approvedBy = null;
        if (requiresSecondApproval(actionType)) {
            if (!hasStaffPermission(currentUser, STAFF_PERMISSIONS.ENFORCE_PERMANENT)) {
                return fail('Permanent actions require senior moderator permission.', 'PERMANENT_ACTION_FORBIDDEN');
            }
            approvedBy = Number.parseInt(input.approvedBy, 10);
            if (!Number.isInteger(approvedBy) || String(approvedBy) === String(currentUser.id)) {
                return fail('Permanent actions require a different eligible approver.', 'SECOND_APPROVAL_REQUIRED');
            }
            const approver = await userRepository.findById(approvedBy);
            if (!hasStaffPermission(approver, STAFF_PERMISSIONS.ENFORCE_PERMANENT)) {
                return fail('The selected approver cannot approve permanent actions.', 'INVALID_SECOND_APPROVER');
            }
        }

        const endsAt = input.endsAt ? new Date(input.endsAt) : null;
        if (endsAt && Number.isNaN(endsAt.getTime())) return fail('Invalid restriction end time.', 'INVALID_ACTION_DURATION');
        if ([
            MODERATION_ACTION_TYPES.TEMPORARY_ACCOUNT_RESTRICTION,
            MODERATION_ACTION_TYPES.TEMPORARY_MESSAGING_RESTRICTION
        ].includes(actionType) && (!endsAt || endsAt <= new Date())) {
            return fail('Temporary restrictions require a future end time.', 'ACTION_DURATION_REQUIRED');
        }

        const action = await unitOfWork.run(async ({
            caseRepository: transactionalCaseRepository,
            listingRepository: transactionalListingRepository,
            notificationRepository: transactionalNotificationRepository,
            userRepository: transactionalUserRepository
        }) => {
            if (actionType === MODERATION_ACTION_TYPES.LISTING_HIDE) {
                await transactionalListingRepository.updateStatus(targetId, LISTING_STATUSES.PRIVATE);
            } else if (actionType === MODERATION_ACTION_TYPES.LISTING_REMOVE) {
                await transactionalListingRepository.updateStatus(targetId, LISTING_STATUSES.REJECTED);
            } else if (actionType === MODERATION_ACTION_TYPES.LISTING_RESTORE) {
                await transactionalListingRepository.updateStatus(targetId, LISTING_STATUSES.ACTIVE);
            }

            const createdAction = await transactionalCaseRepository.createModerationAction({
                caseId,
                actionType,
                targetType,
                targetId,
                policyReason,
                internalExplanation,
                studentExplanation,
                actorId: currentUser.id,
                approvedBy,
                endsAt
            });
            await transactionalCaseRepository.updateStatus(caseId, CASE_STATUSES.ACTION_TAKEN);
            await transactionalCaseRepository.addEvent({
                caseId,
                actorId: currentUser.id,
                eventType: 'moderation_action_applied',
                targetType,
                targetId,
                afterData: {
                    actionId: createdAction.id,
                    actionType,
                    endsAt,
                    approvedBy
                },
                reason: policyReason
            });

            const targetUserId = await findActionTargetUserId({
                action: createdAction,
                listingRepository: transactionalListingRepository
            });
            if (targetUserId) {
                await transactionalNotificationRepository.createForUsers({
                    userIds: [targetUserId],
                    type: NOTIFICATION_TYPES.MODERATION_ACTION,
                    actorId: currentUser.id,
                    targetType: NOTIFICATION_TARGET_TYPES.MODERATION_ACTION,
                    targetId: createdAction.id,
                    message: `A marketplace moderation action was issued: ${studentExplanation}`.slice(0, 255)
                });
            }
            return createdAction;
        });

        return ok({ action });
    },

    async getActionNotice(actionId, currentUser) {
        const action = await caseRepository.findModerationActionById(actionId);
        if (!action) return fail('Moderation action not found.', 'MODERATION_ACTION_NOT_FOUND');
        const targetUserId = await findActionTargetUserId({ action, listingRepository });
        if (!targetUserId || String(targetUserId) !== String(currentUser?.id)) {
            return fail('Moderation action not found.', 'MODERATION_ACTION_NOT_FOUND');
        }
        return ok({
            action: {
                id: action.id,
                actionType: action.actionType,
                studentExplanation: action.studentExplanation,
                startsAt: action.startsAt,
                endsAt: action.endsAt,
                actionStatus: action.actionStatus,
                isAppealable: isAppealableModerationAction(action.actionType) &&
                    canAppealModerationAction({
                        actionType: action.actionType,
                        actionNotifiedAt: action.createdAt
                    })
            }
        });
    },

    async submitAppeal(actionId, input, currentUser) {
        if (!currentUser?.id) return fail('Authentication is required.', 'AUTHENTICATION_REQUIRED');
        const submission = await resolveSubmission({ input, currentUser, caseRepository });
        if (submission.error) return fail(submission.error, 'INVALID_SUBMISSION_KEY');
        if (submission.existingCase) return ok({ case: submission.existingCase, duplicate: true });
        const statement = normalizeText(input.statement);
        if (!requiredText(statement) || statement.length > CASE_MESSAGE_LIMITS.BODY_MAX_LENGTH) {
            return fail(`Appeal statement must be between 1 and ${CASE_MESSAGE_LIMITS.BODY_MAX_LENGTH} characters.`, 'INVALID_APPEAL');
        }

        const action = await caseRepository.findModerationActionById(actionId);
        if (!action) return fail('Moderation action not found.', 'MODERATION_ACTION_NOT_FOUND');
        const targetUserId = await findActionTargetUserId({ action, listingRepository });
        if (!targetUserId || String(targetUserId) !== String(currentUser?.id)) {
            return fail('Moderation action not found.', 'MODERATION_ACTION_NOT_FOUND');
        }
        if (!canAppealModerationAction({
            actionType: action.actionType,
            actionNotifiedAt: action.createdAt
        })) {
            return fail('This action is not eligible for appeal or its appeal window has closed.', 'APPEAL_NOT_ELIGIBLE');
        }
        const existingAppeal = await caseRepository.findAppealByActionId(action.id);
        if (existingAppeal) {
            return fail(`An appeal already exists for this action (${existingAppeal.reference}).`, 'APPEAL_ALREADY_EXISTS');
        }

        const appealCase = await unitOfWork.run(async ({
            caseRepository: transactionalCaseRepository,
            notificationRepository: transactionalNotificationRepository,
            userRepository: transactionalUserRepository
        }) => {
            const createdCase = await transactionalCaseRepository.createCase({
                caseType: CASE_TYPES.APPEAL,
                internalStatus: CASE_STATUSES.NEW,
                subject: `Appeal of ${action.actionType.replaceAll('_', ' ')}`.slice(0, CASE_MESSAGE_LIMITS.SUBJECT_MAX_LENGTH),
                suggestedPriority: CASE_PRIORITIES.NORMAL,
                createdBy: currentUser.id,
                submissionKey: submission.submissionKey,
                dueAt: dueAtForPriority(CASE_PRIORITIES.NORMAL)
            });
            if (createdCase.wasDuplicate) return createdCase;
            await transactionalCaseRepository.addParticipant({
                caseId: createdCase.id,
                userId: currentUser.id,
                participantRole: 'requester'
            });
            await transactionalCaseRepository.addSubject({
                caseId: createdCase.id,
                subjectType: CASE_SUBJECT_TYPES.MODERATION_ACTION,
                subjectId: action.id,
                label: `Moderation action #${action.id}`
            });
            await transactionalCaseRepository.addMessage({
                caseId: createdCase.id,
                senderId: currentUser.id,
                authorType: 'requester',
                messageKind: 'initial',
                body: statement
            });
            await transactionalCaseRepository.createAppealDetails({
                caseId: createdCase.id,
                moderationActionId: action.id,
                statement
            });
            await transactionalCaseRepository.createCaseLink({
                sourceCaseId: createdCase.id,
                targetCaseId: action.caseId,
                linkType: 'parent_appeal',
                createdBy: currentUser.id
            });
            await transactionalCaseRepository.addEvent({
                caseId: createdCase.id,
                actorId: currentUser.id,
                eventType: 'appeal_created',
                targetType: CASE_SUBJECT_TYPES.MODERATION_ACTION,
                targetId: action.id
            });
            const adminIds = await transactionalUserRepository.listActiveAdminIds();
            await transactionalNotificationRepository.createForUsers({
                userIds: adminIds,
                type: NOTIFICATION_TYPES.APPEAL_CREATED,
                actorId: currentUser.id,
                targetType: NOTIFICATION_TARGET_TYPES.CASE,
                targetId: createdCase.id,
                message: `New appeal ${createdCase.reference}.`
            });
            return createdCase;
        });

        return ok({ case: appealCase, duplicate: Boolean(appealCase.wasDuplicate) });
    },

    async decideAppeal(caseId, input, currentUser) {
        const appealCase = await caseRepository.findById(caseId);
        if (!appealCase || appealCase.caseType !== CASE_TYPES.APPEAL || !appealCase.appealDetails) {
            return fail('Appeal case not found.', 'APPEAL_NOT_FOUND');
        }
        if (!hasStaffPermission(currentUser, STAFF_PERMISSIONS.REVIEW_APPEALS)) {
            return fail('You do not have permission to decide appeals.', 'STAFF_PERMISSION_REQUIRED');
        }
        const action = await caseRepository.findModerationActionById(appealCase.appealDetails.moderationActionId);
        if (!action) return fail('Original moderation action not found.', 'MODERATION_ACTION_NOT_FOUND');
        if (!canReviewAppeal({
            originalModeratorId: action.actorId,
            reviewerId: currentUser.id
        })) {
            return fail('The original moderator cannot decide this appeal.', 'APPEAL_REVIEWER_CONFLICT');
        }

        const outcome = normalizeText(input.outcome);
        if (!['upheld', 'modified', 'reversed'].includes(outcome)) {
            return fail('Invalid appeal outcome.', 'INVALID_APPEAL_OUTCOME');
        }
        const reason = normalizeText(input.reason);
        if (!reason) return fail('An appeal decision reason is required.', 'APPEAL_REASON_REQUIRED');
        const unconfirmedEvidenceCount = await caseRepository.countUnconfirmedAttachments(caseId);
        if (unconfirmedEvidenceCount > 0) {
            return fail('Confirm all private evidence before resolving this appeal.', 'EVIDENCE_CONFIRMATION_REQUIRED');
        }

        await unitOfWork.run(async ({
            caseRepository: transactionalCaseRepository,
            listingRepository: transactionalListingRepository,
            notificationRepository: transactionalNotificationRepository,
            userRepository: transactionalUserRepository
        }) => {
            if (outcome === 'reversed') {
                if ([
                    MODERATION_ACTION_TYPES.LISTING_HIDE,
                    MODERATION_ACTION_TYPES.LISTING_REMOVE
                ].includes(action.actionType)) {
                    await transactionalListingRepository.updateStatus(action.targetId, LISTING_STATUSES.ACTIVE);
                }
                await transactionalCaseRepository.markModerationActionReversed(action.id);
                const reversal = await transactionalCaseRepository.createModerationAction({
                    caseId: action.caseId,
                    actionType: MODERATION_ACTION_TYPES.REVERSAL,
                    targetType: action.targetType,
                    targetId: action.targetId,
                    policyReason: 'appeal_reversed',
                    internalExplanation: reason,
                    studentExplanation: 'The appealed moderation action was reversed after independent review.',
                    actorId: currentUser.id,
                    reversalOfId: action.id
                });
                await transactionalCaseRepository.addEvent({
                    caseId: action.caseId,
                    actorId: currentUser.id,
                    eventType: 'moderation_action_reversed',
                    targetType: CASE_SUBJECT_TYPES.MODERATION_ACTION,
                    targetId: action.id,
                    afterData: { reversalActionId: reversal.id, appealCaseId: caseId },
                    reason
                });
            }
            await transactionalCaseRepository.decideAppeal({
                caseId,
                reviewerId: currentUser.id,
                outcome
            });
            await transactionalCaseRepository.updateStatus(caseId, CASE_STATUSES.RESOLVED);
            await transactionalCaseRepository.addEvent({
                caseId,
                actorId: currentUser.id,
                eventType: 'appeal_decided',
                targetType: CASE_SUBJECT_TYPES.MODERATION_ACTION,
                targetId: action.id,
                afterData: { outcome },
                reason
            });
            const participants = await transactionalCaseRepository.listParticipants(caseId);
            await transactionalNotificationRepository.createForUsers({
                userIds: publicParticipantIds(participants),
                type: NOTIFICATION_TYPES.CASE_UPDATED,
                actorId: currentUser.id,
                targetType: NOTIFICATION_TARGET_TYPES.CASE,
                targetId: caseId,
                message: `Appeal ${appealCase.reference} was ${outcome}.`
            });
        });

        return ok();
    },

    async isMessagingRestricted(userId) {
        const restrictions = await Promise.all([
            MODERATION_ACTION_TYPES.TEMPORARY_MESSAGING_RESTRICTION,
            MODERATION_ACTION_TYPES.TEMPORARY_ACCOUNT_RESTRICTION,
            MODERATION_ACTION_TYPES.PERMANENT_SUSPENSION
        ].map((actionType) => caseRepository.hasActiveRestriction(
            CASE_SUBJECT_TYPES.ACCOUNT,
            userId,
            actionType
        )));
        const restricted = restrictions.some(Boolean);
        return ok({ restricted });
    }
});
