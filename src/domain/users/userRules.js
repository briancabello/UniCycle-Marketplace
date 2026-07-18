export const USER_ROLES = Object.freeze({
    STUDENT: 'student',
    ADMIN: 'admin'
});

export const STAFF_ROLES = Object.freeze({
    SUPPORT_AGENT: 'support_agent',
    MODERATOR: 'moderator',
    SENIOR_MODERATOR: 'senior_moderator',
    ADMINISTRATOR: 'administrator'
});

export const STAFF_PERMISSIONS = Object.freeze({
    VIEW_SUPPORT: 'view_support',
    MANAGE_SUPPORT: 'manage_support',
    VIEW_REPORTS: 'view_reports',
    MANAGE_REPORTS: 'manage_reports',
    VIEW_SENSITIVE_EVIDENCE: 'view_sensitive_evidence',
    ENFORCE_REVERSIBLE: 'enforce_reversible',
    ENFORCE_PERMANENT: 'enforce_permanent',
    REVIEW_APPEALS: 'review_appeals',
    MANAGE_CATEGORIES: 'manage_categories',
    MANAGE_STAFF: 'manage_staff'
});

export const ACCOUNT_STATUSES = Object.freeze({
    ACTIVE: 'Active',
    BLOCKED: 'Blocked',
    DEACTIVATED: 'Deactivated'
});

export const VALID_USER_ROLES = Object.freeze(Object.values(USER_ROLES));
export const VALID_STAFF_ROLES = Object.freeze(Object.values(STAFF_ROLES));
export const VALID_ACCOUNT_STATUSES = Object.freeze(Object.values(ACCOUNT_STATUSES));

const PERMISSIONS_BY_STAFF_ROLE = Object.freeze({
    [STAFF_ROLES.SUPPORT_AGENT]: Object.freeze([
        STAFF_PERMISSIONS.VIEW_SUPPORT,
        STAFF_PERMISSIONS.MANAGE_SUPPORT
    ]),
    [STAFF_ROLES.MODERATOR]: Object.freeze([
        STAFF_PERMISSIONS.VIEW_SUPPORT,
        STAFF_PERMISSIONS.MANAGE_SUPPORT,
        STAFF_PERMISSIONS.VIEW_REPORTS,
        STAFF_PERMISSIONS.MANAGE_REPORTS,
        STAFF_PERMISSIONS.VIEW_SENSITIVE_EVIDENCE,
        STAFF_PERMISSIONS.ENFORCE_REVERSIBLE
    ]),
    [STAFF_ROLES.SENIOR_MODERATOR]: Object.freeze([
        STAFF_PERMISSIONS.VIEW_SUPPORT,
        STAFF_PERMISSIONS.MANAGE_SUPPORT,
        STAFF_PERMISSIONS.VIEW_REPORTS,
        STAFF_PERMISSIONS.MANAGE_REPORTS,
        STAFF_PERMISSIONS.VIEW_SENSITIVE_EVIDENCE,
        STAFF_PERMISSIONS.ENFORCE_REVERSIBLE,
        STAFF_PERMISSIONS.ENFORCE_PERMANENT,
        STAFF_PERMISSIONS.REVIEW_APPEALS
    ]),
    [STAFF_ROLES.ADMINISTRATOR]: Object.freeze(Object.values(STAFF_PERMISSIONS))
});

export const effectiveStaffRole = (user) => {
    if (!user || user.role !== USER_ROLES.ADMIN) return null;
    return VALID_STAFF_ROLES.includes(user.staffRole)
        ? user.staffRole
        : STAFF_ROLES.ADMINISTRATOR;
};

export const hasStaffPermission = (user, permission) => {
    const staffRole = effectiveStaffRole(user);
    return Boolean(staffRole && PERMISSIONS_BY_STAFF_ROLE[staffRole]?.includes(permission));
};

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
