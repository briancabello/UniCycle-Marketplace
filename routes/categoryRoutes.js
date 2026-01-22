import express from 'express';
import {
    getIndex,
    getDetails,
    getCreate,
    postCreate,
    getEdit,
    postEdit,
    deleteCategory,
    updateStatus
} from '../controllers/categoryController.js';
import { isAuthenticated, isAdmin } from '../middleware/auth.js';

export const categoryRoutes = express.Router();

categoryRoutes.use(isAuthenticated);

categoryRoutes.get('/', getIndex);

categoryRoutes.get('/create', getCreate);
categoryRoutes.post('/create', postCreate);

categoryRoutes.get('/edit/:id', getEdit);
categoryRoutes.post('/edit/:id', postEdit);

categoryRoutes.post('/delete/:id', isAdmin, deleteCategory);
categoryRoutes.post('/status/:id', isAdmin, updateStatus);

categoryRoutes.get('/:id', getDetails);