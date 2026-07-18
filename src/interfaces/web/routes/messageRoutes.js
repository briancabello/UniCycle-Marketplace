import express from 'express';

export const createMessageRoutes = ({ messageController, authMiddleware }) => {
    const router = express.Router();
    const limitPublicContact = (req, res, next) => {
        const now = Date.now();
        const oneHourAgo = now - (60 * 60 * 1000);
        const recent = (req.session.publicContactSubmissionTimes || [])
            .filter((timestamp) => timestamp > oneHourAgo);
        if (recent.length >= 3) {
            req.flash('error_msg', 'You have sent several inquiries recently. Please wait before trying again.');
            req.flash('formData', req.body);
            return res.redirect('/contact');
        }
        req.session.publicContactSubmissionTimes = [...recent, now];
        return next();
    };

    router.get('/contact', (req, res, next) => {
        // Logged-in students get the tracked case flow instead of the
        // anonymous one-way form.
        if (req.session.userId && req.session.userRole === 'student') {
            return res.redirect('/support/contact');
        }
        return next();
    }, messageController.getContact);
    router.post('/contact', limitPublicContact, messageController.postContact);

    router.get(
        '/dashboard/messages',
        authMiddleware.isAuthenticated,
        authMiddleware.isStudent,
        messageController.getStudentMessages
    );
    router.get(
        '/dashboard/messages/start/:listingId',
        authMiddleware.isAuthenticated,
        authMiddleware.isStudent,
        messageController.openListingThread
    );
    router.post(
        '/dashboard/messages/start/:listingId',
        authMiddleware.isAuthenticated,
        authMiddleware.isStudent,
        messageController.openListingThread
    );
    router.post(
        '/dashboard/messages/:threadId/remove',
        authMiddleware.isAuthenticated,
        authMiddleware.isStudent,
        messageController.postRemoveThread
    );
    router.post(
        '/dashboard/messages/:threadId/unread',
        authMiddleware.isAuthenticated,
        authMiddleware.isStudent,
        messageController.postMarkThreadUnread
    );
    router.post(
        '/dashboard/messages/:threadId/pin',
        authMiddleware.isAuthenticated,
        authMiddleware.isStudent,
        messageController.postSetThreadPinned
    );
    router.post(
        '/dashboard/messages/:threadId',
        authMiddleware.isAuthenticated,
        authMiddleware.isStudent,
        messageController.postSendMessage
    );

    return router;
};
