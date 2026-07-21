import express from 'express';
import expressLayouts from 'express-ejs-layouts';
import path from 'path';
import session from 'express-session';
import { fileURLToPath } from 'url';
import { createContainer } from '../../../composition/container.js';
import { mysqlSessionStore } from '../../../infrastructure/session/mysqlSessionStore.js';
import { flash } from '../middleware/flashMiddleware.js';
import { dateHelpers, globalVariables } from '../middleware/globalMiddleware.js';
import {
    normalizeLucideIconName,
    renderLucideIcon
} from '../view-helpers/lucideIcons.js';
import { listingUrl } from '../view-helpers/listingUrls.js';
import { isCampusEmailAddress } from '../../../domain/users/userRules.js';
import { getAvatarPresentation } from '../../../shared/avatar.js';
import { enforceSameOriginWrites } from '../middleware/securityMiddleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.join(__dirname, '../../../../');

export const createExpressApp = () => {
    const app = express();
    const container = createContainer();
    const isProduction = process.env.NODE_ENV === 'production';
    const sessionSecret = process.env.SESSION_SECRET;

    if (isProduction && !sessionSecret) {
        throw new Error('SESSION_SECRET is required in production.');
    }

    app.set('trust proxy', 1);
    app.set('view engine', 'ejs');
    app.use(expressLayouts);
    app.set('layout', 'layouts/main');
    app.set('views', path.join(projectRoot, 'views'));
    Object.assign(app.locals, {
        success_msg: [],
        error_msg: [],
        error: [],
        formData: {},
        caseSubmissionKey: '',
        states: [],
        userId: null,
        userName: null,
        userRole: null,
        accountStatus: null,
        user: null,
        headerNotifications: [],
        notificationUnreadCount: 0,
        conditions: ['New', 'Like New', 'Good', 'Fair', 'Poor'],
        lucideIcon: renderLucideIcon,
        lucideIconName: normalizeLucideIconName,
        listingUrl,
        isCampusEmailAddress,
        avatarPresentation: getAvatarPresentation,
        formatDate: (date) => date ? new Date(date).toLocaleDateString() : 'N/A',
        formatDateTime: (date) => date ? new Date(date).toLocaleString() : 'N/A',
        timeAgo: () => 'Unknown'
    });

    app.use(express.static(path.join(projectRoot, 'public')));
    // Self-hosted vendor assets (Bootstrap + Bootstrap Icons) served from the
    // pinned npm packages instead of a CDN. The icons CSS resolves its font
    // files via a relative "fonts/" path, so the whole font dir is mounted.
    app.use('/vendor/bootstrap', express.static(path.join(projectRoot, 'node_modules/bootstrap/dist')));
    app.use('/vendor/bootstrap-icons', express.static(path.join(projectRoot, 'node_modules/bootstrap-icons/font')));
    app.use('/vendor/vue', express.static(path.join(projectRoot, 'node_modules/vue/dist')));
    app.use(express.urlencoded({ extended: true }));
    app.use(express.json());

    app.use(session({
        store: mysqlSessionStore,
        secret: sessionSecret || 'unicycle-dev-secret-change-in-production',
        resave: false,
        saveUninitialized: false,
        cookie: {
            secure: isProduction,
            httpOnly: true,
            sameSite: 'lax',
            maxAge: 1000 * 60 * 60 * 24
        }
    }));

    app.use(flash);
    app.use(container.authMiddleware.attachUser);
    app.use(globalVariables);
    app.use(dateHelpers);
    app.use(enforceSameOriginWrites);

    // Never let the browser cache dynamic HTML. Without this, after a
    // POST->redirect->GET the browser can serve a stale cached form page and
    // skip the flash-rendered response (validation + preserved input only appear
    // on a hard refresh). Static assets above are already served and unaffected.
    app.use((req, res, next) => {
        res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
        res.set('Pragma', 'no-cache');
        res.set('Expires', '0');
        next();
    });

    app.use('/', container.routes.homeRoutes);
    app.use('/', container.routes.authRoutes);
    app.use('/', container.routes.caseRoutes);
    app.use('/dashboard', container.authMiddleware.isAuthenticated, container.routes.dashboardRoutes);
    app.use('/listings', container.routes.listingRoutes);
    app.use('/', container.routes.messageRoutes);
    app.use('/notifications', container.authMiddleware.isAuthenticated, container.routes.notificationRoutes);
    app.use('/admin', container.routes.adminRoutes);
    app.use('/categories', container.routes.categoryRoutes);
    app.use('/profile', container.routes.profileRoutes);

    app.get('/my-listings', container.authMiddleware.isAuthenticated, (req, res) => {
        res.redirect('/listings/my-listings');
    });

    app.use((req, res) => {
        res.status(404).render('404', {
            title: 'Page Not Found',
            user: req.user || null
        });
    });

    app.use((err, req, res, next) => {
        console.error('Server Error:', err);
        res.status(500).render('500', {
            title: 'Server Error',
            user: req.user || null,
            error: process.env.NODE_ENV === 'development' ? err : null
        });
    });

    return app;
};
