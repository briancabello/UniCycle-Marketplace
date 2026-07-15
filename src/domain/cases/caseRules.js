export const CASE_TYPES = Object.freeze({
    SUPPORT: 'support',
    TECHNICAL_ISSUE: 'technical_issue',
    FEEDBACK: 'feedback',
    REPORT: 'report',
    APPEAL: 'appeal'
});

export const CASE_SUBJECT_TYPES = Object.freeze({
    LISTING: 'listing',
    ACCOUNT: 'account',
    CONVERSATION: 'conversation',
    MESSAGE: 'message',
    MODERATION_ACTION: 'moderation_action',
    OTHER: 'other'
});

export const CASE_STATUSES = Object.freeze({
    NEW: 'new',
    TRIAGED: 'triaged',
    ASSIGNED: 'assigned',
    IN_PROGRESS: 'in_progress',
    INVESTIGATING: 'investigating',
    WAITING_ON_REQUESTER: 'waiting_on_requester',
    WAITING_ON_REPORTED_STUDENT: 'waiting_on_reported_student',
    ESCALATED: 'escalated',
    ACTION_TAKEN: 'action_taken',
    RESOLVED: 'resolved',
    CLOSED: 'closed',
    REOPENED: 'reopened',
    WITHDRAWN: 'withdrawn'
});

export const PUBLIC_CASE_STATUSES = Object.freeze({
    SUBMITTED: 'Submitted',
    UNDER_REVIEW: 'Under review',
    WAITING_FOR_RESPONSE: 'Waiting for your response',
    ACTION_TAKEN: 'Action taken',
    RESOLVED: 'Resolved',
    CLOSED: 'Closed',
    WITHDRAWN: 'Withdrawn'
});

export const CASE_PRIORITIES = Object.freeze({
    URGENT: 'urgent',
    HIGH: 'high',
    NORMAL: 'normal',
    LOW: 'low'
});

export const SUPPORT_TOPICS = Object.freeze({
    GENERAL: 'general',
    ACCOUNT: 'account',
    LISTING: 'listing',
    MESSAGES: 'messages',
    TECHNICAL_ISSUE: 'technical_issue',
    FEEDBACK: 'feedback'
});

export const REPORT_REASONS = Object.freeze({
    HARASSMENT: 'harassment',
    SPAM_OR_SCAM: 'spam_or_scam',
    PHISHING: 'phishing',
    UNSAFE_MEETUP: 'unsafe_meetup',
    PROHIBITED_ITEM: 'prohibited_item',
    MISLEADING_LISTING: 'misleading_listing',
    IMPERSONATION: 'impersonation',
    PRIVACY_OR_SECURITY: 'privacy_or_security',
    WRONG_CATEGORY: 'wrong_category',
    UNAVAILABLE_ITEM: 'unavailable_item',
    OTHER: 'other'
});

export const CASE_MESSAGE_LIMITS = Object.freeze({
    SUBJECT_MAX_LENGTH: 120,
    BODY_MAX_LENGTH: 2000,
    INTERNAL_NOTE_MAX_LENGTH: 1000,
    REPORT_NOTE_MAX_LENGTH: 1000
});

export const MODERATION_ACTION_TYPES = Object.freeze({
    EDUCATION: 'education',
    WARNING: 'warning',
    LISTING_HIDE: 'listing_hide',
    LISTING_REMOVE: 'listing_remove',
    LISTING_RESTORE: 'listing_restore',
    TEMPORARY_ACCOUNT_RESTRICTION: 'temporary_account_restriction',
    TEMPORARY_MESSAGING_RESTRICTION: 'temporary_messaging_restriction',
    PERMANENT_SUSPENSION: 'permanent_suspension',
    REVERSAL: 'reversal'
});

export const CASE_POLICY_LIMITS = Object.freeze({
    APPEAL_WINDOW_DAYS: 30,
    CASE_CONTENT_RETENTION_MONTHS: 12,
    AUDIT_HISTORY_RETENTION_MONTHS: 24,
    MAX_PRIVATE_ATTACHMENTS: 5,
    MAX_PRIVATE_ATTACHMENT_BYTES: 5 * 1024 * 1024
});

export const VALID_CASE_TYPES = Object.freeze(Object.values(CASE_TYPES));
export const VALID_CASE_SUBJECT_TYPES = Object.freeze(Object.values(CASE_SUBJECT_TYPES));
export const VALID_CASE_STATUSES = Object.freeze(Object.values(CASE_STATUSES));
export const VALID_CASE_PRIORITIES = Object.freeze(Object.values(CASE_PRIORITIES));
export const VALID_SUPPORT_TOPICS = Object.freeze(Object.values(SUPPORT_TOPICS));
export const VALID_REPORT_REASONS = Object.freeze(Object.values(REPORT_REASONS));
export const VALID_MODERATION_ACTION_TYPES = Object.freeze(Object.values(MODERATION_ACTION_TYPES));

const PUBLIC_STATUS_BY_INTERNAL_STATUS = Object.freeze({
    [CASE_STATUSES.NEW]: PUBLIC_CASE_STATUSES.SUBMITTED,
    [CASE_STATUSES.TRIAGED]: PUBLIC_CASE_STATUSES.SUBMITTED,
    [CASE_STATUSES.ASSIGNED]: PUBLIC_CASE_STATUSES.UNDER_REVIEW,
    [CASE_STATUSES.IN_PROGRESS]: PUBLIC_CASE_STATUSES.UNDER_REVIEW,
    [CASE_STATUSES.INVESTIGATING]: PUBLIC_CASE_STATUSES.UNDER_REVIEW,
    [CASE_STATUSES.WAITING_ON_REQUESTER]: PUBLIC_CASE_STATUSES.WAITING_FOR_RESPONSE,
    [CASE_STATUSES.WAITING_ON_REPORTED_STUDENT]: PUBLIC_CASE_STATUSES.UNDER_REVIEW,
    [CASE_STATUSES.ESCALATED]: PUBLIC_CASE_STATUSES.UNDER_REVIEW,
    [CASE_STATUSES.ACTION_TAKEN]: PUBLIC_CASE_STATUSES.ACTION_TAKEN,
    [CASE_STATUSES.RESOLVED]: PUBLIC_CASE_STATUSES.RESOLVED,
    [CASE_STATUSES.CLOSED]: PUBLIC_CASE_STATUSES.CLOSED,
    [CASE_STATUSES.REOPENED]: PUBLIC_CASE_STATUSES.UNDER_REVIEW,
    [CASE_STATUSES.WITHDRAWN]: PUBLIC_CASE_STATUSES.WITHDRAWN
});

const ACTIVE_WITHDRAWAL_STATUSES = Object.freeze([
    CASE_STATUSES.NEW,
    CASE_STATUSES.TRIAGED,
    CASE_STATUSES.ASSIGNED,
    CASE_STATUSES.IN_PROGRESS,
    CASE_STATUSES.INVESTIGATING,
    CASE_STATUSES.WAITING_ON_REQUESTER,
    CASE_STATUSES.WAITING_ON_REPORTED_STUDENT,
    CASE_STATUSES.ESCALATED
]);

const CASE_STATUS_TRANSITIONS = Object.freeze({
    [CASE_STATUSES.NEW]: Object.freeze([
        CASE_STATUSES.TRIAGED,
        CASE_STATUSES.ASSIGNED,
        CASE_STATUSES.IN_PROGRESS,
        CASE_STATUSES.WITHDRAWN
    ]),
    [CASE_STATUSES.TRIAGED]: Object.freeze([
        CASE_STATUSES.ASSIGNED,
        CASE_STATUSES.IN_PROGRESS,
        CASE_STATUSES.INVESTIGATING,
        CASE_STATUSES.ESCALATED,
        CASE_STATUSES.RESOLVED,
        CASE_STATUSES.WITHDRAWN
    ]),
    [CASE_STATUSES.ASSIGNED]: Object.freeze([
        CASE_STATUSES.IN_PROGRESS,
        CASE_STATUSES.INVESTIGATING,
        CASE_STATUSES.WAITING_ON_REQUESTER,
        CASE_STATUSES.WAITING_ON_REPORTED_STUDENT,
        CASE_STATUSES.ESCALATED,
        CASE_STATUSES.ACTION_TAKEN,
        CASE_STATUSES.RESOLVED,
        CASE_STATUSES.WITHDRAWN
    ]),
    [CASE_STATUSES.IN_PROGRESS]: Object.freeze([
        CASE_STATUSES.INVESTIGATING,
        CASE_STATUSES.WAITING_ON_REQUESTER,
        CASE_STATUSES.WAITING_ON_REPORTED_STUDENT,
        CASE_STATUSES.ESCALATED,
        CASE_STATUSES.ACTION_TAKEN,
        CASE_STATUSES.RESOLVED,
        CASE_STATUSES.WITHDRAWN
    ]),
    [CASE_STATUSES.INVESTIGATING]: Object.freeze([
        CASE_STATUSES.WAITING_ON_REQUESTER,
        CASE_STATUSES.WAITING_ON_REPORTED_STUDENT,
        CASE_STATUSES.ESCALATED,
        CASE_STATUSES.ACTION_TAKEN,
        CASE_STATUSES.RESOLVED,
        CASE_STATUSES.WITHDRAWN
    ]),
    [CASE_STATUSES.WAITING_ON_REQUESTER]: Object.freeze([
        CASE_STATUSES.IN_PROGRESS,
        CASE_STATUSES.INVESTIGATING,
        CASE_STATUSES.ESCALATED,
        CASE_STATUSES.RESOLVED,
        CASE_STATUSES.WITHDRAWN
    ]),
    [CASE_STATUSES.WAITING_ON_REPORTED_STUDENT]: Object.freeze([
        CASE_STATUSES.INVESTIGATING,
        CASE_STATUSES.ESCALATED,
        CASE_STATUSES.ACTION_TAKEN,
        CASE_STATUSES.RESOLVED,
        CASE_STATUSES.WITHDRAWN
    ]),
    [CASE_STATUSES.ESCALATED]: Object.freeze([
        CASE_STATUSES.ASSIGNED,
        CASE_STATUSES.IN_PROGRESS,
        CASE_STATUSES.INVESTIGATING,
        CASE_STATUSES.ACTION_TAKEN,
        CASE_STATUSES.RESOLVED,
        CASE_STATUSES.WITHDRAWN
    ]),
    [CASE_STATUSES.ACTION_TAKEN]: Object.freeze([
        CASE_STATUSES.RESOLVED,
        CASE_STATUSES.CLOSED
    ]),
    [CASE_STATUSES.RESOLVED]: Object.freeze([
        CASE_STATUSES.CLOSED,
        CASE_STATUSES.REOPENED
    ]),
    [CASE_STATUSES.CLOSED]: Object.freeze([
        CASE_STATUSES.REOPENED
    ]),
    [CASE_STATUSES.REOPENED]: Object.freeze([
        CASE_STATUSES.ASSIGNED,
        CASE_STATUSES.IN_PROGRESS,
        CASE_STATUSES.INVESTIGATING,
        CASE_STATUSES.ESCALATED,
        CASE_STATUSES.RESOLVED
    ]),
    [CASE_STATUSES.WITHDRAWN]: Object.freeze([])
});

const REVERSIBLE_MODERATION_ACTIONS = Object.freeze([
    MODERATION_ACTION_TYPES.EDUCATION,
    MODERATION_ACTION_TYPES.WARNING,
    MODERATION_ACTION_TYPES.LISTING_HIDE,
    MODERATION_ACTION_TYPES.LISTING_REMOVE,
    MODERATION_ACTION_TYPES.LISTING_RESTORE,
    MODERATION_ACTION_TYPES.TEMPORARY_ACCOUNT_RESTRICTION,
    MODERATION_ACTION_TYPES.TEMPORARY_MESSAGING_RESTRICTION,
    MODERATION_ACTION_TYPES.REVERSAL
]);

const APPEALABLE_MODERATION_ACTIONS = Object.freeze([
    MODERATION_ACTION_TYPES.LISTING_HIDE,
    MODERATION_ACTION_TYPES.LISTING_REMOVE,
    MODERATION_ACTION_TYPES.TEMPORARY_ACCOUNT_RESTRICTION,
    MODERATION_ACTION_TYPES.TEMPORARY_MESSAGING_RESTRICTION,
    MODERATION_ACTION_TYPES.PERMANENT_SUSPENSION
]);

const CASE_REFERENCE_PATTERN = /^UC-(\d{4})-(\d{6})$/;

export const isValidCaseType = (caseType) => VALID_CASE_TYPES.includes(caseType);

export const isValidCaseSubjectType = (subjectType) => VALID_CASE_SUBJECT_TYPES.includes(subjectType);

export const isValidCaseStatus = (status) => VALID_CASE_STATUSES.includes(status);

export const isCaseOpenForEvidence = (status) => isValidCaseStatus(status) && ![
    CASE_STATUSES.RESOLVED,
    CASE_STATUSES.CLOSED,
    CASE_STATUSES.WITHDRAWN
].includes(status);

export const isValidCasePriority = (priority) => VALID_CASE_PRIORITIES.includes(priority);

export const isValidSupportTopic = (topic) => VALID_SUPPORT_TOPICS.includes(topic);

export const isValidReportReason = (reason) => VALID_REPORT_REASONS.includes(reason);

export const suggestReportPriority = ({ reason, immediateDanger = false } = {}) => {
    if (immediateDanger) return CASE_PRIORITIES.URGENT;
    if ([
        REPORT_REASONS.HARASSMENT,
        REPORT_REASONS.SPAM_OR_SCAM,
        REPORT_REASONS.PHISHING,
        REPORT_REASONS.PROHIBITED_ITEM,
        REPORT_REASONS.IMPERSONATION,
        REPORT_REASONS.PRIVACY_OR_SECURITY
    ].includes(reason)) return CASE_PRIORITIES.HIGH;
    if ([REPORT_REASONS.WRONG_CATEGORY, REPORT_REASONS.UNAVAILABLE_ITEM].includes(reason)) {
        return CASE_PRIORITIES.LOW;
    }
    return CASE_PRIORITIES.NORMAL;
};

export const derivePublicCaseStatus = (internalStatus) => PUBLIC_STATUS_BY_INTERNAL_STATUS[internalStatus] || null;

export const canWithdrawReport = ({
    caseType,
    status,
    isSafetyRelated = false,
    hasEnforcementAction = false
} = {}) => caseType === CASE_TYPES.REPORT &&
    ACTIVE_WITHDRAWAL_STATUSES.includes(status) &&
    !isSafetyRelated &&
    !hasEnforcementAction;

export const canTransitionCaseStatus = (currentStatus, nextStatus, context = {}) => {
    if (!isValidCaseStatus(currentStatus) || !isValidCaseStatus(nextStatus)) return false;
    if (!CASE_STATUS_TRANSITIONS[currentStatus].includes(nextStatus)) return false;

    if (nextStatus === CASE_STATUSES.WITHDRAWN) {
        return canWithdrawReport({
            caseType: context.caseType,
            status: currentStatus,
            isSafetyRelated: context.isSafetyRelated,
            hasEnforcementAction: context.hasEnforcementAction
        });
    }

    if ([CASE_STATUSES.WAITING_ON_REPORTED_STUDENT, CASE_STATUSES.ACTION_TAKEN].includes(nextStatus)) {
        return context.caseType === CASE_TYPES.REPORT;
    }

    return true;
};

export const formatCaseReference = (year, sequence) => {
    const numericYear = Number(year);
    const numericSequence = Number(sequence);

    if (!Number.isInteger(numericYear) || numericYear < 2000 || numericYear > 9999) return null;
    if (!Number.isInteger(numericSequence) || numericSequence < 1 || numericSequence > 999999) return null;

    return `UC-${numericYear}-${String(numericSequence).padStart(6, '0')}`;
};

export const isValidCaseReference = (reference) => {
    if (typeof reference !== 'string') return false;

    const match = CASE_REFERENCE_PATTERN.exec(reference);
    if (!match) return false;

    return formatCaseReference(Number(match[1]), Number(match[2])) === reference;
};

export const isReversibleModerationAction = (actionType) => REVERSIBLE_MODERATION_ACTIONS.includes(actionType);

export const isPermanentModerationAction = (actionType) => actionType === MODERATION_ACTION_TYPES.PERMANENT_SUSPENSION;

export const requiresSecondApproval = (actionType) => isPermanentModerationAction(actionType);

export const isAppealableModerationAction = (actionType) => APPEALABLE_MODERATION_ACTIONS.includes(actionType);

export const isWithinAppealWindow = (actionNotifiedAt, now = new Date()) => {
    const notifiedAt = new Date(actionNotifiedAt);
    const currentTime = new Date(now);

    if (Number.isNaN(notifiedAt.getTime()) || Number.isNaN(currentTime.getTime())) return false;
    if (currentTime.getTime() < notifiedAt.getTime()) return false;

    const appealWindowMilliseconds = CASE_POLICY_LIMITS.APPEAL_WINDOW_DAYS * 24 * 60 * 60 * 1000;
    return currentTime.getTime() - notifiedAt.getTime() <= appealWindowMilliseconds;
};

export const canAppealModerationAction = ({ actionType, actionNotifiedAt, now } = {}) =>
    isAppealableModerationAction(actionType) && isWithinAppealWindow(actionNotifiedAt, now);

export const canReviewAppeal = ({
    originalModeratorId,
    reviewerId
} = {}) => {
    if (reviewerId === null || reviewerId === undefined) return false;
    if (originalModeratorId === null || originalModeratorId === undefined) return false;

    return originalModeratorId.toString() !== reviewerId.toString();
};
