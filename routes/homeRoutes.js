import express from 'express';
import { getHome } from '../controllers/homeController.js';

export const homeRoutes = express.Router();

homeRoutes.get('/', getHome);