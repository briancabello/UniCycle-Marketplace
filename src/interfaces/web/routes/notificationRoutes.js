import express from 'express';

export const createNotificationRoutes = ({ notificationController, authMiddleware }) => {
    const router = express.Router();

    router.use(authMiddleware.isAuthenticated);

    router.get('/', notificationController.getIndex);
    router.post('/read-all', notificationController.markAllRead);
    router.post('/:id/read', notificationController.markRead);
    router.post('/:id/delete', notificationController.deleteNotification);

    return router;
};
