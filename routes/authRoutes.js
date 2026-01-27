import express from 'express';
import {
    getRegister,
    registerUser,
    getLogin,
    loginUser,
    logoutUser
} from '../controllers/authController.js';

export const authRoutes = express.Router();

// --- Registration ---
authRoutes.get('/register', getRegister);
authRoutes.post('/register', registerUser);

// --- Login ---
authRoutes.get('/login', getLogin);
authRoutes.post('/login', loginUser);

// --- Logout ---
authRoutes.get('/logout', logoutUser);
