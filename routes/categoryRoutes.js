import express from 'express';
import {
    getIndex,
    getDetails,
    getCreate,
    postCreate,
    getEdit,
    postEdit,
    deleteCategory,
    updateStatus,
    approvePendingChanges,
    rejectPendingChanges
} from '../controllers/categoryController.js';
import { isAuthenticated, isAdmin } from '../middleware/auth.js';

export const categoryRoutes = express.Router();

// All category routes require authentication
categoryRoutes.use(isAuthenticated);

// --- Public Routes (any authenticated user) ---
categoryRoutes.get('/', getIndex);
categoryRoutes.get('/create', getCreate);
categoryRoutes.post('/create', postCreate);
categoryRoutes.get('/edit/:id', getEdit);
categoryRoutes.post('/edit/:id', postEdit);

// --- Admin Only Routes ---
categoryRoutes.post('/delete/:id', isAdmin, deleteCategory);
categoryRoutes.post('/status/:id', isAdmin, updateStatus);
categoryRoutes.post('/approve/:id', isAdmin, approvePendingChanges);
categoryRoutes.post('/reject/:id', isAdmin, rejectPendingChanges);

// --- Details (must be last to avoid route conflicts) ---
categoryRoutes.get('/:id', getDetails);
