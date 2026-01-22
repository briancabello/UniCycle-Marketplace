import express from 'express';
import { getDashboard } from '../controllers/dashboardController.js';

export const dashboardRoutes = express.Router();

const ensureAuth = (req, res, next) => {
    if (req.session.userId) return next();
    res.redirect('/login');
};

dashboardRoutes.get('/', ensureAuth, getDashboard);