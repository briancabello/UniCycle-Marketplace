import assert from 'node:assert/strict';
import test from 'node:test';
import { createCategoryUseCases } from '../../src/application/categories/categoryUseCases.js';

const administrator = Object.freeze({
    id: 1,
    role: 'admin',
    staffRole: 'administrator'
});

const buildUseCases = (overrides = {}) => createCategoryUseCases({
    categoryRepository: {
        findAllWithCounts: async () => [],
        findByName: async () => null,
        findById: async () => null,
        ...overrides.categoryRepository
    },
    marketplaceReadRepository: {
        getActiveListings: async () => [],
        ...overrides.marketplaceReadRepository
    },
    unitOfWork: overrides.unitOfWork || {
        run: async (work) => work({ categoryRepository: {} })
    }
});

test('createCategory stores an administrator-managed category as active', async () => {
    const createdCategories = [];
    const categoryUseCases = buildUseCases({
        unitOfWork: {
            run: (work) => work({
                categoryRepository: {
                    create: async (category) => createdCategories.push(category)
                }
            })
        }
    });

    const result = await categoryUseCases.createCategory({
        name: 'Dorm Gear',
        description: 'Room essentials',
        icon: 'bed-single'
    }, administrator);

    assert.equal(result.ok, true);
    assert.equal(createdCategories.length, 1);
    assert.equal(createdCategories[0].status, 'Active');
    assert.equal(createdCategories[0].approvedBy, administrator.id);
    assert.ok(createdCategories[0].approvedAt instanceof Date);
});

test('category creation rejects students and support-only staff', async () => {
    let transactionStarted = false;
    const categoryUseCases = buildUseCases({
        unitOfWork: {
            run: async () => {
                transactionStarted = true;
            }
        }
    });

    const studentResult = await categoryUseCases.createCategory(
        { name: 'Dorm Gear' },
        { id: 7, role: 'student' }
    );
    const supportResult = await categoryUseCases.createCategory(
        { name: 'Dorm Gear' },
        { id: 8, role: 'admin', staffRole: 'support_agent' }
    );

    assert.equal(studentResult.ok, false);
    assert.equal(studentResult.error.code, 'STAFF_PERMISSION_REQUIRED');
    assert.equal(supportResult.ok, false);
    assert.equal(supportResult.error.code, 'STAFF_PERMISSION_REQUIRED');
    assert.equal(transactionStarted, false);
});

test('category creation rejects the retired Proposed status', async () => {
    const categoryUseCases = buildUseCases();
    const result = await categoryUseCases.createCategory({
        name: 'Dorm Gear',
        status: 'Proposed'
    }, administrator);

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'INVALID_CATEGORY_STATUS');
});

test('public category browsing exposes only active taxonomy records', async () => {
    const categoryUseCases = buildUseCases({
        categoryRepository: {
            findAllWithCounts: async () => [
                { id: 1, name: 'Books', status: 'Active' },
                { id: 2, name: 'Dorm Gear', status: 'Inactive' },
                { id: 3, name: 'Archived', status: 'Inactive' }
            ]
        }
    });

    const publicResult = await categoryUseCases.listCategories({ id: 7, role: 'student' });
    const adminResult = await categoryUseCases.listCategories(administrator);

    assert.deepEqual(publicResult.value.categories.map((category) => category.name), ['Books']);
    assert.deepEqual(adminResult.value.categories.map((category) => category.name), ['Books', 'Dorm Gear', 'Archived']);
    assert.equal('reviewStatus' in adminResult.value.categories[1], false);
});

test('inactive category details are available only to category managers', async () => {
    const categoryUseCases = buildUseCases({
        categoryRepository: {
            findById: async () => ({ id: 2, name: 'Dorm Gear', status: 'Inactive' })
        }
    });

    const publicResult = await categoryUseCases.viewCategory(2, { id: 7, role: 'student' });
    const adminResult = await categoryUseCases.viewCategory(2, administrator);

    assert.equal(publicResult.ok, false);
    assert.equal(publicResult.error.code, 'CATEGORY_NOT_FOUND');
    assert.equal(adminResult.ok, true);
});

test('administrator category edits are applied directly without a proposal', async () => {
    const updates = [];
    const categoryUseCases = buildUseCases({
        categoryRepository: {
            findByName: async () => null,
            findById: async () => ({ id: 14, name: 'Dorm Gear', status: 'Inactive' })
        },
        unitOfWork: {
            run: (work) => work({
                categoryRepository: {
                    updateDirect: async (...args) => updates.push(args)
                }
            })
        }
    });
    const command = {
        name: 'Dorm and Apartment Gear',
        description: 'Updated',
        icon: 'bed-single',
        status: 'Inactive'
    };

    const result = await categoryUseCases.updateCategory(14, command, administrator);

    assert.equal(result.ok, true);
    assert.deepEqual(updates, [[14, command, administrator.id]]);
});
