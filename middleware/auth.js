export const isAuthenticated = (req, res, next) => {
    if (req.session.userId) {
        return next();
    }
    req.flash('error_msg', 'Please log in to view that resource.');
    res.redirect('/login');
};

export const isStudent = (req, res, next) => {
    if (req.session.userRole === 'student') {
        return next();
    }
    req.flash('error_msg', 'Only students can sell items.');
    res.redirect('/dashboard');
};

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