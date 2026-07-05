import express from 'express';

export const createHomeRoutes = ({ homeController }) => {
    const router = express.Router();

    router.get('/', homeController.getHome);

    return router;
};
