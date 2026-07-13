import express from 'express';

export const createMessageRoutes = ({ messageController, authMiddleware }) => {
    const router = express.Router();

    router.get('/contact', messageController.getContact);
    router.post('/contact', messageController.postContact);

    router.post(
        '/listings/:listingId/report',
        authMiddleware.isAuthenticated,
        authMiddleware.isStudent,
        messageController.postReportListing
    );

    router.get(
        '/dashboard/support',
        authMiddleware.isAuthenticated,
        authMiddleware.isStudent,
        messageController.getMySupport
    );
    router.post(
        '/dashboard/support/:id/reply',
        authMiddleware.isAuthenticated,
        authMiddleware.isStudent,
        messageController.postMySupportReply
    );
    router.post(
        '/admin/support/:id/reply',
        authMiddleware.isAuthenticated,
        authMiddleware.isAdmin,
        messageController.postAdminSupportReply
    );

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
        '/dashboard/messages/:threadId/report',
        authMiddleware.isAuthenticated,
        authMiddleware.isStudent,
        messageController.postReportThread
    );
    router.post(
        '/dashboard/messages/:threadId',
        authMiddleware.isAuthenticated,
        authMiddleware.isStudent,
        messageController.postSendMessage
    );

    router.get(
        '/admin/support',
        authMiddleware.isAuthenticated,
        authMiddleware.isAdmin,
        messageController.getAdminSupport
    );
    router.post(
        '/admin/support/:id',
        authMiddleware.isAuthenticated,
        authMiddleware.isAdmin,
        messageController.postUpdateInquiry
    );

    return router;
};
