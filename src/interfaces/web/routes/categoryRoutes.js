import express from 'express';
import { STAFF_PERMISSIONS } from '../../../domain/users/userRules.js';

export const createCategoryRoutes = ({ categoryController, authMiddleware }) => {
    const router = express.Router();
    const manageCategories = [
        authMiddleware.isAuthenticated,
        authMiddleware.isAdmin,
        authMiddleware.requireStaffPermission(STAFF_PERMISSIONS.MANAGE_CATEGORIES)
    ];

    router.get('/', categoryController.getIndex);
    router.get('/create', ...manageCategories, categoryController.getCreate);
    router.post('/create', ...manageCategories, categoryController.postCreate);
    router.get('/edit/:id', ...manageCategories, categoryController.getEdit);
    router.post('/edit/:id', ...manageCategories, categoryController.postEdit);
    router.post('/delete/:id', ...manageCategories, categoryController.deleteCategory);
    router.post('/status/:id', ...manageCategories, categoryController.updateStatus);
    router.post('/approve/:id', ...manageCategories, categoryController.approvePendingChanges);
    router.post('/reject/:id', ...manageCategories, categoryController.rejectPendingChanges);
    router.get('/:id', categoryController.getDetails);

    return router;
};
