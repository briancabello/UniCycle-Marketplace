import assert from 'node:assert/strict';
import test from 'node:test';
import {
    CASE_POLICY_LIMITS,
    CASE_PRIORITIES,
    CASE_STATUSES,
    CASE_SUBJECT_TYPES,
    CASE_TYPES,
    MODERATION_ACTION_TYPES,
    PUBLIC_CASE_STATUSES,
    REPORT_REASONS,
    SUPPORT_TOPICS,
    canAppealModerationAction,
    canReviewAppeal,
    canTransitionCaseStatus,
    canWithdrawReport,
    derivePublicCaseStatus,
    formatCaseReference,
    isAppealableModerationAction,
    isCaseOpenForEvidence,
    isPermanentModerationAction,
    isReversibleModerationAction,
    isValidCasePriority,
    isValidCaseReference,
    isValidCaseStatus,
    isValidCaseSubjectType,
    isValidCaseType,
    isValidReportReason,
    isValidSupportTopic,
    isWithinAppealWindow,
    requiresSecondApproval,
    suggestReportPriority
} from '../../src/domain/cases/caseRules.js';

test('case vocabulary exposes only the roadmap-approved values', () => {
    assert.deepEqual(Object.values(CASE_TYPES), [
        'support',
        'technical_issue',
        'feedback',
        'report',
        'appeal'
    ]);
    assert.deepEqual(Object.values(CASE_SUBJECT_TYPES), [
        'listing',
        'account',
        'conversation',
        'message',
        'moderation_action',
        'other'
    ]);
    assert.deepEqual(Object.values(CASE_PRIORITIES), ['urgent', 'high', 'normal', 'low']);

    assert.equal(isValidCaseType(CASE_TYPES.REPORT), true);
    assert.equal(isValidCaseType('complaint'), false);
    assert.equal(isValidCaseSubjectType(CASE_SUBJECT_TYPES.CONVERSATION), true);
    assert.equal(isValidCaseSubjectType('meetup'), false);
    assert.equal(isValidCasePriority(CASE_PRIORITIES.NORMAL), true);
    assert.equal(isValidCasePriority('critical'), false);
    assert.equal(isValidCaseStatus(CASE_STATUSES.INVESTIGATING), true);
    assert.equal(isValidCaseStatus('pending'), false);
    assert.equal(isValidSupportTopic(SUPPORT_TOPICS.TECHNICAL_ISSUE), true);
    assert.equal(isValidSupportTopic('billing'), false);
    assert.equal(isValidReportReason(REPORT_REASONS.PHISHING), true);
    assert.equal(isValidReportReason('popular_vote'), false);
});

test('private evidence is editable only while a case is open', () => {
    assert.equal(isCaseOpenForEvidence(CASE_STATUSES.NEW), true);
    assert.equal(isCaseOpenForEvidence(CASE_STATUSES.REOPENED), true);
    assert.equal(isCaseOpenForEvidence(CASE_STATUSES.RESOLVED), false);
    assert.equal(isCaseOpenForEvidence(CASE_STATUSES.CLOSED), false);
    assert.equal(isCaseOpenForEvidence(CASE_STATUSES.WITHDRAWN), false);
});

test('priority suggestions are advisory and based on structured safety context', () => {
    assert.equal(suggestReportPriority({ immediateDanger: true }), CASE_PRIORITIES.URGENT);
    assert.equal(suggestReportPriority({ reason: REPORT_REASONS.PHISHING }), CASE_PRIORITIES.HIGH);
    assert.equal(suggestReportPriority({ reason: REPORT_REASONS.WRONG_CATEGORY }), CASE_PRIORITIES.LOW);
    assert.equal(suggestReportPriority({ reason: REPORT_REASONS.OTHER }), CASE_PRIORITIES.NORMAL);
});

test('student-facing status is always derived from internal status', () => {
    assert.equal(derivePublicCaseStatus(CASE_STATUSES.NEW), PUBLIC_CASE_STATUSES.SUBMITTED);
    assert.equal(derivePublicCaseStatus(CASE_STATUSES.TRIAGED), PUBLIC_CASE_STATUSES.SUBMITTED);
    assert.equal(derivePublicCaseStatus(CASE_STATUSES.INVESTIGATING), PUBLIC_CASE_STATUSES.UNDER_REVIEW);
    assert.equal(derivePublicCaseStatus(CASE_STATUSES.WAITING_ON_REPORTED_STUDENT), PUBLIC_CASE_STATUSES.UNDER_REVIEW);
    assert.equal(derivePublicCaseStatus(CASE_STATUSES.WAITING_ON_REQUESTER), PUBLIC_CASE_STATUSES.WAITING_FOR_RESPONSE);
    assert.equal(derivePublicCaseStatus(CASE_STATUSES.REOPENED), PUBLIC_CASE_STATUSES.UNDER_REVIEW);
    assert.equal(derivePublicCaseStatus(CASE_STATUSES.ACTION_TAKEN), PUBLIC_CASE_STATUSES.ACTION_TAKEN);
    assert.equal(derivePublicCaseStatus(CASE_STATUSES.RESOLVED), PUBLIC_CASE_STATUSES.RESOLVED);
    assert.equal(derivePublicCaseStatus(CASE_STATUSES.CLOSED), PUBLIC_CASE_STATUSES.CLOSED);
    assert.equal(derivePublicCaseStatus(CASE_STATUSES.WITHDRAWN), PUBLIC_CASE_STATUSES.WITHDRAWN);
    assert.equal(derivePublicCaseStatus('unknown'), null);
});

test('case transitions reject skips, terminal changes, and report-only states on support cases', () => {
    assert.equal(canTransitionCaseStatus(CASE_STATUSES.NEW, CASE_STATUSES.TRIAGED), true);
    assert.equal(canTransitionCaseStatus(CASE_STATUSES.RESOLVED, CASE_STATUSES.REOPENED), true);
    assert.equal(canTransitionCaseStatus(CASE_STATUSES.CLOSED, CASE_STATUSES.REOPENED), true);
    assert.equal(canTransitionCaseStatus(CASE_STATUSES.REOPENED, CASE_STATUSES.INVESTIGATING), true);

    assert.equal(canTransitionCaseStatus(CASE_STATUSES.NEW, CASE_STATUSES.CLOSED), false);
    assert.equal(canTransitionCaseStatus(CASE_STATUSES.CLOSED, CASE_STATUSES.IN_PROGRESS), false);
    assert.equal(canTransitionCaseStatus(CASE_STATUSES.WITHDRAWN, CASE_STATUSES.REOPENED), false);
    assert.equal(canTransitionCaseStatus(CASE_STATUSES.NEW, CASE_STATUSES.NEW), false);
    assert.equal(canTransitionCaseStatus('invalid', CASE_STATUSES.TRIAGED), false);

    assert.equal(canTransitionCaseStatus(
        CASE_STATUSES.IN_PROGRESS,
        CASE_STATUSES.WAITING_ON_REPORTED_STUDENT,
        { caseType: CASE_TYPES.SUPPORT }
    ), false);
    assert.equal(canTransitionCaseStatus(
        CASE_STATUSES.IN_PROGRESS,
        CASE_STATUSES.WAITING_ON_REPORTED_STUDENT,
        { caseType: CASE_TYPES.REPORT }
    ), true);
    assert.equal(canTransitionCaseStatus(
        CASE_STATUSES.INVESTIGATING,
        CASE_STATUSES.ACTION_TAKEN,
        { caseType: CASE_TYPES.TECHNICAL_ISSUE }
    ), false);
    assert.equal(canTransitionCaseStatus(
        CASE_STATUSES.INVESTIGATING,
        CASE_STATUSES.ACTION_TAKEN,
        { caseType: CASE_TYPES.REPORT }
    ), true);
});

test('report withdrawal requires an active non-safety report with no enforcement', () => {
    const eligibleReport = {
        caseType: CASE_TYPES.REPORT,
        status: CASE_STATUSES.INVESTIGATING,
        isSafetyRelated: false,
        hasEnforcementAction: false
    };

    assert.equal(canWithdrawReport(eligibleReport), true);
    assert.equal(canWithdrawReport({ ...eligibleReport, caseType: CASE_TYPES.SUPPORT }), false);
    assert.equal(canWithdrawReport({ ...eligibleReport, isSafetyRelated: true }), false);
    assert.equal(canWithdrawReport({ ...eligibleReport, hasEnforcementAction: true }), false);
    assert.equal(canWithdrawReport({ ...eligibleReport, status: CASE_STATUSES.RESOLVED }), false);

    assert.equal(canTransitionCaseStatus(
        eligibleReport.status,
        CASE_STATUSES.WITHDRAWN,
        eligibleReport
    ), true);
    assert.equal(canTransitionCaseStatus(
        eligibleReport.status,
        CASE_STATUSES.WITHDRAWN,
        { ...eligibleReport, isSafetyRelated: true }
    ), false);
});

test('case references use UC-YYYY-NNNNNN and reject zero or malformed sequences', () => {
    assert.equal(formatCaseReference(2026, 1), 'UC-2026-000001');
    assert.equal(formatCaseReference('2026', '42'), 'UC-2026-000042');
    assert.equal(formatCaseReference(2026, 999999), 'UC-2026-999999');
    assert.equal(formatCaseReference(2026, 0), null);
    assert.equal(formatCaseReference(1999, 1), null);
    assert.equal(formatCaseReference(2026, 1000000), null);

    assert.equal(isValidCaseReference('UC-2026-000001'), true);
    assert.equal(isValidCaseReference('UC-2026-000000'), false);
    assert.equal(isValidCaseReference('uc-2026-000001'), false);
    assert.equal(isValidCaseReference('UC-26-000001'), false);
    assert.equal(isValidCaseReference('UC-2026-1'), false);
    assert.equal(isValidCaseReference(null), false);
});

test('moderation action classes preserve the Release B and C safety boundary', () => {
    assert.equal(isReversibleModerationAction(MODERATION_ACTION_TYPES.WARNING), true);
    assert.equal(isReversibleModerationAction(MODERATION_ACTION_TYPES.LISTING_REMOVE), true);
    assert.equal(isReversibleModerationAction(MODERATION_ACTION_TYPES.TEMPORARY_ACCOUNT_RESTRICTION), true);
    assert.equal(isReversibleModerationAction(MODERATION_ACTION_TYPES.PERMANENT_SUSPENSION), false);

    assert.equal(isPermanentModerationAction(MODERATION_ACTION_TYPES.PERMANENT_SUSPENSION), true);
    assert.equal(isPermanentModerationAction(MODERATION_ACTION_TYPES.LISTING_REMOVE), false);
    assert.equal(requiresSecondApproval(MODERATION_ACTION_TYPES.PERMANENT_SUSPENSION), true);
    assert.equal(requiresSecondApproval(MODERATION_ACTION_TYPES.WARNING), false);

    assert.equal(isAppealableModerationAction(MODERATION_ACTION_TYPES.LISTING_REMOVE), true);
    assert.equal(isAppealableModerationAction(MODERATION_ACTION_TYPES.TEMPORARY_MESSAGING_RESTRICTION), true);
    assert.equal(isAppealableModerationAction(MODERATION_ACTION_TYPES.EDUCATION), false);
    assert.equal(isAppealableModerationAction(MODERATION_ACTION_TYPES.REVERSAL), false);
});

test('appeals use the 30-day notice window and independent reviewer separation', () => {
    const notifiedAt = new Date('2026-07-01T12:00:00.000Z');
    const withinWindow = new Date('2026-07-31T12:00:00.000Z');
    const outsideWindow = new Date('2026-07-31T12:00:00.001Z');

    assert.equal(CASE_POLICY_LIMITS.APPEAL_WINDOW_DAYS, 30);
    assert.equal(isWithinAppealWindow(notifiedAt, withinWindow), true);
    assert.equal(isWithinAppealWindow(notifiedAt, outsideWindow), false);
    assert.equal(isWithinAppealWindow(notifiedAt, new Date('2026-06-30T12:00:00.000Z')), false);
    assert.equal(isWithinAppealWindow('invalid', withinWindow), false);

    assert.equal(canAppealModerationAction({
        actionType: MODERATION_ACTION_TYPES.LISTING_REMOVE,
        actionNotifiedAt: notifiedAt,
        now: withinWindow
    }), true);
    assert.equal(canAppealModerationAction({
        actionType: MODERATION_ACTION_TYPES.WARNING,
        actionNotifiedAt: notifiedAt,
        now: withinWindow
    }), false);
    assert.equal(canAppealModerationAction({
        actionType: MODERATION_ACTION_TYPES.LISTING_REMOVE,
        actionNotifiedAt: notifiedAt,
        now: outsideWindow
    }), false);

    assert.equal(canReviewAppeal({ originalModeratorId: 10, reviewerId: 10 }), false);
    assert.equal(canReviewAppeal({ originalModeratorId: 10, reviewerId: 11 }), true);
    assert.equal(canReviewAppeal({ originalModeratorId: 10, reviewerId: '10' }), false);
    assert.equal(canReviewAppeal({ originalModeratorId: null, reviewerId: 11 }), false);
    assert.equal(canReviewAppeal({ originalModeratorId: 10, reviewerId: null }), false);
});

test('retention and private attachment limits match the approved roadmap defaults', () => {
    assert.deepEqual(CASE_POLICY_LIMITS, {
        APPEAL_WINDOW_DAYS: 30,
        CASE_CONTENT_RETENTION_MONTHS: 12,
        AUDIT_HISTORY_RETENTION_MONTHS: 24,
        MAX_PRIVATE_ATTACHMENTS: 5,
        MAX_PRIVATE_ATTACHMENT_BYTES: 5242880
    });
});
