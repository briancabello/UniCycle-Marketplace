import express from 'express';
import { getDashboard } from '../controllers/dashboardController.js';

export const dashboardRoutes = express.Router();

dashboardRoutes.get('/', getDashboard);
