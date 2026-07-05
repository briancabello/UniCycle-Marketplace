import express from 'express';

export const createAdminRoutes = ({ adminController, authMiddleware }) => {
    const router = express.Router();

    router.use(authMiddleware.isAuthenticated, authMiddleware.isAdmin);

    router.get('/stats', adminController.getStats);
    router.get('/approvals', adminController.getApprovals);
    router.post('/approve/:id', adminController.approveListing);
    router.post('/reject/:id', adminController.rejectListing);
    router.post('/category/approve/:id', adminController.approveCategory);
    router.post('/category/reject/:id', adminController.rejectCategory);
    router.get('/users', adminController.getUsers);
    router.get('/users/create', adminController.getCreateUser);
    router.post('/users/create', adminController.createUser);
    router.get('/users/:id/edit', adminController.getEditUser);
    router.post('/users/:id/edit', adminController.updateUser);
    router.post('/users/:id/role', adminController.updateUserRole);
    router.post('/users/:id/status', adminController.updateUserAccountStatus);
    router.post('/users/:id/delete', adminController.deleteUser);

    return router;
};
