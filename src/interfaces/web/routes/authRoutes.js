import express from 'express';

export const createAuthRoutes = ({ authController }) => {
    const router = express.Router();

    router.get('/register', authController.getRegister);
    router.post('/register', authController.registerUser);
    router.get('/login', authController.getLogin);
    router.post('/login', authController.loginUser);
    router.get('/forgot-password', authController.getForgotPassword);
    router.post('/forgot-password', authController.postForgotPassword);
    router.get('/reset-password', authController.getResetPassword);
    router.post('/reset-password', authController.postResetPassword);
    router.get('/logout', authController.logoutUser);

    return router;
};
