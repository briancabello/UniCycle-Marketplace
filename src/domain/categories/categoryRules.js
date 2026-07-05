export const CATEGORY_STATUSES = Object.freeze({
    ACTIVE: 'Active',
    PROPOSED: 'Proposed',
    INACTIVE: 'Inactive'
});

export const CATEGORY_PENDING_STATUSES = Object.freeze({
    NONE: 'None',
    PENDING_REVIEW: 'Pending Review',
    REJECTED: 'Rejected'
});

export const getCategoryReviewStatus = (category) => {
    if (category.pendingStatus === CATEGORY_PENDING_STATUSES.PENDING_REVIEW) return 'Update Requested';
    if (category.status === CATEGORY_STATUSES.PROPOSED) return 'New Proposal';
    return 'Stable';
};
