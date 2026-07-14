import express from 'express';
import { STAFF_PERMISSIONS } from '../../../domain/users/userRules.js';

export const createAdminRoutes = ({ adminController, authMiddleware }) => {
    const router = express.Router();

    router.use(authMiddleware.isAuthenticated, authMiddleware.isAdmin);

    router.get('/stats', adminController.getStats);
    const moderateMarketplace = authMiddleware.requireStaffPermission(STAFF_PERMISSIONS.ENFORCE_REVERSIBLE);
    router.get('/approvals', moderateMarketplace, adminController.getApprovals);
    router.post('/approve/:id', moderateMarketplace, adminController.approveListing);
    router.post('/reject/:id', moderateMarketplace, adminController.rejectListing);
    router.post('/category/approve/:id', moderateMarketplace, adminController.approveCategory);
    router.post('/category/reject/:id', moderateMarketplace, adminController.rejectCategory);
    const manageStaff = authMiddleware.requireStaffPermission(STAFF_PERMISSIONS.MANAGE_STAFF);
    router.get('/users', manageStaff, adminController.getUsers);
    router.get('/users/create', manageStaff, adminController.getCreateUser);
    router.post('/users/create', manageStaff, adminController.createUser);
    router.get('/users/:id/edit', manageStaff, adminController.getEditUser);
    router.post('/users/:id/edit', manageStaff, adminController.updateUser);
    router.post('/users/:id/role', manageStaff, adminController.updateUserRole);
    router.post('/users/:id/status', manageStaff, adminController.updateUserAccountStatus);
    router.post('/users/:id/delete', manageStaff, adminController.deleteUser);

    return router;
};
