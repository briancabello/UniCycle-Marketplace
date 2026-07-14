import { ACCOUNT_STATUSES, hasStaffPermission } from '../../../domain/users/userRules.js';
import { clearSessionUser } from '../session/currentUser.js';

export const createAuthMiddleware = ({
    userRepository,
    caseRepository = null,
    messagingRepository = null,
    marketplaceReadRepository = null,
    notificationUseCases = null
}) => {
    const isAuthenticated = async (req, res, next) => {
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

        if (caseRepository) {
            try {
                const restriction = await caseRepository.findLatestActiveAccountRestriction(req.user.id);
                if (restriction) {
                    req.activeModerationRestriction = restriction;
                    res.locals.activeModerationRestriction = restriction;
                    const allowed = ['/support', '/notifications', '/logout']
                        .some((prefix) => req.path === prefix || req.path.startsWith(`${prefix}/`));
                    if (!allowed) {
                        req.flash('error_msg', 'Your marketplace access is restricted. Review the action notice or submit an appeal.');
                        return res.redirect(`/support/actions/${restriction.id}`);
                    }
                }
            } catch (error) {
                return next(error);
            }
        }

        return next();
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

    const requireStaffPermission = (permission) => (req, res, next) => {
        if (!req.session.userId || !req.user) {
            req.session.returnTo = req.originalUrl;
            return res.redirect('/login');
        }

        if (!hasStaffPermission(req.user, permission)) {
            req.flash('error_msg', 'You do not have permission to access that staff workspace.');
            return res.redirect('/dashboard');
        }

        return next();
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
                    const [unreadMessages, supportAttentionCount] = await Promise.all([
                        messagingRepository.countUnreadForUser(req.session.userId),
                        caseRepository ? caseRepository.countNeedsStudentAttention(req.session.userId) : 0
                    ]);
                    res.locals.unreadMessages = unreadMessages;
                    res.locals.supportAttentionCount = supportAttentionCount;
                }

                if (notificationUseCases) {
                    const notificationResult = await notificationUseCases.getHeaderNotifications(req.session.userId);
                    if (notificationResult.ok) {
                        res.locals.headerNotifications = notificationResult.value.notifications;
                        res.locals.notificationUnreadCount = notificationResult.value.unreadCount;
                    }
                }

                if (marketplaceReadRepository && req.session.userRole === 'admin') {
                    const [pendingListings, pendingCategories, openCaseCounts, newSupportThisWeek] = await Promise.all([
                        marketplaceReadRepository.countPendingListings(),
                        marketplaceReadRepository.countPendingCategories(),
                        caseRepository ? caseRepository.countOpenByType() : {},
                        caseRepository ? caseRepository.countCreatedSince(7) : 0
                    ]);
                    res.locals.pendingListingsCount = pendingListings;
                    res.locals.pendingCategoriesCount = pendingCategories;
                    res.locals.pendingApprovalsCount = pendingListings + pendingCategories;
                    res.locals.unresolvedSupportCount = (openCaseCounts.support || 0) +
                        (openCaseCounts.technical_issue || 0) + (openCaseCounts.feedback || 0);
                    res.locals.openReportsCount = openCaseCounts.report || 0;
                    res.locals.openAppealsCount = openCaseCounts.appeal || 0;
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
        requireStaffPermission,
        attachUser
    };
};
