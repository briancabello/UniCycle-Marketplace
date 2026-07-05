import assert from 'node:assert/strict';
import test from 'node:test';
import { createCategoryUseCases } from '../../src/application/categories/categoryUseCases.js';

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
