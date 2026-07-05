import express from 'express';

export const createProfileRoutes = ({ profileController, authMiddleware }) => {
    const router = express.Router();

    router.get('/', authMiddleware.isAuthenticated, profileController.getProfile);
    router.get('/edit', authMiddleware.isAuthenticated, profileController.getEditProfile);
    router.post('/edit', authMiddleware.isAuthenticated, profileController.postEditProfile);
    router.get('/password', authMiddleware.isAuthenticated, profileController.getChangePassword);
    router.post('/password', authMiddleware.isAuthenticated, profileController.postChangePassword);
    router.post('/delete', authMiddleware.isAuthenticated, profileController.deleteAccount);
    router.get('/user/:id', profileController.getPublicProfile);

    return router;
};
