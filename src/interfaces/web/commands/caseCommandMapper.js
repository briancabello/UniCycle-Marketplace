const text = (value) => String(value || '').trim();

const checked = (value) => ['1', 'true', 'on', 'yes'].includes(String(value || '').toLowerCase());

const reportReasonAliases = Object.freeze({
    'harassment or abusive language': 'harassment',
    'spam or scam': 'spam_or_scam',
    'unsafe meetup or behavior': 'unsafe_meetup',
    'prohibited item': 'prohibited_item',
    other: 'other'
});

const reportReason = (value) => {
    const normalized = text(value);
    return reportReasonAliases[normalized.toLowerCase()] || normalized;
};

export const toSupportCaseCommand = (body) => ({
    submissionKey: text(body.submissionKey),
    topic: text(body.topic),
    subject: text(body.subject),
    body: text(body.body),
    diagnostics: {
        page: text(body.page),
        browser: text(body.browser)
    }
});

export const toReportCaseCommand = (body) => ({
    submissionKey: text(body.submissionKey),
    targetType: text(body.targetType),
    targetId: text(body.targetId),
    reason: reportReason(body.reason),
    subject: text(body.subject),
    body: text(body.body || body.message || body.note),
    note: text(body.note || body.body || body.message),
    selectedMessageId: text(body.selectedMessageId) || null,
    conversationId: text(body.conversationId) || null,
    context: text(body.context),
    immediateDanger: checked(body.immediateDanger),
    incidentAnswers: {
        occurredOffline: checked(body.occurredOffline),
        moneyExchanged: checked(body.moneyExchanged),
        contactedElsewhere: checked(body.contactedElsewhere),
        transactionRelated: checked(body.transactionRelated),
        compromisedAccount: checked(body.compromisedAccount) || text(body.context) === 'compromised_account'
    }
});

export const toCaseUpdateCommand = (body) => ({
    status: text(body.status),
    priority: text(body.priority),
    assignedTo: text(body.assignedTo),
    reason: text(body.reason),
    internalNote: text(body.internalNote)
});

export const toModerationActionCommand = (body) => ({
    actionType: text(body.actionType),
    targetType: text(body.targetType),
    targetId: text(body.targetId),
    policyReason: text(body.policyReason),
    internalExplanation: text(body.internalExplanation),
    studentExplanation: text(body.studentExplanation),
    approvedBy: text(body.approvedBy),
    endsAt: text(body.endsAt) || null
});

export const toAppealCommand = (body) => ({
    submissionKey: text(body.submissionKey),
    statement: text(body.statement)
});

export const toAppealDecisionCommand = (body) => ({
    outcome: text(body.outcome),
    reason: text(body.reason)
});
