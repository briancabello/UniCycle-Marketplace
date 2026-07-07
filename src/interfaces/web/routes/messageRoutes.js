import express from 'express';

export const createMessageRoutes = ({ messageController, authMiddleware }) => {
    const router = express.Router();

    router.get('/contact', messageController.getContact);
    router.post('/contact', messageController.postContact);

    router.get(
        '/dashboard/messages',
        authMiddleware.isAuthenticated,
        authMiddleware.isStudent,
        messageController.getStudentMessages
    );
    router.post(
        '/dashboard/messages/start/:listingId',
        authMiddleware.isAuthenticated,
        authMiddleware.isStudent,
        messageController.postStartThread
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
