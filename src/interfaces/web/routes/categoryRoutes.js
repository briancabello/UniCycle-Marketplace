import express from 'express';
import { STAFF_PERMISSIONS } from '../../../domain/users/userRules.js';

export const createCategoryRoutes = ({ categoryController, authMiddleware }) => {
    const router = express.Router();
    const moderateMarketplace = authMiddleware.requireStaffPermission(STAFF_PERMISSIONS.ENFORCE_REVERSIBLE);

    router.use(authMiddleware.isAuthenticated);

    router.get('/', categoryController.getIndex);
    router.get('/create', categoryController.getCreate);
    router.post('/create', categoryController.postCreate);
    router.get('/edit/:id', categoryController.getEdit);
    router.post('/edit/:id', categoryController.postEdit);
    router.post('/delete/:id', authMiddleware.isAdmin, moderateMarketplace, categoryController.deleteCategory);
    router.post('/status/:id', authMiddleware.isAdmin, moderateMarketplace, categoryController.updateStatus);
    router.post('/approve/:id', authMiddleware.isAdmin, moderateMarketplace, categoryController.approvePendingChanges);
    router.post('/reject/:id', authMiddleware.isAdmin, moderateMarketplace, categoryController.rejectPendingChanges);
    router.get('/:id', categoryController.getDetails);

    return router;
};
