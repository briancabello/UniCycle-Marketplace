import express from 'express';
import { getIndex, getCreateListing, postCreateListing } from '../controllers/listingController.js';
import { isAuthenticated, isStudent, isAdmin } from '../middleware/auth.js';

export const listingRoutes = express.Router();

listingRoutes.get('/', getIndex);

listingRoutes.get('/create', isAuthenticated, isStudent, getCreateListing);
listingRoutes.post('/create', isAuthenticated, isStudent, postCreateListing);