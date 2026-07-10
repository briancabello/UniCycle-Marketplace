import { getCurrentUser } from '../session/currentUser.js';

const REDIRECT_BASE_URL = 'http://unicycle.local';

export const isSafeNotificationRedirect = (target) => {
    if (typeof target !== 'string' || !target.startsWith('/')) {
        return false;
    }

    try {
        return new URL(target, REDIRECT_BASE_URL).origin === REDIRECT_BASE_URL;
    } catch {
        return false;
    }
};

const redirectBack = (req, res) => {
    const fallback = '/notifications';
    const target = req.body.redirectTo || req.get('referer') || fallback;
    res.redirect(isSafeNotificationRedirect(target) ? target : fallback);
};

export const createNotificationController = ({ notificationUseCases }) => ({
    async getIndex(req, res) {
        try {
            const result = await notificationUseCases.listNotifications(req.session.userId, req.query.page);

            res.render('notifications/index', {
                title: 'Notifications',
                notifications: result.value.notifications,
                pagination: result.value.pagination,
                user: getCurrentUser(req)
            });
        } catch (error) {
            console.error('Notifications Index Error:', error);
            req.flash('error_msg', 'Error loading notifications.');
            res.redirect('/dashboard');
        }
    },

    async markRead(req, res) {
        try {
            const result = await notificationUseCases.markRead(req.params.id, req.session.userId);
            if (!result.ok) {
                req.flash('error_msg', result.error.message);
            }
        } catch (error) {
            console.error('Notification Mark Read Error:', error);
            req.flash('error_msg', 'Error updating notification.');
        }

        redirectBack(req, res);
    },

    async markAllRead(req, res) {
        try {
            await notificationUseCases.markAllRead(req.session.userId);
        } catch (error) {
            console.error('Notification Mark All Read Error:', error);
            req.flash('error_msg', 'Error updating notifications.');
        }

        redirectBack(req, res);
    },

    async deleteNotification(req, res) {
        try {
            const result = await notificationUseCases.deleteNotification(req.params.id, req.session.userId);
            if (!result.ok) {
                req.flash('error_msg', result.error.message);
            }
        } catch (error) {
            console.error('Notification Delete Error:', error);
            req.flash('error_msg', 'Error deleting notification.');
        }

        redirectBack(req, res);
    }
});
