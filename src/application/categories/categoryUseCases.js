import {
    CATEGORY_STATUSES,
    getCategoryReviewStatus,
    isManagedCategoryStatus
} from '../../domain/categories/categoryRules.js';
import { fail, ok } from '../../shared/result.js';
import { STAFF_PERMISSIONS, hasStaffPermission } from '../../domain/users/userRules.js';

const mayManageCategories = (currentUser) =>
    hasStaffPermission(currentUser, STAFF_PERMISSIONS.MANAGE_CATEGORIES);

const requireCategoryManager = (currentUser) => mayManageCategories(currentUser)
    ? null
    : fail('You do not have permission to manage categories.', 'STAFF_PERMISSION_REQUIRED');

const managedStatus = (status, fallback = CATEGORY_STATUSES.ACTIVE) => status || fallback;

export const createCategoryUseCases = ({
    categoryRepository,
    marketplaceReadRepository,
    unitOfWork
}) => ({
    async listCategories(currentUser = null) {
        const categories = await categoryRepository.findAllWithCounts();
        const visibleCategories = mayManageCategories(currentUser)
            ? categories
            : categories.filter((category) => category.status === CATEGORY_STATUSES.ACTIVE);
        return ok({
            categories: visibleCategories.map((category) => ({
                ...category,
                reviewStatus: getCategoryReviewStatus(category)
            }))
        });
    },

    async viewCategory(id, currentUser = null) {
        const category = await categoryRepository.findById(id);
        if (!category || (category.status !== CATEGORY_STATUSES.ACTIVE && !mayManageCategories(currentUser))) {
            return fail('Category not found.', 'CATEGORY_NOT_FOUND');
        }

        const listings = await marketplaceReadRepository.getActiveListings({ category: category.id });
        return ok({ category, listings });
    },

    async createCategory(command, currentUser) {
        const permissionError = requireCategoryManager(currentUser);
        if (permissionError) return permissionError;
        if (!command.name) {
            return fail('Category Name is required.', 'INVALID_CATEGORY');
        }
        const status = managedStatus(command.status);
        if (!isManagedCategoryStatus(status)) {
            return fail('Choose Active or Hidden visibility.', 'INVALID_CATEGORY_STATUS');
        }

        const existing = await categoryRepository.findByName(command.name);
        if (existing) {
            return fail(`Category "${command.name}" already exists.`, 'CATEGORY_ALREADY_EXISTS');
        }

        await unitOfWork.run(async ({ categoryRepository: transactionalCategoryRepository }) => {
            await transactionalCategoryRepository.create({
                ...command,
                createdBy: currentUser.id,
                status,
                approvedBy: currentUser.id,
                approvedAt: new Date()
            });
        });

        return ok({ message: 'Category created successfully.' });
    },

    async getEditableCategory(id, currentUser) {
        const permissionError = requireCategoryManager(currentUser);
        if (permissionError) return permissionError;
        const category = await categoryRepository.findById(id);
        if (!category) {
            return fail('Category not found.', 'CATEGORY_NOT_FOUND');
        }

        return ok({ category });
    },

    async updateCategory(id, command, currentUser) {
        const permissionError = requireCategoryManager(currentUser);
        if (permissionError) return permissionError;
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
        const status = managedStatus(command.status, category.status);
        if (!isManagedCategoryStatus(status)) {
            return fail('Choose Active or Hidden visibility.', 'INVALID_CATEGORY_STATUS');
        }

        await unitOfWork.run(async ({ categoryRepository: transactionalCategoryRepository }) => {
            await transactionalCategoryRepository.updateDirect(id, {
                ...command,
                status
            }, currentUser.id);
        });
        return ok({ message: 'Category updated successfully.' });
    },

    async deleteCategory(id, currentUser) {
        const permissionError = requireCategoryManager(currentUser);
        if (permissionError) return permissionError;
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
        const permissionError = requireCategoryManager(currentUser);
        if (permissionError) return permissionError;
        if (!isManagedCategoryStatus(status)) {
            return fail('Choose Active or Hidden visibility.', 'INVALID_CATEGORY_STATUS');
        }
        await unitOfWork.run(async ({ categoryRepository: transactionalCategoryRepository }) => {
            await transactionalCategoryRepository.updateStatus(id, status, currentUser.id);
        });
        return ok();
    },

    async approvePendingChanges(id, currentUser) {
        const permissionError = requireCategoryManager(currentUser);
        if (permissionError) return permissionError;
        const category = await categoryRepository.findById(id);
        if (!category) {
            return fail('Category not found.', 'CATEGORY_NOT_FOUND');
        }

        await unitOfWork.run(async ({ categoryRepository: transactionalCategoryRepository }) => {
            await transactionalCategoryRepository.approvePendingChanges(id, currentUser.id);
        });
        return ok();
    },

    async rejectPendingChanges(id, currentUser) {
        const permissionError = requireCategoryManager(currentUser);
        if (permissionError) return permissionError;
        const category = await categoryRepository.findById(id);
        if (!category) {
            return fail('Category not found.', 'CATEGORY_NOT_FOUND');
        }
        await unitOfWork.run(async ({ categoryRepository: transactionalCategoryRepository }) => {
            await transactionalCategoryRepository.rejectPendingChanges(id);
        });
        return ok();
    }
});
