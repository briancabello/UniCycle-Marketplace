import express from 'express';
import {
    getRegister,
    registerUser,
    getLogin,
    loginUser,
    getForgotPassword,
    postForgotPassword,
    logoutUser
} from '../controllers/authController.js';

export const authRoutes = express.Router();

// --- Registration ---
authRoutes.get('/register', getRegister);
authRoutes.post('/register', registerUser);

// --- Login ---
authRoutes.get('/login', getLogin);
authRoutes.post('/login', loginUser);

// --- Forgot Password ---
authRoutes.get('/forgot-password', getForgotPassword);
authRoutes.post('/forgot-password', postForgotPassword);

// --- Logout ---
authRoutes.get('/logout', logoutUser);
