export const CATEGORY_STATUSES = Object.freeze({
    ACTIVE: 'Active',
    INACTIVE: 'Inactive'
});

export const isManagedCategoryStatus = (status) => [
    CATEGORY_STATUSES.ACTIVE,
    CATEGORY_STATUSES.INACTIVE
].includes(status);
