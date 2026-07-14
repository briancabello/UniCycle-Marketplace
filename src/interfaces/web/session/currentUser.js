import { DEFAULT_AVATAR_PATH, hasCustomAvatar } from '../../../shared/avatar.js';

export const getCurrentUser = (req) => {
    if (!req.session.userId) return null;

    return {
        id: req.session.userId,
        _id: req.session.userId,
        role: req.session.userRole,
        staffRole: req.user?.staffRole || null,
        name: req.session.userName,
        accountStatus: req.session.accountStatus,
        avatar: req.user?.avatar || DEFAULT_AVATAR_PATH,
        hasCustomAvatar: hasCustomAvatar(req.user?.avatar)
    };
};

export const syncSessionUser = (req, user) => {
    req.session.userId = user.id;
    req.session.userName = `${user.firstName} ${user.lastName}`;
    req.session.userRole = user.role;
    req.session.accountStatus = user.accountStatus;
};

export const clearSessionUser = (req) => {
    req.session.userId = null;
    req.session.userName = null;
    req.session.userRole = null;
    req.session.accountStatus = null;
};

export const preserveSafeFormData = (req, hiddenFields = []) => {
    const safeFormData = { ...req.body };
    hiddenFields.forEach((field) => {
        delete safeFormData[field];
    });
    req.flash('formData', safeFormData);
};
