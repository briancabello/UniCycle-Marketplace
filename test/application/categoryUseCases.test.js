import assert from 'node:assert/strict';
import test from 'node:test';
import { createCategoryUseCases } from '../../src/application/categories/categoryUseCases.js';
import {
    NOTIFICATION_TARGET_TYPES,
    NOTIFICATION_TYPES
} from '../../src/domain/notifications/notificationRules.js';

test('createCategory stores admin-created categories as active inside the unit of work', async () => {
    const createdCategories = [];
    const categoryUseCases = createCategoryUseCases({
        categoryRepository: {
            findByName: async () => null
        },
        marketplaceReadRepository: {},
        unitOfWork: {
            run: (work) => work({
                categoryRepository: {
                    create: async (category) => {
                        createdCategories.push(category);
                    }
                }
            })
        }
    });

    const result = await categoryUseCases.createCategory({
        name: 'Dorm Gear',
        description: 'Room essentials',
        icon: 'bed-single',
        status: 'Active'
    }, {
        id: 1,
        role: 'admin'
    });

    assert.equal(result.ok, true);
    assert.equal(createdCategories.length, 1);
    assert.equal(createdCategories[0].status, 'Active');
    assert.equal(createdCategories[0].approvedBy, 1);
});

test('createCategory notifies active admins about a student proposal', async () => {
    const events = [];
    const categoryUseCases = createCategoryUseCases({
        categoryRepository: {
            findByName: async () => null
        },
        marketplaceReadRepository: {},
        unitOfWork: {
            run: (work) => work({
                categoryRepository: {
                    create: async (category) => {
                        events.push(['category', category]);
                        return { id: 14, ...category };
                    }
                },
                userRepository: {
                    listActiveAdminIds: async () => [1]
                },
                notificationRepository: {
                    createForUsers: async (data) => events.push(['notification', data])
                }
            })
        }
    });

    const result = await categoryUseCases.createCategory({
        name: 'Dorm Gear',
        description: 'Room essentials',
        icon: 'bed-single'
    }, {
        id: 7,
        role: 'student'
    });

    assert.equal(result.ok, true);
    assert.deepEqual(events[1], ['notification', {
        userIds: [1],
        type: NOTIFICATION_TYPES.CATEGORY_PROPOSAL,
        actorId: 7,
        targetType: NOTIFICATION_TARGET_TYPES.CATEGORY,
        targetId: 14,
        message: 'New category proposal "Dorm Gear" needs review.'
    }]);
});

test('updateCategory notifies active admins about a student edit request', async () => {
    const events = [];
    const categoryUseCases = createCategoryUseCases({
        categoryRepository: {
            findByName: async () => null,
            findById: async () => ({ id: 14, name: 'Dorm Gear', status: 'Active' })
        },
        marketplaceReadRepository: {},
        unitOfWork: {
            run: (work) => work({
                categoryRepository: {
                    submitPendingChanges: async (id, command) => events.push(['category-update', id, command])
                },
                userRepository: {
                    listActiveAdminIds: async () => [1]
                },
                notificationRepository: {
                    createForUsers: async (data) => events.push(['notification', data])
                }
            })
        }
    });
    const command = { name: 'Dorm & Apartment Gear', description: 'Updated', icon: 'bed-single' };

    const result = await categoryUseCases.updateCategory(14, command, { id: 7, role: 'student' });

    assert.equal(result.ok, true);
    assert.deepEqual(events, [
        ['category-update', 14, command],
        ['notification', {
            userIds: [1],
            type: NOTIFICATION_TYPES.CATEGORY_UPDATE,
            actorId: 7,
            targetType: NOTIFICATION_TARGET_TYPES.CATEGORY,
            targetId: 14,
            message: 'Category update for "Dorm Gear" needs review.'
        }]
    ]);
});
