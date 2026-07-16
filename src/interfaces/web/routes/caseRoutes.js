import express from 'express';
import { STAFF_PERMISSIONS } from '../../../domain/users/userRules.js';
import { uploadCaseEvidence } from '../../../infrastructure/storage/multerCaseEvidenceUpload.js';
import { expectsJsonResponse } from '../requestPreferences.js';

export const createEvidenceUploadMiddleware = (upload = uploadCaseEvidence) =>
    (req, res, next) => upload.single('evidence')(req, res, (error) => {
        if (!error) return next();
        const message = error.code === 'LIMIT_FILE_SIZE'
            ? 'Evidence files must be 5 MB or smaller.'
            : 'Evidence must be a JPG, PNG, WebP, or PDF file.';
        if (expectsJsonResponse(req)) {
            return res.status(error.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ ok: false, message });
        }
        req.flash('error_msg', message);
        const redirectTo = req.originalUrl.startsWith('/admin/')
            ? `/admin/${req.params.queue}?case=${req.params.caseId}`
            : `/support/cases/${req.params.caseId}`;
        return res.redirect(redirectTo);
    });

export const createCaseRoutes = ({ caseController, authMiddleware }) => {
    const router = express.Router();
    const student = [authMiddleware.isAuthenticated, authMiddleware.isStudent];
    const queuePermissions = Object.freeze({
        support: STAFF_PERMISSIONS.MANAGE_SUPPORT,
        reports: STAFF_PERMISSIONS.MANAGE_REPORTS,
        appeals: STAFF_PERMISSIONS.REVIEW_APPEALS
    });
    const requireQueuePermission = (req, res, next) => {
        const permission = queuePermissions[req.params.queue];
        if (!permission) return res.status(404).render('404', { title: 'Queue Not Found', user: req.user });
        return authMiddleware.requireStaffPermission(permission)(req, res, next);
    };
    const limitCaseSubmissions = (req, res, next) => {
        const now = Date.now();
        const oneHourAgo = now - (60 * 60 * 1000);
        const recent = (req.session.caseSubmissionTimes || []).filter((timestamp) => timestamp > oneHourAgo);
        const urgentReportFallback = req.path.includes('/report') &&
            ['1', 'true', 'on', 'yes'].includes(String(req.body.immediateDanger || '').toLowerCase());
        if (recent.length >= 5 && !urgentReportFallback) {
            req.flash('error_msg', 'You have submitted several cases recently. Please wait before trying again.');
            return res.redirect(req.path.includes('/report') ? '/support/report' : '/support/contact');
        }
        req.session.caseSubmissionTimes = [...recent, now];
        return next();
    };
    const evidenceUpload = createEvidenceUploadMiddleware();

    router.get('/support/contact', ...student, caseController.getSupportContact);
    router.post('/support/contact', ...student, limitCaseSubmissions, caseController.postSupportContact);
    router.get('/support/report', ...student, caseController.getReport);
    router.post('/support/report', ...student, limitCaseSubmissions, caseController.postReport);
    router.post(
        '/listings/:listingId/report',
        ...student,
        limitCaseSubmissions,
        (req, res, next) => {
            req.body.targetType = 'listing';
            req.body.targetId = req.params.listingId;
            req.body.reason ||= 'other';
            next();
        },
        caseController.postReport
    );
    router.post(
        '/dashboard/messages/:threadId/report',
        ...student,
        limitCaseSubmissions,
        (req, res, next) => {
            req.body.targetType = 'conversation';
            req.body.targetId = req.params.threadId;
            next();
        },
        caseController.postReport
    );
    router.get('/support/cases', ...student, caseController.getMyCases);
    router.get('/support/cases/:caseId', ...student, caseController.getMyCases);
    router.post('/support/cases/:caseId/reply', ...student, evidenceUpload, caseController.postReply);
    router.post('/support/cases/:caseId/evidence', ...student, evidenceUpload, caseController.postAttachment);
    router.post('/support/cases/:caseId/evidence/:attachmentId/delete', ...student, caseController.postDeleteAttachment);
    router.get('/support/evidence/:attachmentId', authMiddleware.isAuthenticated, caseController.getAttachment);
    router.post('/support/cases/:caseId/withdraw', ...student, caseController.postWithdraw);
    router.post('/support/blocks/:userId', ...student, caseController.postBlock);
    router.get('/support/actions/:actionId', ...student, caseController.getActionNotice);
    router.post('/support/actions/:actionId/appeal', ...student, caseController.postAppeal);

    router.get('/dashboard/support', ...student, (req, res) => res.redirect('/support/cases'));

    router.get(
        '/admin/support',
        authMiddleware.isAuthenticated,
        authMiddleware.requireStaffPermission(STAFF_PERMISSIONS.VIEW_SUPPORT),
        (req, res, next) => { req.params.queue = 'support'; next(); },
        caseController.getAdminQueue
    );
    router.get(
        '/admin/support/:caseId',
        authMiddleware.isAuthenticated,
        authMiddleware.requireStaffPermission(STAFF_PERMISSIONS.VIEW_SUPPORT),
        (req, res, next) => { req.params.queue = 'support'; next(); },
        caseController.getAdminQueue
    );
    router.get(
        '/admin/reports',
        authMiddleware.isAuthenticated,
        authMiddleware.requireStaffPermission(STAFF_PERMISSIONS.VIEW_REPORTS),
        (req, res, next) => { req.params.queue = 'reports'; next(); },
        caseController.getAdminQueue
    );
    router.get(
        '/admin/reports/:caseId',
        authMiddleware.isAuthenticated,
        authMiddleware.requireStaffPermission(STAFF_PERMISSIONS.VIEW_REPORTS),
        (req, res, next) => { req.params.queue = 'reports'; next(); },
        caseController.getAdminQueue
    );
    router.get(
        '/admin/appeals',
        authMiddleware.isAuthenticated,
        authMiddleware.requireStaffPermission(STAFF_PERMISSIONS.REVIEW_APPEALS),
        (req, res, next) => { req.params.queue = 'appeals'; next(); },
        caseController.getAdminQueue
    );
    router.get(
        '/admin/appeals/:caseId',
        authMiddleware.isAuthenticated,
        authMiddleware.requireStaffPermission(STAFF_PERMISSIONS.REVIEW_APPEALS),
        (req, res, next) => { req.params.queue = 'appeals'; next(); },
        caseController.getAdminQueue
    );
    router.get(
        '/admin/moderation-history',
        authMiddleware.isAuthenticated,
        authMiddleware.requireStaffPermission(STAFF_PERMISSIONS.VIEW_REPORTS),
        caseController.getModerationHistory
    );
    router.post('/admin/:queue/:caseId/reply', authMiddleware.isAuthenticated, requireQueuePermission, caseController.postAdminReply);
    router.post('/admin/:queue/:caseId/evidence', authMiddleware.isAuthenticated, requireQueuePermission, evidenceUpload, caseController.postAttachment);
    router.post('/admin/:queue/:caseId/evidence/:attachmentId/confirm', authMiddleware.isAuthenticated, requireQueuePermission, caseController.postConfirmAttachmentReceipt);
    router.post('/admin/:queue/:caseId/evidence/:attachmentId/delete', authMiddleware.isAuthenticated, requireQueuePermission, caseController.postDeleteAttachment);
    router.post('/admin/:queue/:caseId/update', authMiddleware.isAuthenticated, requireQueuePermission, caseController.postAdminUpdate);
    router.post(
        '/admin/reports/:caseId/actions',
        authMiddleware.isAuthenticated,
        authMiddleware.requireStaffPermission(STAFF_PERMISSIONS.ENFORCE_REVERSIBLE),
        caseController.postModerationAction
    );
    router.post(
        '/admin/support/:caseId/convert-report',
        authMiddleware.isAuthenticated,
        authMiddleware.requireStaffPermission(STAFF_PERMISSIONS.MANAGE_REPORTS),
        caseController.postConvertToReport
    );
    router.post(
        '/admin/appeals/:caseId/decision',
        authMiddleware.isAuthenticated,
        authMiddleware.requireStaffPermission(STAFF_PERMISSIONS.REVIEW_APPEALS),
        caseController.postAppealDecision
    );

    return router;
};
