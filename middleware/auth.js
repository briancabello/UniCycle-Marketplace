/**
 * Helper: Clear logged-in user data from the session
 */
const clearSessionUser = (req) => {
    req.session.userId = null;
    req.session.userName = null;
    req.session.userRole = null;
    req.session.accountStatus = null;
};

/**
 * Middleware: Check if user is authenticated
 */
export const isAuthenticated = (req, res, next) => {
    if (req.session.userId) {
        if (!req.user) {
            clearSessionUser(req);
            req.flash('error_msg', 'Please log in to view that resource.');
            return res.redirect('/login');
        }

        if (req.user.accountStatus !== 'Active') {
            const message = req.user.accountStatus === 'Blocked'
                ? 'Your account is blocked. Please contact an administrator.'
                : 'This account is deactivated. Please contact an administrator.';

            clearSessionUser(req);
            req.flash('error_msg', message);
            return res.redirect('/login');
        }

        return next();
    }
    req.flash('error_msg', 'Please log in to view that resource.');
    res.redirect('/login');
};

/**
 * Middleware: Check if user is a student
 */
export const isStudent = (req, res, next) => {
    if (!req.session.userId) {
        req.flash('error_msg', 'Please log in to view that resource.');
        return res.redirect('/login');
    }
    if (req.session.userRole === 'student') {
        return next();
    }
    req.flash('error_msg', 'Only students can perform this action.');
    res.redirect('/dashboard');
};

/**
 * Middleware: Check if user is an admin
 */
export const isAdmin = (req, res, next) => {
    if (!req.session.userId) {
        return res.redirect('/login');
    }

    if (req.session.userRole !== 'admin') {
        req.flash('error_msg', 'Access denied. Admins only.');
        return res.redirect('/dashboard');
    }

    next();
};

/**
 * Middleware: Check if user owns a resource
 * Usage: isOwner('listing') or isOwner('category')
 */
export const isOwner = (resourceType) => {
    return async (req, res, next) => {
        try {
            const resourceId = req.params.id;
            let resource;

            if (resourceType === 'listing') {
                const { listingRepository } = await import('../repositories/listingRepository.js');
                resource = await listingRepository.findById(resourceId);
            }

            if (resourceType === 'category') {
                const { categoryRepository } = await import('../repositories/categoryRepository.js');
                resource = await categoryRepository.findById(resourceId);
            }

            if (!resource) {
                req.flash('error_msg', 'Resource not found.');
                return res.redirect('/dashboard');
            }

            const ownerId = resource.ownerId?.toString()
                || resource.createdBy?._id?.toString()
                || resource.createdBy?.id?.toString();
            const currentUserId = req.session.userId?.toString();

            // Allow if user is owner OR admin
            if (ownerId === currentUserId || req.session.userRole === 'admin') {
                req.resource = resource; // Attach resource for later use
                return next();
            }

            req.flash('error_msg', 'You do not have permission to modify this resource.');
            res.redirect('/dashboard');

        } catch (error) {
            console.error('isOwner Middleware Error:', error);
            req.flash('error_msg', 'An error occurred.');
            res.redirect('/dashboard');
        }
    };
};

/**
 * Middleware: Attach user object to request if logged in
 */
export const attachUser = async (req, res, next) => {
    if (req.session.userId) {
        try {
            const { userRepository } = await import('../repositories/userRepository.js');
            const user = await userRepository.findById(req.session.userId);
            if (user) {
                req.user = user;
                req.session.accountStatus = user.accountStatus;
            }
        } catch (error) {
            console.error('attachUser Error:', error);
        }
    }
    next();
};
