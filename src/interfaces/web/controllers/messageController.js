import {
    toInquiryCommand,
    toMessageCommand,
    toThreadReportCommand,
    toSupportUpdateCommand
} from '../commands/messageCommandMapper.js';
import { getCurrentUser, preserveSafeFormData } from '../session/currentUser.js';

export const createMessageController = ({ messagingUseCases }) => ({
    getContact(req, res) {
        res.render('public/contact', {
            title: 'Contact',
            publicPage: 'contact',
            formData: res.locals.formData || {
                email: req.user?.email || ''
            },
            user: req.user || null
        });
    },

    async postContact(req, res) {
        try {
            const result = await messagingUseCases.submitInquiry(
                toInquiryCommand(req.body, getCurrentUser(req), req.user)
            );

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                preserveSafeFormData(req);
                return res.redirect('/contact');
            }

            req.flash('success_msg', 'Thanks for reaching out, our team will get back to you soon.');
            res.redirect('/contact');
        } catch (error) {
            console.error('Contact Inquiry Error:', error);
            req.flash('error_msg', 'Error sending your message. Please try again.');
            preserveSafeFormData(req);
            res.redirect('/contact');
        }
    },

    async openListingThread(req, res) {
        try {
            const result = await messagingUseCases.startListingThread(req.params.listingId, getCurrentUser(req));

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                return res.redirect(`/listings/${req.params.listingId}`);
            }

            res.redirect(`/dashboard/messages?thread=${result.value.thread.id}`);
        } catch (error) {
            console.error('Start Message Thread Error:', error);
            req.flash('error_msg', 'Error opening the message thread.');
            res.redirect(`/listings/${req.params.listingId}`);
        }
    },

    async getStudentMessages(req, res) {
        try {
            const result = await messagingUseCases.getStudentInbox(getCurrentUser(req), req.query.thread || null);

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                return res.redirect('/dashboard/messages');
            }

            res.locals.unreadMessages = result.value.messageUnreadCount;
            res.locals.notificationUnreadCount = result.value.notificationUnreadCount;
            res.render('student/messages/index', {
                title: 'Messages',
                threads: result.value.threads,
                activeThread: result.value.activeThread,
                messages: result.value.messages,
                user: getCurrentUser(req)
            });
        } catch (error) {
            console.error('Student Messages Error:', error);
            req.flash('error_msg', 'Error loading messages.');
            res.redirect('/dashboard');
        }
    },

    async postSendMessage(req, res) {
        const wantsJson = req.get('accept')?.includes('application/json');

        try {
            const result = await messagingUseCases.sendMessage(
                req.params.threadId,
                toMessageCommand(req.body),
                getCurrentUser(req)
            );

            if (!result.ok) {
                if (wantsJson) {
                    return res.status(400).json({ ok: false, message: result.error.message });
                }
                req.flash('error_msg', result.error.message);
            }

            if (wantsJson) {
                return res.status(201).json({ ok: true, message: result.value.message });
            }

            res.redirect(`/dashboard/messages?thread=${req.params.threadId}`);
        } catch (error) {
            console.error('Send Message Error:', error);
            if (wantsJson) {
                return res.status(500).json({ ok: false, message: 'Error sending message.' });
            }
            req.flash('error_msg', 'Error sending message.');
            res.redirect(`/dashboard/messages?thread=${req.params.threadId}`);
        }
    },

    async postRemoveThread(req, res) {
        try {
            const result = await messagingUseCases.removeThreadFromInbox(
                req.params.threadId,
                getCurrentUser(req)
            );

            req.flash(
                result.ok ? 'success_msg' : 'error_msg',
                result.ok ? 'Conversation removed from your inbox.' : result.error.message
            );
        } catch (error) {
            console.error('Remove Message Thread Error:', error);
            req.flash('error_msg', 'Error removing the conversation from your inbox.');
        }

        res.redirect('/dashboard/messages');
    },

    async postMarkThreadUnread(req, res) {
        try {
            const result = await messagingUseCases.markThreadUnread(req.params.threadId, getCurrentUser(req));
            const wantsJson = req.get('accept')?.includes('application/json');

            if (wantsJson) {
                return res.status(result.ok ? 200 : 400).json(result.ok
                    ? { ok: true, ...result.value }
                    : { ok: false, message: result.error.message });
            }

            req.flash(
                result.ok ? 'success_msg' : 'error_msg',
                result.ok ? 'Conversation marked as unread.' : result.error.message
            );
        } catch (error) {
            console.error('Mark Message Thread Unread Error:', error);
            if (req.get('accept')?.includes('application/json')) {
                return res.status(500).json({ ok: false, message: 'Error marking the conversation as unread.' });
            }
            req.flash('error_msg', 'Error marking the conversation as unread.');
        }

        res.redirect('/dashboard/messages');
    },

    async postSetThreadPinned(req, res) {
        try {
            const isPinned = req.body.isPinned === 'true';
            const result = await messagingUseCases.setThreadPinned(
                req.params.threadId,
                isPinned,
                getCurrentUser(req)
            );

            req.flash(
                result.ok ? 'success_msg' : 'error_msg',
                result.ok ? `Conversation ${isPinned ? 'pinned' : 'unpinned'}.` : result.error.message
            );
        } catch (error) {
            console.error('Pin Message Thread Error:', error);
            req.flash('error_msg', 'Error updating the pinned conversation.');
        }

        res.redirect(`/dashboard/messages?thread=${req.params.threadId}`);
    },

    async postReportThread(req, res) {
        try {
            const result = await messagingUseCases.reportThread(
                req.params.threadId,
                toThreadReportCommand(req.body, req.user),
                { ...getCurrentUser(req), name: req.user ? `${req.user.firstName} ${req.user.lastName}` : null }
            );

            req.flash(
                result.ok ? 'success_msg' : 'error_msg',
                result.ok
                    ? 'Thanks for the report — our admins will review this conversation shortly.'
                    : result.error.message
            );
        } catch (error) {
            console.error('Report Message Thread Error:', error);
            req.flash('error_msg', 'Error reporting the conversation.');
        }

        res.redirect(`/dashboard/messages?thread=${req.params.threadId}`);
    },

    async postReportListing(req, res) {
        const backTo = req.get('referer') || '/listings';
        try {
            const result = await messagingUseCases.submitListingReport(
                req.params.listingId,
                { message: req.body.message },
                req.user
            );
            req.flash(result.ok ? 'success_msg' : 'error_msg',
                result.ok ? 'Report submitted. Our admins will review it.' : result.error.message);
        } catch (error) {
            console.error('Report Listing Error:', error);
            req.flash('error_msg', 'Unable to submit the report. Please try again.');
        }
        res.redirect(backTo);
    },

    async getMySupport(req, res) {
        try {
            const result = await messagingUseCases.getMySupportRequests(req.user);
            res.render('student/support', {
                title: 'My Support Requests',
                inquiries: result.value.inquiries,
                user: req.user
            });
        } catch (error) {
            console.error('My Support Error:', error);
            req.flash('error_msg', 'Error loading your support requests.');
            res.redirect('/dashboard');
        }
    },

    async postMySupportReply(req, res) {
        try {
            const result = await messagingUseCases.addSupportReply(
                req.params.id,
                { body: req.body.body },
                req.user
            );
            if (!result.ok) req.flash('error_msg', result.error.message);
        } catch (error) {
            console.error('Support Reply Error:', error);
            req.flash('error_msg', 'Unable to send your reply. Please try again.');
        }
        res.redirect(`/dashboard/support#inquiry-${req.params.id}`);
    },

    async postAdminSupportReply(req, res) {
        try {
            const result = await messagingUseCases.addSupportReply(
                req.params.id,
                { body: req.body.body },
                req.user
            );
            if (!result.ok) req.flash('error_msg', result.error.message);
        } catch (error) {
            console.error('Admin Support Reply Error:', error);
            req.flash('error_msg', 'Unable to send the reply. Please try again.');
        }
        res.redirect(`/admin/support#inquiry-${req.params.id}`);
    },

    async getAdminSupport(req, res) {
        try {
            const filters = {
                status: req.query.status || '',
                search: req.query.search ? req.query.search.trim() : ''
            };
            const result = await messagingUseCases.listSupportInquiries(filters);

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                return res.redirect('/admin/support');
            }

            res.render('admin/messages/support', {
                title: 'Support',
                inquiries: result.value.inquiries,
                filters: result.value.filters,
                statusCounts: result.value.statusCounts,
                user: getCurrentUser(req)
            });
        } catch (error) {
            console.error('Admin Support Error:', error);
            req.flash('error_msg', 'Error loading support inquiries.');
            res.redirect('/dashboard');
        }
    },

    async postUpdateInquiry(req, res) {
        try {
            const result = await messagingUseCases.updateInquiry(
                req.params.id,
                toSupportUpdateCommand(req.body),
                getCurrentUser(req)
            );

            req.flash(
                result.ok ? 'success_msg' : 'error_msg',
                result.ok ? 'Inquiry updated.' : result.error.message
            );
        } catch (error) {
            console.error('Update Inquiry Error:', error);
            req.flash('error_msg', 'Error updating inquiry.');
        }

        res.redirect('/admin/support');
    }
});
