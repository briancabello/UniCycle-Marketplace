import { CATEGORY_STATUSES, getCategoryReviewStatus } from '../../domain/categories/categoryRules.js';
import { fail, ok } from '../../shared/result.js';

const toCreateCategoryData = (input) => ({
    name: input.name ? input.name.trim() : null,
    description: input.description ? input.description.trim() : '',
    icon: input.icon ? input.icon.trim() : 'tag',
    status: input.status || CATEGORY_STATUSES.PROPOSED
});

const toUpdateCategoryData = (input) => ({
    name: input.name ? input.name.trim() : null,
    description: input.description ? input.description.trim() : '',
    icon: input.icon ? input.icon.trim() : '',
    status: input.status
});

export const createCategoryUseCases = ({
    categoryRepository,
    marketplaceReadRepository,
    normalizeIconName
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

    async createCategory(input, currentUser) {
        const data = toCreateCategoryData(input);
        data.icon = normalizeIconName(data.icon);

        if (!data.name) {
            return fail('Category Name is required.', 'INVALID_CATEGORY');
        }

        const existing = await categoryRepository.findByName(data.name);
        if (existing) {
            return fail(`Category "${data.name}" already exists.`, 'CATEGORY_ALREADY_EXISTS');
        }

        const isAdmin = currentUser?.role === 'admin';
        await categoryRepository.create({
            ...data,
            createdBy: currentUser.id,
            status: isAdmin ? (input.status || CATEGORY_STATUSES.ACTIVE) : CATEGORY_STATUSES.PROPOSED,
            approvedBy: isAdmin ? currentUser.id : null,
            approvedAt: isAdmin ? new Date() : null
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

    async updateCategory(id, input, currentUser) {
        const data = toUpdateCategoryData(input);
        data.icon = normalizeIconName(data.icon);

        if (data.name) {
            const existing = await categoryRepository.findByName(data.name, id);
            if (existing) {
                return fail(`Category name "${data.name}" is taken.`, 'CATEGORY_ALREADY_EXISTS');
            }
        }

        const category = await categoryRepository.findById(id);
        if (!category) {
            return fail('Category not found.', 'CATEGORY_NOT_FOUND');
        }

        if (currentUser.role === 'admin') {
            await categoryRepository.updateDirect(id, {
                ...data,
                status: data.status || category.status
            }, currentUser.id);

            return ok({ message: 'Category updated successfully.' });
        }

        await categoryRepository.submitPendingChanges(id, data);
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

        await categoryRepository.deleteById(id);
        return ok();
    },

    async updateCategoryStatus(id, status, currentUser) {
        await categoryRepository.updateStatus(id, status, currentUser.id);
        return ok();
    },

    async approvePendingChanges(id, currentUser) {
        const category = await categoryRepository.findById(id);
        if (!category) {
            return fail('Category not found.', 'CATEGORY_NOT_FOUND');
        }

        await categoryRepository.approvePendingChanges(id, currentUser.id);
        return ok();
    },

    async rejectPendingChanges(id) {
        await categoryRepository.rejectPendingChanges(id);
        return ok();
    }
});
