import {
    ACCOUNT_STATUSES,
    STAFF_ROLES,
    canDeleteUser,
    isValidAdminUsername,
    USER_ROLES,
    VALID_ACCOUNT_STATUSES,
    VALID_STAFF_ROLES,
    VALID_USER_ROLES
} from '../../domain/users/userRules.js';
import {
    NOTIFICATION_TARGET_TYPES,
    NOTIFICATION_TYPES
} from '../../domain/notifications/notificationRules.js';
import { LISTING_STATUSES } from '../../domain/listings/listingRules.js';
import { fail, ok } from '../../shared/result.js';
import { isUSPhoneNumber, isUSZipCode } from '../../shared/validation/usContactValidation.js';

const NOTIFICATION_MESSAGE_MAX_LENGTH = 255;

const emptyTrustSupportMetrics = Object.freeze({
    total: 0,
    open: 0,
    openReports: 0,
    openAppeals: 0,
    urgentOpen: 0,
    overdue: 0,
    averageFirstResponseMinutes: 0,
    averageResolutionMinutes: 0,
    reopened: 0,
    reversals: 0
});

const listingRejectionMessage = (listing, reason) => {
    const reviewLabel = listing.pendingStatus === 'Pending Review'
        ? 'Your listing changes were rejected.'
        : `Your listing "${listing.title}" was rejected.`;
    return `${reviewLabel} Reason: ${reason}`.slice(0, NOTIFICATION_MESSAGE_MAX_LENGTH);
};

const formatDateInputValue = (date) => {
    if (!date) return '';
    if (typeof date === 'string') return date.split('T')[0];

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const normalizeUserForm = (body) => ({
    firstName: body.firstName?.trim(),
    middleName: body.middleName?.trim() || '',
    lastName: body.lastName?.trim(),
    username: body.username?.trim().toLowerCase(),
    email: body.email?.trim().toLowerCase(),
    role: body.role,
    staffRole: body.role === USER_ROLES.ADMIN
        ? (body.staffRole || STAFF_ROLES.ADMINISTRATOR)
        : null,
    accountStatus: body.accountStatus || ACCOUNT_STATUSES.ACTIVE,
    dateOfBirth: body.dateOfBirth,
    phoneNumber: body.phoneNumber?.trim(),
    bio: body.bio?.trim() || '',
    address: {
        street: body.address?.street?.trim(),
        city: body.address?.city?.trim(),
        state: body.address?.state,
        zipCode: body.address?.zipCode?.trim()
    }
});

const validateUserForm = (data) => {
    if (!data.firstName || !data.lastName || !data.username || !data.email || !data.role ||
        !data.dateOfBirth || !data.phoneNumber || !data.address.street || !data.address.city ||
        !data.address.state || !data.address.zipCode) {
        return 'Please fill in all required fields.';
    }

    if (!VALID_USER_ROLES.includes(data.role)) {
        return 'Invalid role selected.';
    }

    if (data.role === USER_ROLES.ADMIN && !VALID_STAFF_ROLES.includes(data.staffRole)) {
        return 'Invalid staff role selected.';
    }

    if (!VALID_ACCOUNT_STATUSES.includes(data.accountStatus)) {
        return 'Invalid account status selected.';
    }

    if (!isValidAdminUsername(data.username)) {
        return 'Username must be 3-20 letters, numbers, or underscores.';
    }

    if (!isUSPhoneNumber(data.phoneNumber)) {
        return 'Phone Number must use US format, like (555) 555-5555.';
    }

    if (!isUSZipCode(data.address.zipCode)) {
        return 'Zip Code must be a valid US format, like 12345 or 12345-6789.';
    }

    return null;
};

const wouldRemoveLastActiveAdmin = async (userRepository, targetUser, changes) => {
    if (targetUser.role !== USER_ROLES.ADMIN || targetUser.accountStatus !== ACCOUNT_STATUSES.ACTIVE) {
        return false;
    }

    const roleRemovesAdmin = changes.role && changes.role !== USER_ROLES.ADMIN;
    const statusRemovesActive = changes.accountStatus && changes.accountStatus !== ACCOUNT_STATUSES.ACTIVE;

    if (!roleRemovesAdmin && !statusRemovesActive) {
        return false;
    }

    const activeAdminCount = await userRepository.countByRoleAndAccountStatus(
        USER_ROLES.ADMIN,
        ACCOUNT_STATUSES.ACTIVE
    );

    return activeAdminCount <= 1;
};

export const createAdminUseCases = ({
    userRepository,
    listingRepository,
    categoryRepository,
    marketplaceReadRepository,
    caseRepository = { getOperationalMetrics: async () => emptyTrustSupportMetrics },
    passwordHasher,
    unitOfWork
}) => ({
    async getApprovals() {
        const pendingListings = await listingRepository.getPendingListings();
        const pendingCategories = await categoryRepository.findPendingCategories();
        return ok({ pendingListings, pendingCategories });
    },

    async approveListing(id, moderatorId) {
        const listing = await listingRepository.findById(id);
        if (!listing) {
            return fail('Listing not found.', 'LISTING_NOT_FOUND');
        }

        const isUpdateRequest = listing.pendingStatus === 'Pending Review';
        await unitOfWork.run(async ({
            listingRepository: transactionalListingRepository,
            notificationRepository: transactionalNotificationRepository
        }) => {
            await transactionalListingRepository.approve(id, moderatorId);
            if (!isUpdateRequest) {
                await transactionalListingRepository.recordStatusEvent({
                    listingId: listing.id,
                    fromStatus: listing.status,
                    toStatus: LISTING_STATUSES.ACTIVE,
                    changedBy: moderatorId
                });
            }
            await transactionalNotificationRepository.createForUsers({
                userIds: [listing.ownerId],
                type: NOTIFICATION_TYPES.LISTING_APPROVED,
                actorId: moderatorId,
                targetType: NOTIFICATION_TARGET_TYPES.LISTING,
                targetId: listing.id,
                message: isUpdateRequest
                    ? `Your changes to "${listing.title}" were approved.`
                    : `Your listing "${listing.title}" was approved and is now active.`
            });
        });
        return ok({
            message: isUpdateRequest
                ? 'Listing modification approved.'
                : 'Listing approved and is now active.'
        });
    },

    async rejectListing(id, moderatorId, reason) {
        const listing = await listingRepository.findById(id);
        if (!listing) {
            return fail('Listing not found.', 'LISTING_NOT_FOUND');
        }

        if (!reason || !reason.trim()) {
            return fail('A rejection reason is required. It is shown to the seller.', 'REJECTION_REASON_REQUIRED');
        }

        const trimmedReason = reason.trim();
        const isUpdateRequest = listing.pendingStatus === 'Pending Review';
        await unitOfWork.run(async ({
            listingRepository: transactionalListingRepository,
            notificationRepository: transactionalNotificationRepository
        }) => {
            await transactionalListingRepository.reject(id, moderatorId, trimmedReason);
            if (!isUpdateRequest) {
                await transactionalListingRepository.recordStatusEvent({
                    listingId: listing.id,
                    fromStatus: listing.status,
                    toStatus: LISTING_STATUSES.REJECTED,
                    changedBy: moderatorId
                });
            }
            await transactionalNotificationRepository.createForUsers({
                userIds: [listing.ownerId],
                type: NOTIFICATION_TYPES.LISTING_REJECTED,
                actorId: moderatorId,
                targetType: NOTIFICATION_TARGET_TYPES.LISTING,
                targetId: listing.id,
                message: listingRejectionMessage(listing, trimmedReason)
            });
        });
        return ok({
            message: isUpdateRequest
                ? 'Listing modification rejected. Original listing unchanged.'
                : 'Listing rejected.'
        });
    },

    async approveCategory(id, moderatorId) {
        const category = await categoryRepository.findById(id);
        if (!category) {
            return fail('Category not found.', 'CATEGORY_NOT_FOUND');
        }

        const isUpdateRequest = category.pendingStatus === 'Pending Review' && category.status !== 'Proposed';
        await unitOfWork.run(async ({
            categoryRepository: transactionalCategoryRepository,
            notificationRepository: transactionalNotificationRepository
        }) => {
            await transactionalCategoryRepository.approvePendingChanges(id, moderatorId);
            await transactionalNotificationRepository.createForUsers({
                userIds: [category.createdBy?.id],
                type: NOTIFICATION_TYPES.CATEGORY_APPROVED,
                actorId: moderatorId,
                targetType: NOTIFICATION_TARGET_TYPES.CATEGORY,
                targetId: category.id,
                message: isUpdateRequest
                    ? `Your changes to category "${category.name}" were approved.`
                    : `Your category proposal "${category.name}" was approved.`
            });
        });
        return ok();
    },

    async rejectCategory(id, moderatorId) {
        const category = await categoryRepository.findById(id);
        if (!category) {
            return fail('Category not found.', 'CATEGORY_NOT_FOUND');
        }

        if (category.status === 'Proposed') {
            await unitOfWork.run(async ({
                categoryRepository: transactionalCategoryRepository,
                notificationRepository: transactionalNotificationRepository
            }) => {
                await transactionalCategoryRepository.deleteById(id);
                await transactionalNotificationRepository.createForUsers({
                    userIds: [category.createdBy?.id],
                    type: NOTIFICATION_TYPES.CATEGORY_REJECTED,
                    actorId: moderatorId,
                    targetType: NOTIFICATION_TARGET_TYPES.CATEGORY,
                    targetId: category.id,
                    message: `Your category proposal "${category.name}" was rejected.`
                });
            });
            return ok({ message: 'Category proposal rejected and removed.' });
        }

        await unitOfWork.run(async ({
            categoryRepository: transactionalCategoryRepository,
            notificationRepository: transactionalNotificationRepository
        }) => {
            await transactionalCategoryRepository.rejectPendingChanges(id);
            await transactionalNotificationRepository.createForUsers({
                userIds: [category.createdBy?.id],
                type: NOTIFICATION_TYPES.CATEGORY_REJECTED,
                actorId: moderatorId,
                targetType: NOTIFICATION_TARGET_TYPES.CATEGORY,
                targetId: category.id,
                message: `Your changes to category "${category.name}" were rejected.`
            });
        });
        return ok({ message: 'Pending changes rejected.' });
    },

    async listUsers(filters) {
        if (filters.accountStatus && !VALID_ACCOUNT_STATUSES.includes(filters.accountStatus)) {
            return fail('Invalid account status filter.', 'INVALID_ACCOUNT_STATUS');
        }

        const pageSize = 20;
        const parsedPage = Number.parseInt(filters.page, 10);
        const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

        const { users, total } = await userRepository.listUsers({ ...filters, page, pageSize });
        const totalPages = Math.max(1, Math.ceil(total / pageSize));

        return ok({
            users,
            filters,
            pagination: { page, pageSize, total, totalPages }
        });
    },

    async getEditableUser(id) {
        const user = await userRepository.findById(id);
        if (!user) {
            return fail('User not found.', 'USER_NOT_FOUND');
        }

        return ok({
            targetUser: user,
            formData: {
                ...user,
                dateOfBirth: formatDateInputValue(user.dateOfBirth)
            }
        });
    },

    async createUser(input) {
        const data = normalizeUserForm(input);
        const validationMessage = validateUserForm(data);

        if (validationMessage) {
            return fail(validationMessage, 'INVALID_USER');
        }

        if (!input.password || input.password.length < 8) {
            return fail('Password must be at least 8 characters.', 'WEAK_PASSWORD');
        }

        if (input.password !== input.confirmPassword) {
            return fail('Passwords do not match.', 'PASSWORD_MISMATCH');
        }

        const existingUser = await userRepository.findByEmailOrUsername(data.email, data.username);
        if (existingUser) {
            return fail('Email or Username already registered.', 'USER_ALREADY_EXISTS');
        }

        const hashedPassword = await passwordHasher.hash(input.password);
        await unitOfWork.run(async ({ userRepository: transactionalUserRepository }) => {
            await transactionalUserRepository.create({
                ...data,
                password: hashedPassword
            });
        });

        return ok();
    },

    async updateUser(id, input, currentUser) {
        const targetUser = await userRepository.findById(id);
        if (!targetUser) {
            return fail('User not found.', 'USER_NOT_FOUND');
        }

        const data = normalizeUserForm(input);
        const validationMessage = validateUserForm(data);

        if (validationMessage) {
            return fail(validationMessage, 'INVALID_USER');
        }

        const isSelf = currentUser.id?.toString() === targetUser.id.toString();
        if (isSelf && data.role !== USER_ROLES.ADMIN) {
            return fail('You cannot demote yourself.', 'SELF_DEMOTION_DENIED');
        }

        if (isSelf && data.accountStatus !== ACCOUNT_STATUSES.ACTIVE) {
            return fail('You cannot block or deactivate your own account.', 'SELF_STATUS_DENIED');
        }

        if (isSelf && data.staffRole !== targetUser.staffRole) {
            return fail('Use another administrator to change your own staff classification.', 'SELF_STAFF_ROLE_DENIED');
        }

        if (await wouldRemoveLastActiveAdmin(userRepository, targetUser, data)) {
            return fail('You must keep at least one active admin account.', 'LAST_ADMIN_DENIED');
        }

        if (input.password || input.confirmPassword) {
            if (input.password !== input.confirmPassword) {
                return fail('Passwords do not match.', 'PASSWORD_MISMATCH');
            }

            if (input.password.length < 8) {
                return fail('Password must be at least 8 characters.', 'WEAK_PASSWORD');
            }
        }

        const existingUser = await userRepository.findByEmailOrUsernameExceptId(data.email, data.username, targetUser.id);
        if (existingUser) {
            return fail('Email or Username already registered.', 'USER_ALREADY_EXISTS');
        }

        const hashedPassword = input.password
            ? await passwordHasher.hash(input.password)
            : null;
        const updatedUser = await unitOfWork.run(async ({ userRepository: transactionalUserRepository }) => {
            const savedUser = await transactionalUserRepository.updateByAdmin(targetUser.id, data);

            if (hashedPassword) {
                await transactionalUserRepository.updatePassword(targetUser.id, hashedPassword);
            }

            return transactionalUserRepository.findById(savedUser.id);
        });

        return ok({ user: updatedUser });
    },

    async updateUserRole(id, role, currentUser) {
        const targetUser = await userRepository.findById(id);
        if (!targetUser) {
            return fail('User not found.', 'USER_NOT_FOUND');
        }

        if (!VALID_USER_ROLES.includes(role)) {
            return fail('Invalid role selected.', 'INVALID_ROLE');
        }

        if (currentUser.id?.toString() === targetUser.id.toString() && role !== USER_ROLES.ADMIN) {
            return fail('You cannot demote yourself.', 'SELF_DEMOTION_DENIED');
        }

        if (await wouldRemoveLastActiveAdmin(userRepository, targetUser, { role })) {
            return fail('You must keep at least one active admin account.', 'LAST_ADMIN_DENIED');
        }

        await unitOfWork.run(async ({ userRepository: transactionalUserRepository }) => {
            await transactionalUserRepository.updateRole(id, role);
        });
        return ok();
    },

    async updateUserAccountStatus(id, accountStatus, currentUser) {
        const targetUser = await userRepository.findById(id);
        if (!targetUser) {
            return fail('User not found.', 'USER_NOT_FOUND');
        }

        if (!VALID_ACCOUNT_STATUSES.includes(accountStatus)) {
            return fail('Invalid account status selected.', 'INVALID_ACCOUNT_STATUS');
        }

        if (currentUser.id?.toString() === targetUser.id.toString() && accountStatus !== ACCOUNT_STATUSES.ACTIVE) {
            return fail('You cannot block or deactivate your own account.', 'SELF_STATUS_DENIED');
        }

        if (await wouldRemoveLastActiveAdmin(userRepository, targetUser, { accountStatus })) {
            return fail('You must keep at least one active admin account.', 'LAST_ADMIN_DENIED');
        }

        await unitOfWork.run(async ({ userRepository: transactionalUserRepository }) => {
            await transactionalUserRepository.updateAccountStatus(targetUser.id, accountStatus);
        });
        return ok();
    },

    async deleteUser(id, currentUser) {
        const targetUser = await userRepository.findById(id);
        if (!targetUser) {
            return fail('User not found.', 'USER_NOT_FOUND');
        }

        if (currentUser.id?.toString() === targetUser.id.toString()) {
            return fail('You cannot delete your own account while logged in.', 'SELF_DELETE_DENIED');
        }

        if (await wouldRemoveLastActiveAdmin(userRepository, targetUser, {
            accountStatus: ACCOUNT_STATUSES.DEACTIVATED
        })) {
            return fail('You must keep at least one active admin account.', 'LAST_ADMIN_DENIED');
        }

        const blockers = await userRepository.getUserDeleteBlockers(targetUser.id);
        if (!canDeleteUser(blockers)) {
            return fail('User cannot be deleted because they are connected to listings or categories.', 'USER_DELETE_BLOCKED');
        }

        await unitOfWork.run(async ({ userRepository: transactionalUserRepository }) => {
            await transactionalUserRepository.deleteById(targetUser.id);
        });
        return ok();
    },

    async getStats() {
        const stats = {
            users: {
                total: await userRepository.countAll(),
                students: await userRepository.countByRole(USER_ROLES.STUDENT),
                admins: await userRepository.countByRole(USER_ROLES.ADMIN),
                active: await userRepository.countByAccountStatus(ACCOUNT_STATUSES.ACTIVE),
                blocked: await userRepository.countByAccountStatus(ACCOUNT_STATUSES.BLOCKED),
                deactivated: await userRepository.countByAccountStatus(ACCOUNT_STATUSES.DEACTIVATED)
            },
            listings: {
                total: await marketplaceReadRepository.countAllListings(),
                active: await marketplaceReadRepository.countListingsByStatus('Active'),
                pending: await marketplaceReadRepository.countListingsByStatus('Pending'),
                sold: await marketplaceReadRepository.countListingsByStatus('Sold'),
                drafts: await marketplaceReadRepository.countListingsByStatus('Draft')
            },
            categories: {
                total: await marketplaceReadRepository.countAllCategories(),
                active: await marketplaceReadRepository.countCategoriesByStatus('Active'),
                proposed: await marketplaceReadRepository.countCategoriesByStatus('Proposed')
            },
            trustSupport: await caseRepository.getOperationalMetrics()
        };

        const recentListings = await marketplaceReadRepository.getRecentListings(5);
        const recentUsers = await userRepository.getRecentUsers(5);

        const trends = {
            weeklySignups: await marketplaceReadRepository.getWeeklySignups(8),
            weeklyNewListings: await marketplaceReadRepository.getWeeklyNewListings(8),
            moderation: await marketplaceReadRepository.getModerationSummary(30)
        };

        return ok({ stats, recentListings, recentUsers, trends });
    }
});
