import assert from 'node:assert/strict';
import test from 'node:test';
import {
    getListingValidationError,
    hasListingDetailChanges,
    remainingImageSlots
} from '../../src/domain/listings/listingRules.js';

const validListing = (overrides = {}) => ({
    title: 'Desk Lamp',
    description: 'Warm LED desk lamp for a study space.',
    category: 3,
    price: { retail: 25, asking: 10 },
    isFree: false,
    condition: 'Good',
    meetupLocation: 'Library',
    ...overrides
});

test('getListingValidationError accepts the documented paid listing values', () => {
    assert.equal(getListingValidationError(validListing()), null);
});

test('getListingValidationError requires the explicit Free state for a zero asking price', () => {
    const error = getListingValidationError(validListing({
        price: { retail: 0, asking: 0 }
    }));

    assert.equal(error.field, 'askingPrice');
    assert.equal(
        getListingValidationError(validListing({
            price: { retail: 0, asking: null },
            isFree: true
        })).field,
        'askingPrice'
    );
});

test('getListingValidationError rejects unsupported conditions and long meetup locations', () => {
    assert.equal(
        getListingValidationError(validListing({ condition: 'Excellent' })).field,
        'condition'
    );
    assert.equal(
        getListingValidationError(validListing({ meetupLocation: 'A'.repeat(201) })).field,
        'meetupLocation'
    );
});

test('hasListingDetailChanges normalizes whitespace, prices, ids, and the default meetup', () => {
    const listing = validListing({
        category: { id: 3, name: 'Dorm & Furniture' },
        meetupLocation: ''
    });
    const candidate = validListing({
        title: '  Desk Lamp  ',
        description: ' Warm LED desk lamp for a study space. ',
        category: '3',
        price: { retail: '25.00', asking: '10.0' },
        meetupLocation: 'Campus Center'
    });

    assert.equal(hasListingDetailChanges(listing, candidate), false);
});

test('remainingImageSlots reserves capacity for photos awaiting approval', () => {
    assert.equal(remainingImageSlots({
        images: [{ id: 1 }, { id: 2 }],
        pendingImages: [{ id: 3 }, { id: 4 }]
    }), 1);
});
