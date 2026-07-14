import {
    CASE_PRIORITIES,
    CASE_STATUSES,
    CASE_SUBJECT_TYPES,
    MODERATION_ACTION_TYPES,
    REPORT_REASONS,
    SUPPORT_TOPICS
} from '../../../domain/cases/caseRules.js';
import { hasStaffPermission, STAFF_PERMISSIONS } from '../../../domain/users/userRules.js';
import {
    toAppealCommand,
    toAppealDecisionCommand,
    toCaseUpdateCommand,
    toModerationActionCommand,
    toReportCaseCommand,
    toSupportCaseCommand
} from '../commands/caseCommandMapper.js';
import { preserveSafeFormData } from '../session/currentUser.js';

const queuePath = (queue) => `/admin/${queue}`;

const formOptions = Object.freeze({
    priorities: Object.values(CASE_PRIORITIES),
    statuses: Object.values(CASE_STATUSES),
    supportTopics: Object.values(SUPPORT_TOPICS),
    reportReasons: Object.values(REPORT_REASONS),
    moderationActions: Object.values(MODERATION_ACTION_TYPES),
    subjectTypes: Object.values(CASE_SUBJECT_TYPES)
});

export const createCaseController = ({ caseUseCases }) => ({
    getSupportContact(req, res) {
        res.render('student/cases/contact', {
            title: 'Contact Support',
            formData: res.locals.formData || {},
            ...formOptions,
            user: req.user
        });
    },

    async postSupportContact(req, res) {
        try {
            const result = await caseUseCases.submitSupport(toSupportCaseCommand(req.body), req.user);
            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                preserveSafeFormData(req);
                return res.redirect('/support/contact');
            }
            req.flash('success_msg', result.value.duplicate
                ? `This request was already submitted as ${result.value.case.reference}.`
                : `Support request ${result.value.case.reference} was submitted.`);
            return res.redirect(`/support/cases/${result.value.case.id}`);
        } catch (error) {
            console.error('Create Support Case Error:', error);
            req.flash('error_msg', 'Unable to submit your support request. Please try again.');
            preserveSafeFormData(req);
            return res.redirect('/support/contact');
        }
    },

    getReport(req, res) {
        res.render('student/cases/report', {
            title: 'Report a Concern',
            formData: {
                ...(res.locals.formData || {}),
                targetType: req.query.targetType || res.locals.formData?.targetType || '',
                targetId: req.query.targetId || res.locals.formData?.targetId || ''
            },
            ...formOptions,
            user: req.user
        });
    },

    async postReport(req, res) {
        const command = toReportCaseCommand(req.body);
        try {
            const result = command.targetType === CASE_SUBJECT_TYPES.CONVERSATION
                ? await caseUseCases.submitConversationReport(command.targetId, command, req.user)
                : command.targetType === CASE_SUBJECT_TYPES.ACCOUNT
                    ? await caseUseCases.submitAccountReport(command.targetId, command, req.user)
                    : await caseUseCases.submitListingReport(command.targetId, command, req.user);
            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                preserveSafeFormData(req);
                return res.redirect('/support/report');
            }
            req.flash('success_msg', result.value.duplicate
                ? `This report was already submitted as ${result.value.case.reference}.`
                : `Report ${result.value.case.reference} was submitted for review.`);
            return res.redirect(`/support/cases/${result.value.case.id}`);
        } catch (error) {
            console.error('Create Report Case Error:', error);
            req.flash('error_msg', 'Unable to submit your report. Please try again.');
            preserveSafeFormData(req);
            return res.redirect('/support/report');
        }
    },

    async getMyCases(req, res) {
        try {
            const listResult = await caseUseCases.listMyCases(req.user);
            if (!listResult.ok) throw new Error(listResult.error.message);
            let selectedCase = listResult.value.cases[0] || null;
            if (req.params.caseId) {
                const caseResult = await caseUseCases.getMyCase(req.params.caseId, req.user);
                if (!caseResult.ok) {
                    req.flash('error_msg', caseResult.error.message);
                    return res.redirect('/support/cases');
                }
                selectedCase = caseResult.value.case;
            }
            res.render('student/cases/index', {
                title: 'My Support Cases',
                cases: listResult.value.cases,
                selectedCase,
                ...formOptions,
                user: req.user
            });
        } catch (error) {
            console.error('Student Cases Error:', error);
            req.flash('error_msg', 'Unable to load your support cases.');
            res.redirect('/dashboard');
        }
    },

    async postReply(req, res) {
        try {
            const result = await caseUseCases.replyToCase(req.params.caseId, { body: req.body.body, messageKind: req.body.messageKind }, req.user);
            req.flash(result.ok ? 'success_msg' : 'error_msg', result.ok ? 'Reply sent.' : result.error.message);
        } catch (error) {
            console.error('Case Reply Error:', error);
            req.flash('error_msg', 'Unable to send your reply.');
        }
        res.redirect(`/support/cases/${req.params.caseId}`);
    },

    async postAttachment(req, res) {
        const isAdminRoute = req.originalUrl.startsWith('/admin/');
        const redirectTo = isAdminRoute
            ? `/admin/${req.params.queue}?case=${req.params.caseId}`
            : `/support/cases/${req.params.caseId}`;
        try {
            const result = await caseUseCases.addAttachment(req.params.caseId, req.file, req.user);
            req.flash(result.ok ? 'success_msg' : 'error_msg', result.ok
                ? (result.value.attachment.storageStatus === 'quarantined'
                    ? 'PDF received and quarantined until malware scanning passes.'
                    : 'Private evidence added.')
                : result.error.message);
        } catch (error) {
            console.error('Case Evidence Upload Error:', error);
            req.flash('error_msg', error.code === 'INVALID_EVIDENCE_SIGNATURE'
                ? error.message
                : 'Unable to upload this evidence file.');
        }
        res.redirect(redirectTo);
    },

    async getAttachment(req, res) {
        try {
            const result = await caseUseCases.getAttachment(req.params.attachmentId, req.user);
            if (!result.ok) return res.status(404).render('404', { title: 'Evidence Not Found', user: req.user });
            res.type(result.value.attachment.mimeType);
            return res.download(result.value.absolutePath, result.value.attachment.originalFilename);
        } catch (error) {
            console.error('Case Evidence Download Error:', error);
            return res.status(404).render('404', { title: 'Evidence Not Found', user: req.user });
        }
    },

    async postWithdraw(req, res) {
        try {
            const result = await caseUseCases.withdrawReport(req.params.caseId, req.user);
            req.flash(result.ok ? 'success_msg' : 'error_msg', result.ok ? 'Report withdrawn.' : result.error.message);
        } catch (error) {
            console.error('Withdraw Report Error:', error);
            req.flash('error_msg', 'Unable to withdraw this report.');
        }
        res.redirect(`/support/cases/${req.params.caseId}`);
    },

    async postBlock(req, res) {
        const fallback = req.get('referer') || '/dashboard/messages';
        try {
            const result = await caseUseCases.setUserBlock(req.params.userId, req.body.isBlocked !== 'false', req.user);
            req.flash(result.ok ? 'success_msg' : 'error_msg', result.ok
                ? `Student ${result.value.isBlocked ? 'blocked' : 'unblocked'}.`
                : result.error.message);
        } catch (error) {
            console.error('Block User Error:', error);
            req.flash('error_msg', 'Unable to update this block.');
        }
        res.redirect(fallback);
    },

    async getActionNotice(req, res) {
        try {
            const result = await caseUseCases.getActionNotice(req.params.actionId, req.user);
            if (!result.ok) return res.status(404).render('404', { title: 'Action Not Found', user: req.user });
            res.render('student/cases/action', { title: 'Moderation Action', action: result.value.action, user: req.user });
        } catch (error) {
            console.error('Moderation Action Notice Error:', error);
            res.status(404).render('404', { title: 'Action Not Found', user: req.user });
        }
    },

    async postAppeal(req, res) {
        try {
            const result = await caseUseCases.submitAppeal(req.params.actionId, toAppealCommand(req.body), req.user);
            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                return res.redirect(`/support/actions/${req.params.actionId}`);
            }
            req.flash('success_msg', result.value.duplicate
                ? `This appeal was already submitted as ${result.value.case.reference}.`
                : `Appeal ${result.value.case.reference} was submitted.`);
            return res.redirect(`/support/cases/${result.value.case.id}`);
        } catch (error) {
            console.error('Submit Appeal Error:', error);
            req.flash('error_msg', 'Unable to submit your appeal.');
            return res.redirect(`/support/actions/${req.params.actionId}`);
        }
    },

    async getAdminQueue(req, res) {
        const queue = req.params.queue;
        const filters = {
            status: req.query.status || '',
            priority: req.query.priority || '',
            assignedTo: req.query.assignedTo || '',
            search: String(req.query.search || '').trim()
        };
        try {
            const result = await caseUseCases.listAdminCases(queue, filters, req.user);
            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                return res.redirect('/admin');
            }
            const selectedId = req.query.case || req.params.caseId;
            const selectedCase = selectedId
                ? result.value.cases.find((item) => String(item.id) === String(selectedId)) || null
                : result.value.cases[0] || null;
            res.render('admin/cases/queue', {
                title: queue[0].toUpperCase() + queue.slice(1),
                queue,
                selectedCase,
                ...result.value,
                ...formOptions,
                staffCapabilities: {
                    viewSupport: hasStaffPermission(req.user, STAFF_PERMISSIONS.VIEW_SUPPORT),
                    viewReports: hasStaffPermission(req.user, STAFF_PERMISSIONS.VIEW_REPORTS),
                    reviewAppeals: hasStaffPermission(req.user, STAFF_PERMISSIONS.REVIEW_APPEALS),
                    manageReports: hasStaffPermission(req.user, STAFF_PERMISSIONS.MANAGE_REPORTS),
                    enforceReversible: hasStaffPermission(req.user, STAFF_PERMISSIONS.ENFORCE_REVERSIBLE),
                    enforcePermanent: hasStaffPermission(req.user, STAFF_PERMISSIONS.ENFORCE_PERMANENT)
                },
                user: req.user
            });
        } catch (error) {
            console.error('Admin Case Queue Error:', error);
            req.flash('error_msg', 'Unable to load this case queue.');
            res.redirect('/admin');
        }
    },

    async getModerationHistory(req, res) {
        try {
            const result = await caseUseCases.listModerationHistory(req.query, req.user);
            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                return res.redirect('/admin');
            }
            return res.render('admin/cases/history', {
                title: 'Moderation History',
                ...result.value,
                ...formOptions,
                user: req.user
            });
        } catch (error) {
            console.error('Moderation History Error:', error);
            req.flash('error_msg', 'Unable to load moderation history.');
            return res.redirect('/admin/reports');
        }
    },

    async postAdminReply(req, res) {
        const queue = req.params.queue;
        try {
            const result = await caseUseCases.replyToCase(req.params.caseId, { body: req.body.body, messageKind: req.body.messageKind }, req.user);
            req.flash(result.ok ? 'success_msg' : 'error_msg', result.ok ? 'Reply sent.' : result.error.message);
        } catch (error) {
            console.error('Admin Case Reply Error:', error);
            req.flash('error_msg', 'Unable to send the reply.');
        }
        res.redirect(`${queuePath(queue)}?case=${req.params.caseId}`);
    },

    async postAdminUpdate(req, res) {
        const queue = req.params.queue;
        try {
            const result = await caseUseCases.updateCase(req.params.caseId, toCaseUpdateCommand(req.body), req.user);
            req.flash(result.ok ? 'success_msg' : 'error_msg', result.ok ? 'Case updated.' : result.error.message);
        } catch (error) {
            console.error('Admin Case Update Error:', error);
            req.flash('error_msg', 'Unable to update this case.');
        }
        res.redirect(`${queuePath(queue)}?case=${req.params.caseId}`);
    },

    async postModerationAction(req, res) {
        try {
            const result = await caseUseCases.applyModerationAction(
                req.params.caseId,
                toModerationActionCommand(req.body),
                req.user
            );
            req.flash(result.ok ? 'success_msg' : 'error_msg', result.ok
                ? 'Moderation action recorded and applied.'
                : result.error.message);
        } catch (error) {
            console.error('Moderation Action Error:', error);
            req.flash('error_msg', 'Unable to apply the moderation action.');
        }
        res.redirect(`/admin/reports?case=${req.params.caseId}`);
    },

    async postConvertToReport(req, res) {
        try {
            const result = await caseUseCases.convertSupportToReport(req.params.caseId, {
                reason: req.body.reason,
                immediateDanger: req.body.immediateDanger === 'on',
                internalReason: req.body.internalReason
            }, req.user);
            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                return res.redirect(`/admin/support?case=${req.params.caseId}`);
            }
            req.flash('success_msg', `Linked report ${result.value.case.reference} created without changing the support case.`);
            return res.redirect(`/admin/reports?case=${result.value.case.id}`);
        } catch (error) {
            console.error('Convert Support To Report Error:', error);
            req.flash('error_msg', 'Unable to create a linked report.');
            return res.redirect(`/admin/support?case=${req.params.caseId}`);
        }
    },

    async postAppealDecision(req, res) {
        try {
            const result = await caseUseCases.decideAppeal(
                req.params.caseId,
                toAppealDecisionCommand(req.body),
                req.user
            );
            req.flash(result.ok ? 'success_msg' : 'error_msg', result.ok ? 'Appeal decision recorded.' : result.error.message);
        } catch (error) {
            console.error('Appeal Decision Error:', error);
            req.flash('error_msg', 'Unable to decide this appeal.');
        }
        res.redirect(`/admin/appeals?case=${req.params.caseId}`);
    }
});
