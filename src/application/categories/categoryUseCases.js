import { CATEGORY_STATUSES, getCategoryReviewStatus } from '../../domain/categories/categoryRules.js';
import {
    NOTIFICATION_TARGET_TYPES,
    NOTIFICATION_TYPES
} from '../../domain/notifications/notificationRules.js';
import { fail, ok } from '../../shared/result.js';
import { STAFF_PERMISSIONS, hasStaffPermission } from '../../domain/users/userRules.js';

export const createCategoryUseCases = ({
    categoryRepository,
    marketplaceReadRepository,
    unitOfWork
}) => ({
    async listCategories() {
        const categories = await categoryRepository.findAllWithCounts();
        return ok({
            categories: categories.map((category) => ({
                ...category,
                reviewStatus: getCategoryReviewStatus(category)
            }))
        });
    },

    async viewCategory(id) {
        const category = await categoryRepository.findById(id);
        if (!category) {
            return fail('Category not found.', 'CATEGORY_NOT_FOUND');
        }

        const listings = await marketplaceReadRepository.getActiveListings({ category: category.id });
        return ok({ category, listings });
    },

    async createCategory(command, currentUser) {
        if (!command.name) {
            return fail('Category Name is required.', 'INVALID_CATEGORY');
        }

        const existing = await categoryRepository.findByName(command.name);
        if (existing) {
            return fail(`Category "${command.name}" already exists.`, 'CATEGORY_ALREADY_EXISTS');
        }

        const isAdmin = hasStaffPermission(currentUser, STAFF_PERMISSIONS.ENFORCE_REVERSIBLE);

        await unitOfWork.run(async ({
            categoryRepository: transactionalCategoryRepository,
            notificationRepository: transactionalNotificationRepository,
            userRepository: transactionalUserRepository
        }) => {
            const category = await transactionalCategoryRepository.create({
                ...command,
                createdBy: currentUser.id,
                status: isAdmin ? (command.status || CATEGORY_STATUSES.ACTIVE) : CATEGORY_STATUSES.PROPOSED,
                approvedBy: isAdmin ? currentUser.id : null,
                approvedAt: isAdmin ? new Date() : null
            });

            if (!isAdmin) {
                const adminIds = await transactionalUserRepository.listActiveAdminIds();
                await transactionalNotificationRepository.createForUsers({
                    userIds: adminIds,
                    type: NOTIFICATION_TYPES.CATEGORY_PROPOSAL,
                    actorId: currentUser.id,
                    targetType: NOTIFICATION_TARGET_TYPES.CATEGORY,
                    targetId: category.id,
                    message: `New category proposal "${category.name}" needs review.`
                });
            }
        });

        return ok({
            message: isAdmin
                ? 'Category created successfully.'
                : 'Category suggestion submitted for review.'
        });
    },

    async getEditableCategory(id) {
        const category = await categoryRepository.findById(id);
        if (!category) {
            return fail('Category not found.', 'CATEGORY_NOT_FOUND');
        }

        return ok({ category });
    },

    async updateCategory(id, command, currentUser) {
        if (command.name) {
            const existing = await categoryRepository.findByName(command.name, id);
            if (existing) {
                return fail(`Category name "${command.name}" is taken.`, 'CATEGORY_ALREADY_EXISTS');
            }
        }

        const category = await categoryRepository.findById(id);
        if (!category) {
            return fail('Category not found.', 'CATEGORY_NOT_FOUND');
        }

        if (hasStaffPermission(currentUser, STAFF_PERMISSIONS.ENFORCE_REVERSIBLE)) {
            await unitOfWork.run(async ({ categoryRepository: transactionalCategoryRepository }) => {
                await transactionalCategoryRepository.updateDirect(id, {
                    ...command,
                    status: command.status || category.status
                }, currentUser.id);
            });

            return ok({ message: 'Category updated successfully.' });
        }

        await unitOfWork.run(async ({
            categoryRepository: transactionalCategoryRepository,
            notificationRepository: transactionalNotificationRepository,
            userRepository: transactionalUserRepository
        }) => {
            await transactionalCategoryRepository.submitPendingChanges(id, command);
            const adminIds = await transactionalUserRepository.listActiveAdminIds();
            await transactionalNotificationRepository.createForUsers({
                userIds: adminIds,
                type: NOTIFICATION_TYPES.CATEGORY_UPDATE,
                actorId: currentUser.id,
                targetType: NOTIFICATION_TARGET_TYPES.CATEGORY,
                targetId: category.id,
                message: `Category update for "${category.name}" needs review.`
            });
        });
        return ok({ message: 'Changes submitted for review.' });
    },

    async deleteCategory(id) {
        const category = await categoryRepository.findById(id);
        if (!category) {
            return fail('Category not found.', 'CATEGORY_NOT_FOUND');
        }

        const listingCount = await categoryRepository.countListings(id);
        if (listingCount > 0) {
            return fail(`Cannot delete: ${listingCount} listings use this category.`, 'CATEGORY_IN_USE');
        }

        await unitOfWork.run(async ({ categoryRepository: transactionalCategoryRepository }) => {
            await transactionalCategoryRepository.deleteById(id);
        });
        return ok();
    },

    async updateCategoryStatus(id, status, currentUser) {
        await unitOfWork.run(async ({ categoryRepository: transactionalCategoryRepository }) => {
            await transactionalCategoryRepository.updateStatus(id, status, currentUser.id);
        });
        return ok();
    },

    async approvePendingChanges(id, currentUser) {
        const category = await categoryRepository.findById(id);
        if (!category) {
            return fail('Category not found.', 'CATEGORY_NOT_FOUND');
        }

        await unitOfWork.run(async ({ categoryRepository: transactionalCategoryRepository }) => {
            await transactionalCategoryRepository.approvePendingChanges(id, currentUser.id);
        });
        return ok();
    },

    async rejectPendingChanges(id) {
        await unitOfWork.run(async ({ categoryRepository: transactionalCategoryRepository }) => {
            await transactionalCategoryRepository.rejectPendingChanges(id);
        });
        return ok();
    }
});
