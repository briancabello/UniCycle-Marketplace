import { INQUIRY_TYPES, INQUIRY_STATUSES } from '../../../domain/messaging/messageRules.js';

export const toInquiryCommand = (body, currentUser = null, sessionUser = null) => ({
    email: (body.email || sessionUser?.email || '').trim().toLowerCase(),
    subject: (body.subject || '').trim(),
    message: (body.message || '').trim(),
    inquiryType: body.inquiryType === 'technical' || body.technicalSupport === 'on'
        ? INQUIRY_TYPES.TECHNICAL
        : INQUIRY_TYPES.GENERAL,
    userId: currentUser?.id || null
});

export const toMessageCommand = (body) => ({
    body: (body.body || '').trim()
});

export const toThreadReportCommand = (body, sessionUser = null) => ({
    reason: (body.reason || '').trim(),
    note: (body.note || '').trim(),
    email: (sessionUser?.email || '').trim().toLowerCase()
});

export const toSupportUpdateCommand = (body) => ({
    status: body.status || INQUIRY_STATUSES.UNRESOLVED,
    adminNote: (body.adminNote || '').trim()
});
