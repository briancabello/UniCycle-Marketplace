import express from 'express';

export const createHomeRoutes = ({ homeController }) => {
    const router = express.Router();

    router.get('/', homeController.getHome);
    router.get('/how-it-works', homeController.getHowItWorks);
    router.get('/support', homeController.getSupportHub);
    router.get('/support/articles', homeController.getSupportArticles);
    router.get('/support/articles/:slug', homeController.getSupportArticle);
    router.get('/support/safety', homeController.getSafetyTips);
    router.get('/safety', homeController.getSafetyTips);
    router.get('/safety-tips', homeController.getSafetyTips);
    router.get('/terms', homeController.getTerms);
    router.get('/privacy', homeController.getPrivacy);
    router.get('/cookies', homeController.getCookies);

    return router;
};
