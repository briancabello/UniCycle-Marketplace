import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import session from 'express-session';
import expressLayouts from 'express-ejs-layouts';
import flash from 'connect-flash';

// --- CONFIG & DATABASE ---
import { connectDB } from './config/db.js';

// --- MIDDLEWARE ---
import { globalVariables } from './middleware/global.js';
import { isAuthenticated, isAdmin } from './middleware/auth.js';

// --- ROUTES ---
import { homeRoutes } from './routes/homeRoutes.js';
import { authRoutes } from './routes/authRoutes.js';
import { dashboardRoutes } from './routes/dashboardRoutes.js';
import { listingRoutes } from './routes/listingRoutes.js';
// import { adminRoutes } from './routes/adminRoutes.js'; --- IGNORE ---
import { categoryRoutes } from './routes/categoryRoutes.js';

// --- SETUP ---
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();
const app = express();
const PORT = process.env.PORT || 3000;

// Connect to MongoDB
connectDB();

// --- VIEW ENGINE ---
app.set('view engine', 'ejs');
app.use(expressLayouts);
app.set('layout', 'layouts/main');
app.set('views', path.join(__dirname, 'views'));

// --- STANDARD MIDDLEWARE ---
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// --- SESSION CONFIGURATION ---
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false, // Set to true if using HTTPS
        httpOnly: true,
        maxAge: 1000 * 60 * 60 * 24, // 1 day
    }
}));

// --- FLASH MESSAGES & GLOBALS ---
app.use(flash());
app.use(globalVariables);

// Routes
app.use('/', homeRoutes);
app.use('/', authRoutes);
app.use('/dashboard', isAuthenticated, dashboardRoutes);
app.use('/listings', listingRoutes);
// app.use('/admin', isAuthenticated, isAdmin, adminRoutes);
app.use('/categories', categoryRoutes);

// --- 404 Handler ---
app.use((req, res, next) => {
    res.status(404).render('404', {
        title: 'Page Not Found',
        userId: req.session.userId || null
    });
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});