import express from 'express';

export const createCategoryRoutes = ({ categoryController, authMiddleware }) => {
    const router = express.Router();

    router.use(authMiddleware.isAuthenticated);

    router.get('/', categoryController.getIndex);
    router.get('/create', categoryController.getCreate);
    router.post('/create', categoryController.postCreate);
    router.get('/edit/:id', categoryController.getEdit);
    router.post('/edit/:id', categoryController.postEdit);
    router.post('/delete/:id', authMiddleware.isAdmin, categoryController.deleteCategory);
    router.post('/status/:id', authMiddleware.isAdmin, categoryController.updateStatus);
    router.post('/approve/:id', authMiddleware.isAdmin, categoryController.approvePendingChanges);
    router.post('/reject/:id', authMiddleware.isAdmin, categoryController.rejectPendingChanges);
    router.get('/:id', categoryController.getDetails);

    return router;
};
