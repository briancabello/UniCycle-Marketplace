import express from 'express';
import {
    getApprovals,
    approveListing,
    rejectListing,
    approveCategory,
    rejectCategory,
    getUsers,
    getCreateUser,
    createUser,
    getEditUser,
    updateUser,
    updateUserRole,
    updateUserAccountStatus,
    deleteUser,
    getStats
} from '../controllers/adminController.js';
import { isAuthenticated, isAdmin } from '../middleware/auth.js';

export const adminRoutes = express.Router();

// All admin routes require authentication + admin role
adminRoutes.use(isAuthenticated, isAdmin);

// --- Dashboard & Stats ---
adminRoutes.get('/stats', getStats);

// --- Approvals ---
adminRoutes.get('/approvals', getApprovals);

// Listing Moderation
adminRoutes.post('/approve/:id', approveListing);
adminRoutes.post('/reject/:id', rejectListing);

// Category Moderation
adminRoutes.post('/category/approve/:id', approveCategory);
adminRoutes.post('/category/reject/:id', rejectCategory);

// --- User Management ---
adminRoutes.get('/users', getUsers);
adminRoutes.get('/users/create', getCreateUser);
adminRoutes.post('/users/create', createUser);
adminRoutes.get('/users/:id/edit', getEditUser);
adminRoutes.post('/users/:id/edit', updateUser);
adminRoutes.post('/users/:id/role', updateUserRole);
adminRoutes.post('/users/:id/status', updateUserAccountStatus);
adminRoutes.post('/users/:id/delete', deleteUser);
