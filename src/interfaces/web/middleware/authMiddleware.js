import { ACCOUNT_STATUSES } from '../../../domain/users/userRules.js';
import { clearSessionUser } from '../session/currentUser.js';

export const createAuthMiddleware = ({
    userRepository,
    messagingRepository = null,
    marketplaceReadRepository = null,
    notificationUseCases = null
}) => {
    const isAuthenticated = (req, res, next) => {
        if (!req.session.userId) {
            req.session.returnTo = req.originalUrl;
            req.flash('error_msg', 'Please log in to view that resource.');
            return res.redirect('/login');
        }

        if (!req.user) {
            clearSessionUser(req);
            req.session.returnTo = req.originalUrl;
            req.flash('error_msg', 'Please log in to view that resource.');
            return res.redirect('/login');
        }

        if (req.user.accountStatus !== ACCOUNT_STATUSES.ACTIVE) {
            const message = req.user.accountStatus === ACCOUNT_STATUSES.BLOCKED
                ? 'Your account is blocked. Please contact an administrator.'
                : 'This account is deactivated. Please contact an administrator.';

            clearSessionUser(req);
            req.flash('error_msg', message);
            return res.redirect('/login');
        }

        next();
    };

    const isStudent = (req, res, next) => {
        if (!req.session.userId) {
            req.session.returnTo = req.originalUrl;
            req.flash('error_msg', 'Please log in to view that resource.');
            return res.redirect('/login');
        }

        if (req.session.userRole === 'student') {
            return next();
        }

        req.flash('error_msg', 'Only students can perform this action.');
        res.redirect('/dashboard');
    };

    const isAdmin = (req, res, next) => {
        if (!req.session.userId) {
            req.session.returnTo = req.originalUrl;
            return res.redirect('/login');
        }

        if (req.session.userRole !== 'admin') {
            req.flash('error_msg', 'Access denied. Admins only.');
            return res.redirect('/dashboard');
        }

        next();
    };

    const attachUser = async (req, res, next) => {
        if (req.session.userId) {
            try {
                const user = await userRepository.findById(req.session.userId);
                if (user) {
                    req.user = user;
                    req.session.accountStatus = user.accountStatus;
                }

                if (messagingRepository && req.session.userRole === 'student') {
                    res.locals.unreadMessages = await messagingRepository.countUnreadForUser(req.session.userId);
                }

                if (notificationUseCases) {
                    const notificationResult = await notificationUseCases.getHeaderNotifications(req.session.userId);
                    if (notificationResult.ok) {
                        res.locals.headerNotifications = notificationResult.value.notifications;
                        res.locals.notificationUnreadCount = notificationResult.value.unreadCount;
                    }
                }

                if (marketplaceReadRepository && req.session.userRole === 'admin') {
                    const [pendingListings, pendingCategories, unresolvedSupport, newSupportThisWeek] = await Promise.all([
                        marketplaceReadRepository.countPendingListings(),
                        marketplaceReadRepository.countPendingCategories(),
                        messagingRepository ? messagingRepository.countUnresolvedInquiries() : 0,
                        messagingRepository ? messagingRepository.countInquiriesSince(7) : 0
                    ]);
                    res.locals.pendingListingsCount = pendingListings;
                    res.locals.pendingCategoriesCount = pendingCategories;
                    res.locals.pendingApprovalsCount = pendingListings + pendingCategories;
                    res.locals.unresolvedSupportCount = unresolvedSupport;
                    res.locals.newSupportThisWeek = newSupportThisWeek;
                }
            } catch (error) {
                console.error('attachUser Error:', error);
            }
        }
        next();
    };

    return {
        isAuthenticated,
        isStudent,
        isAdmin,
        attachUser
    };
};
