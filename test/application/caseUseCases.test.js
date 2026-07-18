import assert from 'node:assert/strict';
import test from 'node:test';
import { createCaseUseCases } from '../../src/application/cases/caseUseCases.js';
import { CASE_PRIORITIES, CASE_STATUSES, CASE_TYPES, REPORT_REASONS, SUPPORT_TOPICS } from '../../src/domain/cases/caseRules.js';
import { STAFF_ROLES } from '../../src/domain/users/userRules.js';

const createHarness = ({
    listing = null,
    storedCase = null,
    storedAttachment = null,
    participantCase = null,
    evidencePath = '/private/case-evidence/evidence.jpg',
    activeStaff = [],
    existingSubmission = null,
    duplicateOnCreate = false,
    account = null,
    thread = null,
    messages = [],
    caseEvents = [],
    receiptRecorded = true,
    pendingUnconfirmed = true,
    unconfirmedAttachmentCount = 0,
    hasEnforcementAction = false,
    adminCases = []
} = {}) => {
    const calls = [];
    let nextId = 40;
    const caseRepository = {
        async createCase(data) {
            calls.push(['createCase', data]);
            return {
                id: nextId++,
                reference: `UC-2026-${String(nextId).padStart(6, '0')}`,
                wasDuplicate: duplicateOnCreate,
                ...data
            };
        },
        async addSupportDetails(data) { calls.push(['addSupportDetails', data]); },
        async addReportDetails(data) { calls.push(['addReportDetails', data]); },
        async addParticipant(data) { calls.push(['addParticipant', data]); },
        async addSubject(data) { calls.push(['addSubject', data]); },
        async addMessage(data) { calls.push(['addMessage', data]); return { id: 1, ...data }; },
        async addEvidence(data) { calls.push(['addEvidence', data]); },
        async addEvent(data) { calls.push(['addEvent', data]); },
        async findById() { return storedCase; },
        async findForParticipant() { return participantCase; },
        async findAttachmentById() { return storedAttachment; },
        async findAttachmentRecordById() { return storedAttachment; },
        async markAttachmentPendingDeletion(id) { calls.push(['markAttachmentPendingDeletion', { id }]); return true; },
        async markAttachmentPendingDeletionIfUnconfirmed(id, uploadedBy) {
            calls.push(['markAttachmentPendingDeletionIfUnconfirmed', { id, uploadedBy }]);
            return pendingUnconfirmed;
        },
        async recordAttachmentReceipt(data) { calls.push(['recordAttachmentReceipt', data]); return receiptRecorded; },
        async restoreAttachmentStorageStatus(id, storageStatus) { calls.push(['restoreAttachmentStorageStatus', { id, storageStatus }]); return true; },
        async markAttachmentDeleted(id) { calls.push(['markAttachmentDeleted', { id }]); return true; },
        async countUnconfirmedAttachments(caseId) {
            calls.push(['countUnconfirmedAttachments', { caseId }]);
            return unconfirmedAttachmentCount;
        },
        async hasEnforcementAction(caseId) {
            calls.push(['hasEnforcementAction', { caseId }]);
            return hasEnforcementAction;
        },
        async markReportWithdrawn(caseId, userId) {
            calls.push(['markReportWithdrawn', { caseId, userId }]);
            return { id: caseId, internalStatus: CASE_STATUSES.WITHDRAWN };
        },
        async listActiveAdminUsers() { return activeStaff; },
        async listForAdmin() { return adminCases; },
        async countOpenByType() { return {}; },
        async findBySubmissionKeyForUser() { return existingSubmission; },
        async listMessages() { return []; },
        async listSubjects() { return []; },
        async listParticipants() { return []; },
        async listInternalNotes() { return []; },
        async listEvidence() { return []; },
        async listAttachments() { return []; },
        async listEvents() { return caseEvents; },
        async listModerationActions() { return []; },
        async listRelatedCasesForSubjects() { return []; }
    };
    const messagingRepository = {
        async createInquiry(data) { calls.push(['createInquiry', data]); return { id: 12, ...data }; },
        async findThreadForUser() { return thread; },
        async listMessagesForThread() { return messages; },
        async findReceivedMessageForUser(messageId, userId) {
            return messages.find((message) => String(message.id) === String(messageId)
                && String(message.recipientId) === String(userId)) || null;
        },
        async listThreadsForUser() { return thread ? [thread] : []; }
    };
    const notificationRepository = {
        async createForUsers(data) { calls.push(['createForUsers', data]); return []; }
    };
    const userRepository = {
        async listActiveAdminIds() { return [8, 9]; },
        async findById() { return account; }
    };
    const listingRepository = {
        async findById() { return listing; }
    };
    const repositories = {
        caseRepository,
        listingRepository,
        messagingRepository,
        notificationRepository,
        userRepository
    };
    const unitOfWork = { async run(work) { return work(repositories); } };
    const useCases = createCaseUseCases({
        ...repositories,
        marketplaceReadRepository: { async getActiveListings() { return listing ? [listing] : []; } },
        messagingRepository,
        unitOfWork,
        caseEvidenceStorage: {
            resolve: () => evidencePath,
            async remove(storageKey) { calls.push(['removeEvidenceFile', { storageKey }]); }
        }
    });
    return { useCases, calls };
};

const findCall = (calls, name) => calls.find(([callName]) => callName === name)?.[1];

test('tracked technical support creates one shared case, participant, message, event, and admin notice', async () => {
    const { useCases, calls } = createHarness();
    const result = await useCases.submitSupport({
        topic: SUPPORT_TOPICS.TECHNICAL_ISSUE,
        subject: 'Search is not loading',
        body: 'The results stop after I apply a category filter.',
        diagnostics: { page: '/listings' }
    }, { id: 3, email: 'student@campus.edu', role: 'student' });

    assert.equal(result.ok, true);
    const created = findCall(calls, 'createCase');
    assert.equal(created.caseType, CASE_TYPES.TECHNICAL_ISSUE);
    assert.equal(created.suggestedPriority, CASE_PRIORITIES.NORMAL);
    assert.ok(created.dueAt instanceof Date);
    assert.equal(findCall(calls, 'addParticipant').participantRole, 'requester');
    assert.equal(findCall(calls, 'addMessage').messageKind, 'initial');
    assert.equal(findCall(calls, 'addEvent').eventType, 'case_created');
    assert.deepEqual(findCall(calls, 'createForUsers').userIds, [8, 9]);
    assert.equal(calls.some(([name]) => name === 'createInquiry'), false);
});

test('a repeated server-issued submission key returns the original case without new writes', async () => {
    const existingCase = { id: 18, reference: 'UC-2026-000018', caseType: CASE_TYPES.SUPPORT };
    const { useCases, calls } = createHarness({ existingSubmission: existingCase });

    const result = await useCases.submitSupport({
        submissionKey: '0d0427f8-aa42-4da9-8622-e13dd2db93d4',
        topic: SUPPORT_TOPICS.GENERAL,
        subject: 'Duplicate request',
        body: 'The browser retried this request.'
    }, { id: 3, email: 'student@campus.edu', role: 'student' });

    assert.equal(result.ok, true);
    assert.equal(result.value.duplicate, true);
    assert.equal(result.value.case, existingCase);
    assert.equal(calls.length, 0);
});

test('a duplicate-key race stops before case detail or notification writes', async () => {
    const { useCases, calls } = createHarness({ duplicateOnCreate: true });

    const result = await useCases.submitSupport({
        submissionKey: '0d0427f8-aa42-4da9-8622-e13dd2db93d4',
        topic: SUPPORT_TOPICS.GENERAL,
        subject: 'Concurrent request',
        body: 'Two requests reached the server together.'
    }, { id: 3, email: 'student@campus.edu', role: 'student' });

    assert.equal(result.ok, true);
    assert.equal(result.value.duplicate, true);
    assert.deepEqual(calls.map(([name]) => name), ['createCase']);
});

test('listing reports verify ownership and preserve an immutable evidence snapshot', async () => {
    const listing = {
        id: 7,
        title: 'Suspicious textbook listing',
        description: 'Pay off-platform first.',
        ownerId: 22,
        status: 'Active',
        condition: 'Good',
        images: [{ id: 1, path: '/uploads/listings/book.webp' }]
    };
    const { useCases, calls } = createHarness({ listing });
    const result = await useCases.submitListingReport(7, {
        reason: REPORT_REASONS.PHISHING,
        body: 'The seller sent a fake campus payment link.'
    }, { id: 3, email: 'student@campus.edu', role: 'student' });

    assert.equal(result.ok, true);
    assert.equal(findCall(calls, 'createCase').suggestedPriority, CASE_PRIORITIES.HIGH);
    const evidence = findCall(calls, 'addEvidence');
    assert.equal(evidence.evidenceType, 'listing_snapshot');
    assert.equal(evidence.snapshot.title, listing.title);
    assert.equal(evidence.snapshot.ownerId, listing.ownerId);
    assert.ok(evidence.snapshot.capturedAt);
    assert.equal(calls.filter(([name]) => name === 'addSubject').length, 2);
});

test('a student cannot report their own listing', async () => {
    const { useCases, calls } = createHarness({ listing: { id: 7, ownerId: 3, title: 'Mine' } });
    const result = await useCases.submitListingReport(7, {
        reason: REPORT_REASONS.OTHER,
        body: 'Test report.'
    }, { id: 3, email: 'student@campus.edu', role: 'student' });

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'OWN_LISTING');
    assert.equal(calls.length, 0);
});

test('report context accepts a received message and carries its authorized conversation', async () => {
    const message = { id: 91, threadId: 14, recipientId: 3, senderId: 22, body: 'Send your password.', sender: { firstName: 'Morgan' } };
    const thread = { id: 14, buyerId: 3, sellerId: 22, listingId: 7, listing: { title: 'Calculator' } };
    const { useCases } = createHarness({ thread, messages: [message] });

    const result = await useCases.getReportContext({
        targetType: 'message',
        targetId: '91',
        conversationId: '14'
    }, { id: 3, role: 'student' });

    assert.equal(result.ok, true);
    assert.equal(result.value.id, 91);
    assert.equal(result.value.conversationId, 14);
});

test('report context rejects a sent message even when the student belongs to the thread', async () => {
    const sentMessage = { id: 92, threadId: 14, recipientId: 22, senderId: 3, body: 'My own message.' };
    const thread = { id: 14, buyerId: 3, sellerId: 22, listingId: 7, listing: { title: 'Calculator' } };
    const { useCases } = createHarness({ thread, messages: [sentMessage] });

    const result = await useCases.getReportContext({
        targetType: 'message',
        targetId: '92',
        conversationId: '14'
    }, { id: 3, role: 'student' });

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'INVALID_REPORT_TARGET');
});

test('self account context is allowed only for the compromised-account flow', async () => {
    const account = { id: 3, role: 'student', firstName: 'Taylor', lastName: 'Student' };
    const { useCases } = createHarness({ account });

    const ordinary = await useCases.getReportContext({ targetType: 'account', targetId: '3' }, account);
    const compromised = await useCases.getReportContext({
        targetType: 'account', targetId: '3', context: 'compromised_account'
    }, account);

    assert.equal(ordinary.ok, false);
    assert.equal(compromised.ok, true);
    assert.equal(compromised.value.context, 'compromised_account');
});

test('support agents cannot use a support queue URL to reply to a report case', async () => {
    const { useCases, calls } = createHarness({
        storedCase: { id: 77, caseType: CASE_TYPES.REPORT, internalStatus: 'new', reference: 'UC-2026-000077' }
    });

    const result = await useCases.replyToCase(77, { body: 'Cross-queue reply attempt.' }, {
        id: 8,
        role: 'admin',
        staffRole: STAFF_ROLES.SUPPORT_AGENT
    });

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'CASE_REPLY_FORBIDDEN');
    assert.equal(calls.length, 0);
});

test('staff cannot turn an anonymous public contact into a tracked conversation', async () => {
    const { useCases, calls } = createHarness({
        storedCase: {
            id: 78,
            caseType: CASE_TYPES.SUPPORT,
            createdById: null,
            internalStatus: 'new',
            reference: 'UC-2026-000078'
        }
    });

    const result = await useCases.replyToCase(78, { body: 'This should remain internal.' }, {
        id: 8,
        role: 'admin',
        staffRole: STAFF_ROLES.SUPPORT_AGENT
    });

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'ANONYMOUS_CASE_ONE_WAY');
    assert.equal(calls.length, 0);
});

test('admin queue attention metrics exclude resolved and closed cases', async () => {
    const adminCases = [
        {
            id: 70,
            caseType: CASE_TYPES.SUPPORT,
            internalStatus: CASE_STATUSES.NEW,
            priority: CASE_PRIORITIES.URGENT,
            assignedToId: null
        },
        {
            id: 71,
            caseType: CASE_TYPES.SUPPORT,
            internalStatus: CASE_STATUSES.RESOLVED,
            priority: CASE_PRIORITIES.URGENT,
            assignedToId: null,
            resolvedAt: new Date()
        },
        {
            id: 72,
            caseType: CASE_TYPES.SUPPORT,
            internalStatus: CASE_STATUSES.CLOSED,
            priority: CASE_PRIORITIES.URGENT,
            assignedToId: null
        }
    ];
    const { useCases } = createHarness({ adminCases });

    const result = await useCases.listAdminCases('support', {}, {
        id: 8,
        role: 'admin',
        staffRole: STAFF_ROLES.SUPPORT_AGENT
    });

    assert.equal(result.ok, true);
    assert.equal(result.value.metrics.needsReview, 1);
    assert.equal(result.value.metrics.urgent, 1);
    assert.equal(result.value.metrics.unassigned, 1);
});

test('private evidence access is audited for authorized participants', async () => {
    const storedAttachment = { id: 4, caseId: 77, storageKey: 'evidence.jpg' };
    const { useCases, calls } = createHarness({
        storedAttachment,
        participantCase: { id: 77, caseType: CASE_TYPES.SUPPORT, internalStatus: 'in_progress' }
    });

    const result = await useCases.getAttachment(4, { id: 3, role: 'student' });

    assert.equal(result.ok, true);
    assert.equal(result.value.absolutePath, '/private/case-evidence/evidence.jpg');
    assert.equal(findCall(calls, 'addEvent').eventType, 'private_attachment_accessed');
});

test('student case hydration exposes a filtered action-taken milestone without raw events', async () => {
    const actionTakenAt = new Date('2026-07-13T12:30:00.000Z');
    const { useCases } = createHarness({
        participantCase: { id: 77, caseType: CASE_TYPES.REPORT },
        caseEvents: [
            {
                eventType: 'internal_note_added',
                reason: 'Private staff context',
                createdAt: new Date('2026-07-13T12:00:00.000Z')
            },
            {
                eventType: 'status_changed',
                afterData: { status: 'action_taken' },
                createdAt: actionTakenAt
            }
        ]
    });

    const result = await useCases.getMyCase(77, { id: 3, role: 'student' });

    assert.equal(result.ok, true);
    assert.equal(result.value.case.publicMilestones.actionTakenAt, actionTakenAt);
    assert.equal(result.value.case.events, undefined);
});

test('denied private evidence access is audited without exposing the attachment', async () => {
    const { useCases, calls } = createHarness({
        storedAttachment: { id: 4, caseId: 77, storageKey: 'evidence.jpg' }
    });

    const result = await useCases.getAttachment(4, { id: 99, role: 'student' });

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'ATTACHMENT_NOT_FOUND');
    assert.equal(findCall(calls, 'addEvent').eventType, 'evidence_access_denied');
});

test('support staff can confirm receipt of private evidence once', async () => {
    const storedAttachment = {
        id: 4,
        caseId: 77,
        storageKey: 'evidence.jpg',
        storageStatus: 'active'
    };
    const { useCases, calls } = createHarness({
        storedAttachment,
        storedCase: { id: 77, caseType: CASE_TYPES.SUPPORT }
    });

    const result = await useCases.confirmAttachmentReceipt(77, 4, {
        id: 8,
        role: 'admin',
        staffRole: STAFF_ROLES.SUPPORT_AGENT
    });

    assert.equal(result.ok, true);
    assert.deepEqual(findCall(calls, 'recordAttachmentReceipt'), { caseId: 77, attachmentId: 4, actorId: 8 });
});

test('authorized moderators can delete private evidence through the audited storage lifecycle', async () => {
    const storedAttachment = {
        id: 4,
        caseId: 77,
        storageKey: 'evidence.jpg',
        originalFilename: 'evidence.jpg',
        storageStatus: 'active'
    };
    const { useCases, calls } = createHarness({
        storedAttachment,
        storedCase: { id: 77, caseType: CASE_TYPES.REPORT }
    });

    const result = await useCases.deleteAttachment(77, 4, {
        id: 9,
        role: 'admin',
        staffRole: STAFF_ROLES.MODERATOR
    });

    assert.equal(result.ok, true);
    assert.deepEqual(findCall(calls, 'markAttachmentPendingDeletion'), { id: 4 });
    assert.deepEqual(findCall(calls, 'removeEvidenceFile'), { storageKey: 'evidence.jpg' });
    assert.deepEqual(findCall(calls, 'markAttachmentDeleted'), { id: 4 });
    assert.equal(calls.filter(([name]) => name === 'addEvent').at(-1)[1].eventType, 'private_attachment_deleted');
});

test('students cannot confirm receipt of private evidence', async () => {
    const storedAttachment = { id: 4, caseId: 77, uploadedBy: 3, storageKey: 'evidence.jpg', storageStatus: 'active' };
    const { useCases, calls } = createHarness({
        storedAttachment,
        storedCase: { id: 77, caseType: CASE_TYPES.SUPPORT }
    });

    const confirmResult = await useCases.confirmAttachmentReceipt(77, 4, { id: 3, role: 'student' });

    assert.equal(confirmResult.ok, false);
    assert.equal(confirmResult.error.code, 'STAFF_PERMISSION_REQUIRED');
    assert.equal(calls.some(([name]) => name === 'recordAttachmentReceipt'), false);
});

test('students can remove their own evidence before Support confirms receipt', async () => {
    const storedAttachment = {
        id: 4,
        caseId: 77,
        uploadedBy: 3,
        storageKey: 'evidence.jpg',
        originalFilename: 'evidence.jpg',
        storageStatus: 'active'
    };
    const { useCases, calls } = createHarness({
        storedAttachment,
        participantCase: { id: 77, caseType: CASE_TYPES.SUPPORT, internalStatus: 'in_progress' }
    });

    const result = await useCases.deleteAttachment(77, 4, { id: 3, role: 'student' });

    assert.equal(result.ok, true);
    assert.deepEqual(findCall(calls, 'markAttachmentPendingDeletionIfUnconfirmed'), { id: 4, uploadedBy: 3 });
    assert.deepEqual(findCall(calls, 'removeEvidenceFile'), { storageKey: 'evidence.jpg' });
    assert.equal(calls.filter(([name]) => name === 'addEvent').at(-1)[1].eventType, 'private_attachment_removed_by_uploader');
});

test('students cannot remove evidence after Support confirms receipt', async () => {
    const storedAttachment = {
        id: 4,
        caseId: 77,
        uploadedBy: 3,
        storageKey: 'evidence.jpg',
        storageStatus: 'active'
    };
    const { useCases, calls } = createHarness({
        storedAttachment,
        participantCase: { id: 77, caseType: CASE_TYPES.SUPPORT, internalStatus: 'in_progress' },
        pendingUnconfirmed: false
    });

    const result = await useCases.deleteAttachment(77, 4, { id: 3, role: 'student' });

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'ATTACHMENT_RECEIPT_CONFIRMED');
    assert.equal(calls.some(([name]) => name === 'removeEvidenceFile'), false);
});

test('students cannot upload or remove private evidence from a resolved case', async () => {
    const storedAttachment = {
        id: 4,
        caseId: 77,
        uploadedBy: 3,
        storageKey: 'evidence.jpg',
        storageStatus: 'active'
    };
    const { useCases, calls } = createHarness({
        storedAttachment,
        participantCase: { id: 77, caseType: CASE_TYPES.SUPPORT, internalStatus: 'resolved' }
    });

    const uploadResult = await useCases.addAttachment(77, { buffer: Buffer.from('file') }, { id: 3, role: 'student' });
    const removeResult = await useCases.deleteAttachment(77, 4, { id: 3, role: 'student' });

    assert.equal(uploadResult.ok, false);
    assert.equal(removeResult.ok, false);
    assert.equal(uploadResult.error.code, 'CASE_EVIDENCE_LOCKED');
    assert.equal(removeResult.error.code, 'CASE_EVIDENCE_LOCKED');
    assert.equal(calls.some(([name]) => ['markAttachmentPendingDeletionIfUnconfirmed', 'removeEvidenceFile'].includes(name)), false);
});

test('staff cannot resolve a case while private evidence awaits approval', async () => {
    const { useCases, calls } = createHarness({
        storedCase: {
            id: 77,
            caseType: CASE_TYPES.REPORT,
            internalStatus: 'assigned',
            suggestedPriority: CASE_PRIORITIES.NORMAL,
            finalPriority: CASE_PRIORITIES.NORMAL
        },
        unconfirmedAttachmentCount: 1
    });

    const result = await useCases.updateCase(77, {
        status: 'resolved',
        priority: CASE_PRIORITIES.NORMAL,
        assignedTo: ''
    }, { id: 9, role: 'admin', staffRole: STAFF_ROLES.MODERATOR });

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'EVIDENCE_CONFIRMATION_REQUIRED');
    assert.deepEqual(findCall(calls, 'countUnconfirmedAttachments'), { caseId: 77 });
    assert.equal(calls.some(([name]) => name === 'updateStatus'), false);
});

test('report cases cannot be assigned to support-only staff', async () => {
    const { useCases, calls } = createHarness({
        storedCase: {
            id: 77,
            caseType: CASE_TYPES.REPORT,
            internalStatus: 'new',
            suggestedPriority: CASE_PRIORITIES.NORMAL
        },
        activeStaff: [{ id: 8, staffRole: STAFF_ROLES.SUPPORT_AGENT }]
    });

    const result = await useCases.updateCase(77, {
        status: 'new',
        priority: CASE_PRIORITIES.NORMAL,
        assignedTo: '8'
    }, { id: 9, role: 'admin', staffRole: STAFF_ROLES.MODERATOR });

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'INVALID_CASE_ASSIGNEE');
    assert.equal(calls.length, 0);
});

test('a reporter can withdraw an eligible report and preserve an audit event', async () => {
    const { useCases, calls } = createHarness({
        participantCase: {
            id: 77,
            caseType: CASE_TYPES.REPORT,
            internalStatus: CASE_STATUSES.INVESTIGATING,
            reportDetails: { immediateDanger: false }
        }
    });

    const result = await useCases.withdrawReport(77, { id: 3, role: 'student' });

    assert.equal(result.ok, true);
    assert.deepEqual(findCall(calls, 'hasEnforcementAction'), { caseId: 77 });
    assert.deepEqual(findCall(calls, 'markReportWithdrawn'), { caseId: 77, userId: 3 });
    assert.deepEqual(findCall(calls, 'addEvent'), {
        caseId: 77,
        actorId: 3,
        eventType: 'report_withdrawn',
        beforeData: { status: CASE_STATUSES.INVESTIGATING },
        afterData: { status: CASE_STATUSES.WITHDRAWN },
        reason: 'Reporter withdrew the report before enforcement.'
    });
});

test('a report cannot be withdrawn after enforcement begins', async () => {
    const { useCases, calls } = createHarness({
        participantCase: {
            id: 77,
            caseType: CASE_TYPES.REPORT,
            internalStatus: CASE_STATUSES.INVESTIGATING,
            reportDetails: { immediateDanger: false }
        },
        hasEnforcementAction: true
    });

    const result = await useCases.withdrawReport(77, { id: 3, role: 'student' });

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'REPORT_WITHDRAWAL_FORBIDDEN');
    assert.equal(calls.some(([name]) => name === 'markReportWithdrawn'), false);
    assert.equal(calls.some(([name]) => name === 'addEvent'), false);
});
