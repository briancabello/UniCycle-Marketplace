import express from 'express';

export const createDashboardRoutes = ({ dashboardController }) => {
    const router = express.Router();

    router.get('/', dashboardController.getDashboard);

    return router;
};
