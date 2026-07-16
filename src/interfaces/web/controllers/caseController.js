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
import { expectsJsonResponse } from '../requestPreferences.js';
import { preserveSafeFormData } from '../session/currentUser.js';

const queuePath = (queue) => `/admin/${queue}`;
const renderPartial = (res, view, data) => new Promise((resolve, reject) => {
    res.render(view, { ...data, layout: false }, (error, html) => {
        if (error) return reject(error);
        return resolve(html);
    });
});
const evidenceUploadMessage = (attachment, isAdminRoute) => attachment.storageStatus === 'quarantined'
    ? 'PDF received and quarantined until malware scanning passes.'
    : (isAdminRoute ? 'Private evidence added.' : 'Private evidence uploaded. Awaiting Support confirmation.');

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

    async getReport(req, res) {
        const formData = {
            ...(res.locals.formData || {}),
            targetType: req.query.targetType || res.locals.formData?.targetType || '',
            targetId: req.query.targetId || res.locals.formData?.targetId || '',
            conversationId: req.query.conversationId || res.locals.formData?.conversationId || '',
            context: req.query.context || res.locals.formData?.context || ''
        };
        try {
            const optionsResult = await caseUseCases.getReportOptions(req.user);
            if (!optionsResult.ok) throw new Error(optionsResult.error.message);
            let selectedContext = null;
            if (formData.targetType || formData.targetId) {
                const contextResult = await caseUseCases.getReportContext(formData, req.user);
                if (!contextResult.ok) {
                    req.flash('error_msg', contextResult.error.message);
                    return res.redirect('/support/report');
                }
                selectedContext = contextResult.value;
                formData.targetType = selectedContext.type;
                formData.targetId = selectedContext.id;
                formData.conversationId = selectedContext.conversationId || formData.conversationId;
                formData.context = selectedContext.context || formData.context;
            }
            return res.render('student/cases/report', {
                title: 'Report a Concern',
                formData,
                selectedContext,
                reportOptions: optionsResult.value,
                ...formOptions,
                user: req.user
            });
        } catch (error) {
            console.error('Report Form Error:', error);
            req.flash('error_msg', 'Unable to load the report form.');
            return res.redirect('/support');
        }
    },

    async postReport(req, res) {
        const command = toReportCaseCommand(req.body);
        try {
            const result = [CASE_SUBJECT_TYPES.CONVERSATION, CASE_SUBJECT_TYPES.MESSAGE].includes(command.targetType)
                ? await caseUseCases.submitConversationReport(
                    command.targetType === CASE_SUBJECT_TYPES.MESSAGE ? command.conversationId : command.targetId,
                    {
                        ...command,
                        selectedMessageId: command.targetType === CASE_SUBJECT_TYPES.MESSAGE
                            ? command.targetId
                            : command.selectedMessageId
                    },
                    req.user
                )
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
            let selectedCase = null;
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
            if (!result.ok) {
                req.flash('error_msg', result.error.message);
            } else if (!req.file) {
                req.flash('success_msg', 'Reply sent.');
            } else {
                try {
                    const attachmentResult = await caseUseCases.addAttachment(req.params.caseId, req.file, req.user);
                    if (attachmentResult.ok) {
                        req.flash('success_msg', attachmentResult.value.attachment.storageStatus === 'quarantined'
                            ? 'Reply sent. The attached PDF is quarantined until malware scanning passes.'
                            : 'Reply sent with private evidence.');
                    } else {
                        req.flash('success_msg', 'Reply sent.');
                        req.flash('error_msg', `The evidence file was not added: ${attachmentResult.error.message}`);
                    }
                } catch (attachmentError) {
                    console.error('Case Reply Evidence Upload Error:', attachmentError);
                    req.flash('success_msg', 'Reply sent.');
                    req.flash('error_msg', attachmentError.code === 'INVALID_EVIDENCE_SIGNATURE'
                        ? attachmentError.message
                        : 'The reply was sent, but the evidence file could not be added.');
                }
            }
        } catch (error) {
            console.error('Case Reply Error:', error);
            req.flash('error_msg', 'Unable to send your reply.');
        }
        res.redirect(`/support/cases/${req.params.caseId}`);
    },

    async postAttachment(req, res) {
        const isAdminRoute = req.originalUrl.startsWith('/admin/');
        const wantsJson = expectsJsonResponse(req);
        const redirectTo = isAdminRoute
            ? `/admin/${req.params.queue}?case=${req.params.caseId}`
            : `/support/cases/${req.params.caseId}`;
        try {
            const result = await caseUseCases.addAttachment(req.params.caseId, req.file, req.user);
            if (!result.ok) {
                if (wantsJson) return res.status(400).json({ ok: false, message: result.error.message });
                req.flash('error_msg', result.error.message);
                return res.redirect(redirectTo);
            }

            const attachment = { ...result.value.attachment, receivedAt: null };
            const message = evidenceUploadMessage(attachment, isAdminRoute);
            if (wantsJson) {
                if (isAdminRoute) {
                    return res.status(201).json({ ok: true, message, attachmentId: attachment.id });
                }
                const viewData = {
                    attachment,
                    caseId: req.params.caseId,
                    isEvidenceOpen: true,
                    user: req.user
                };
                const rowHtml = await renderPartial(res, 'student/cases/_evidence-row', viewData);
                const modalHtml = await renderPartial(res, 'student/cases/_evidence-remove-modal', viewData);
                return res.status(201).json({
                    ok: true,
                    message,
                    attachmentId: attachment.id,
                    rowHtml,
                    modalHtml
                });
            }

            req.flash('success_msg', message);
            return res.redirect(redirectTo);
        } catch (error) {
            console.error('Case Evidence Upload Error:', error);
            const message = error.code === 'INVALID_EVIDENCE_SIGNATURE'
                ? error.message
                : 'Unable to upload this evidence file.';
            if (wantsJson) {
                return res.status(error.code === 'INVALID_EVIDENCE_SIGNATURE' ? 400 : 500).json({ ok: false, message });
            }
            req.flash('error_msg', message);
            return res.redirect(redirectTo);
        }
    },

    async postConfirmAttachmentReceipt(req, res) {
        const queue = req.params.queue;
        try {
            const result = await caseUseCases.confirmAttachmentReceipt(
                req.params.caseId,
                req.params.attachmentId,
                req.user
            );
            req.flash(result.ok ? 'success_msg' : 'error_msg', result.ok
                ? (result.value.alreadyConfirmed ? 'Evidence was already approved.' : 'Evidence approved.')
                : result.error.message);
        } catch (error) {
            console.error('Approve Case Evidence Error:', error);
            req.flash('error_msg', 'Unable to approve this evidence.');
        }
        res.redirect(`${queuePath(queue)}?case=${req.params.caseId}`);
    },

    async postDeleteAttachment(req, res) {
        const isAdminRoute = req.originalUrl.startsWith('/admin/');
        const redirectTo = isAdminRoute
            ? `${queuePath(req.params.queue)}?case=${req.params.caseId}`
            : `/support/cases/${req.params.caseId}`;
        try {
            const result = await caseUseCases.deleteAttachment(
                req.params.caseId,
                req.params.attachmentId,
                req.user
            );
            const message = result.ok
                ? (isAdminRoute ? 'Private evidence deleted.' : 'Private evidence removed.')
                : result.error.message;
            if (expectsJsonResponse(req)) {
                return res.status(result.ok ? 200 : 400).json({ ok: result.ok, message });
            }
            req.flash(result.ok ? 'success_msg' : 'error_msg', message);
        } catch (error) {
            console.error('Delete Case Evidence Error:', error);
            const message = 'Unable to delete this private evidence.';
            if (expectsJsonResponse(req)) {
                return res.status(500).json({ ok: false, message });
            }
            req.flash('error_msg', message);
        }
        return res.redirect(redirectTo);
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
            search: String(req.query.search || '').trim(),
            subjectType: req.query.subjectType || '',
            reason: req.query.reason || '',
            dateFrom: req.query.dateFrom || '',
            dateTo: req.query.dateTo || '',
            overdueOnly: req.query.overdueOnly === '1',
            context: req.query.context || '',
            attention: req.query.attention || ''
        };
        try {
            const result = await caseUseCases.listAdminCases(queue, filters, req.user);
            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                return res.redirect('/dashboard');
            }
            const selectedId = req.params.caseId || req.query.case;
            let selectedCase = null;
            if (selectedId) {
                const caseResult = await caseUseCases.getAdminCase(selectedId, req.user);
                if (!caseResult.ok) return res.status(404).render('404', { title: 'Case Not Found', user: req.user });
                selectedCase = caseResult.value.case;
            }
            const query = new URLSearchParams();
            Object.entries(filters).forEach(([key, value]) => {
                if (value) query.set(key, value === true ? '1' : String(value));
            });
            res.render(`admin/cases/${queue}-queue`, {
                title: queue[0].toUpperCase() + queue.slice(1),
                queue,
                selectedCase,
                filterQuery: query.toString(),
                queueBackUrl: `${queuePath(queue)}${query.size ? `?${query}` : ''}`,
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
            res.redirect('/dashboard');
        }
    },

    async getModerationHistory(req, res) {
        try {
            const result = await caseUseCases.listModerationHistory(req.query, req.user);
            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                return res.redirect('/dashboard');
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
