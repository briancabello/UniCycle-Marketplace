import assert from 'node:assert/strict';
import test from 'node:test';
import { createListingRepository } from '../../src/infrastructure/database/mysql/repositories/listingRepository.js';
import { createMarketplaceReadRepository } from '../../src/infrastructure/database/mysql/repositories/marketplaceReadRepository.js';

const activeListingRow = {
    id: 10,
    title: 'Desk Lamp',
    description: 'Warm LED desk lamp.',
    retail_price: 25,
    asking_price: 10,
    sale_price: null,
    item_condition: 'Good',
    status: 'Active',
    views: 0,
    meetup_location: 'Library',
    rejection_reason: null,
    pending_title: null,
    pending_description: null,
    pending_category_id: null,
    pending_category_name: null,
    pending_category_icon: null,
    pending_retail_price: null,
    pending_asking_price: null,
    pending_condition: null,
    pending_meetup_location: null,
    pending_status: 'None',
    category_id: 3,
    category_name: 'Dorm Essentials',
    category_icon: 'tag',
    owner_id: 7,
    owner_first_name: 'Jane',
    owner_last_name: 'Doe'
};

test('findById separates approved public photos from photos awaiting review', async () => {
    let queryCount = 0;
    const repository = createListingRepository({
        async query() {
            queryCount += 1;
            if (queryCount === 1) return [[activeListingRow]];
            return [[
                { id: 1, path: '/approved.png', is_approved: true, is_pending: false },
                { id: 2, path: '/pending.png', is_approved: false, is_pending: true },
                { id: 3, path: '/legacy-unapproved.png', is_approved: false, is_pending: false }
            ]];
        }
    });

    const listing = await repository.findById(10);

    assert.deepEqual(listing.images.map((image) => image.id), [1]);
    assert.deepEqual(listing.pendingImages.map((image) => image.id), [2, 3]);
    assert.equal(listing.pendingStatus, 'Pending Review');
});

test('addImages persists the requested approval and pending flags', async () => {
    let insertedValues = null;
    const repository = createListingRepository({
        async query(sql, params) {
            if (sql.includes('INSERT INTO listing_images')) insertedValues = params[0];
            return [{}];
        }
    });

    await repository.addImages(10, [{
        path: '/pending.png',
        filename: 'pending.png',
        isApproved: false,
        isPending: true
    }]);

    assert.deepEqual(insertedValues, [[10, '/pending.png', 'pending.png', false, true]]);
});

test('active marketplace queries select only approved non-pending photos', async () => {
    let capturedQuery = '';
    const repository = createMarketplaceReadRepository({
        async query(sql) {
            capturedQuery = sql;
            return [[]];
        }
    });

    await repository.getActiveListings();

    assert.match(capturedQuery, /li\.is_approved = TRUE/);
    assert.match(capturedQuery, /li\.is_pending = FALSE/);
});
