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
import { globalVariables, dateHelpers } from './middleware/global.js';
import { isAuthenticated, isAdmin, attachUser } from './middleware/auth.js';

// --- ROUTES ---
import { homeRoutes } from './routes/homeRoutes.js';
import { authRoutes } from './routes/authRoutes.js';
import { dashboardRoutes } from './routes/dashboardRoutes.js';
import { listingRoutes } from './routes/listingRoutes.js';
import { adminRoutes } from './routes/adminRoutes.js';
import { categoryRoutes } from './routes/categoryRoutes.js';
import { profileRoutes } from './routes/profileRoutes.js';

// --- SETUP ---
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();
const app = express();
const PORT = process.env.PORT || 3001;

app.set('trust proxy', 1);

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
const isProduction = process.env.NODE_ENV === 'production';
const isForwarded = process.env.FORWARDED === 'true';

app.use(session({
    secret: process.env.SESSION_SECRET || 'unicycle-dev-secret-change-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: {
        // secure: process.env.NODE_ENV === 'production',
        secure: isProduction || isForwarded,
        httpOnly: true,
        sameSite: 'none',
        maxAge: 1000 * 60 * 60 * 24, // 1 day
    }
}));

// --- FLASH MESSAGES & GLOBALS ---
app.use(flash());
app.use(attachUser);
app.use(globalVariables);
app.use(dateHelpers);

// --- ROUTES ---
app.use('/', homeRoutes);
app.use('/', authRoutes);
app.use('/dashboard', isAuthenticated, dashboardRoutes);
app.use('/listings', listingRoutes);
app.use('/admin', adminRoutes);
app.use('/categories', categoryRoutes);
app.use('/profile', profileRoutes);

// Legacy route redirect
app.get('/my-listings', isAuthenticated, (req, res) => {
    res.redirect('/listings/my-listings');
});

// --- 404 Handler ---
app.use((req, res, next) => {
    res.status(404).render('404', {
        title: 'Page Not Found',
        user: req.user || null
    });
});

// --- Error Handler ---
app.use((err, req, res, next) => {
    console.error('Server Error:', err);
    res.status(500).render('500', {
        title: 'Server Error',
        user: req.user || null,
        error: process.env.NODE_ENV === 'development' ? err : null
    });
});

// --- START SERVER ---
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
