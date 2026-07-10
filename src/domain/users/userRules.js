export const USER_ROLES = Object.freeze({
    STUDENT: 'student',
    ADMIN: 'admin'
});

export const ACCOUNT_STATUSES = Object.freeze({
    ACTIVE: 'Active',
    BLOCKED: 'Blocked',
    DEACTIVATED: 'Deactivated'
});

export const VALID_USER_ROLES = Object.freeze(Object.values(USER_ROLES));
export const VALID_ACCOUNT_STATUSES = Object.freeze(Object.values(ACCOUNT_STATUSES));

export const canAuthenticate = (user) => {
    if (!user) return { allowed: false, message: 'Invalid email or password.' };

    if (user.accountStatus === ACCOUNT_STATUSES.BLOCKED) {
        return { allowed: false, message: 'Your account is blocked. Please contact an administrator.' };
    }

    if (user.accountStatus === ACCOUNT_STATUSES.DEACTIVATED) {
        return { allowed: false, message: 'This account is deactivated. Please contact an administrator.' };
    }

    return { allowed: true };
};

export const canDeleteUser = (blockers) => {
    return !blockers.ownedListings &&
        !blockers.moderatedListings &&
        !blockers.createdCategories &&
        !blockers.approvedCategories;
};

export const isValidUsername = (username) => /^[a-zA-Z0-9_]+$/.test(username || '');

export const isValidAdminUsername = (username) => /^[a-zA-Z0-9_]{3,20}$/.test(username || '');

export const isCampusEmailAddress = (email) => {
    if (typeof email !== 'string') return false;
    return /^[^@\s]+@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+edu$/i.test(email.trim());
};
