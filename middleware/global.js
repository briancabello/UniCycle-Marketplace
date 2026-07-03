import { normalizeLucideIconName, renderLucideIcon } from '../utils/lucideIcons.js';

/**
 * Global Variables Middleware
 * Makes common variables available to all views
 */
export const globalVariables = (req, res, next) => {
    // Flash Messages
    res.locals.success_msg = req.flash('success_msg');
    res.locals.error_msg = req.flash('error_msg');
    res.locals.error = req.flash('error');

    // Form Data (for repopulating on validation errors)
    const savedData = req.flash('formData');
    res.locals.formData = savedData.length > 0 ? savedData[0] : {};

    // US States List (for address forms)
    res.locals.states = [
        "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA",
        "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD",
        "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ",
        "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC",
        "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY"
    ];

    // User Session Data
    res.locals.userId = req.session.userId || null;
    res.locals.userName = req.session.userName || null;
    res.locals.userRole = req.session.userRole || null;
    res.locals.accountStatus = req.session.accountStatus || null;

    // User object if available
    res.locals.user = req.user || (req.session.userId ? {
        _id: req.session.userId,
        role: req.session.userRole,
        accountStatus: req.session.accountStatus,
        name: req.session.userName
    } : null);

    // Item Conditions List
    res.locals.conditions = ['New', 'Like New', 'Good', 'Fair', 'Poor'];

    // Lucide SVG helper for category icons
    res.locals.lucideIcon = renderLucideIcon;
    res.locals.lucideIconName = normalizeLucideIconName;

    next();
};

/**
 * Date Formatting Helper
 * Makes formatDate function available to all views
 */
export const dateHelpers = (req, res, next) => {
    res.locals.formatDate = (date) => {
        if (!date) return 'N/A';
        return new Date(date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    res.locals.formatDateTime = (date) => {
        if (!date) return 'N/A';
        return new Date(date).toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    res.locals.timeAgo = (date) => {
        if (!date) return 'Unknown';
        const seconds = Math.floor((new Date() - new Date(date)) / 1000);

        const intervals = {
            year: 31536000,
            month: 2592000,
            week: 604800,
            day: 86400,
            hour: 3600,
            minute: 60
        };

        for (const [unit, secondsInUnit] of Object.entries(intervals)) {
            const interval = Math.floor(seconds / secondsInUnit);
            if (interval >= 1) {
                return `${interval} ${unit}${interval > 1 ? 's' : ''} ago`;
            }
        }
        return 'Just now';
    };

    next();
};
