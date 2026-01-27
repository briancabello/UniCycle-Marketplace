import express from 'express';
import {
    getProfile,
    getEditProfile,
    postEditProfile,
    getChangePassword,
    postChangePassword,
    getPublicProfile
} from '../controllers/profileController.js';
import { isAuthenticated } from '../middleware/auth.js';

export const profileRoutes = express.Router();

// --- Private Routes (own profile) ---
profileRoutes.get('/', isAuthenticated, getProfile);
profileRoutes.get('/edit', isAuthenticated, getEditProfile);
profileRoutes.post('/edit', isAuthenticated, postEditProfile);
profileRoutes.get('/password', isAuthenticated, getChangePassword);
profileRoutes.post('/password', isAuthenticated, postChangePassword);

// --- Public Profile ---
profileRoutes.get('/user/:id', getPublicProfile);
