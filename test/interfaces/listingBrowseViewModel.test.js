import assert from 'node:assert/strict';
import test from 'node:test';
import {
    getListingView,
    getListingViewLinks,
    toListingViewFilters
} from '../../src/interfaces/web/view-models/listingBrowseViewModel.js';

test('listing browse view exposes the shared price presets', () => {
    const browseView = getListingView('browse');

    assert.deepEqual(
        browseView.priceRanges.map(({ value }) => value),
        ['any', 'free', 'under-25', '25-50', '50-100', '100-plus']
    );
});

test('public listing discovery links expose descriptive labels', () => {
    assert.deepEqual(
        getListingViewLinks().map(({ label }) => label),
        ['Browse Listings', 'Latest Listings', 'Up to $25', 'Like New']
    );
});

test('price presets map to the existing minimum and maximum price filters', () => {
    assert.deepEqual(
        toListingViewFilters({ priceRange: 'free' }),
        { priceRange: 'free', maxPrice: '0' }
    );
    assert.deepEqual(
        toListingViewFilters({ priceRange: '25-50' }),
        { priceRange: '25-50', minPrice: '25', maxPrice: '50' }
    );
    assert.deepEqual(
        toListingViewFilters({ priceRange: '100-plus' }),
        { priceRange: '100-plus', minPrice: '100' }
    );
});

test('Any price explicitly clears the Budget Finds price preset', () => {
    assert.deepEqual(
        toListingViewFilters({ priceRange: 'any' }, 'budget'),
        { sort: 'price_asc', priceRange: 'any' }
    );
});

test('legacy minimum and maximum price query values remain supported', () => {
    assert.deepEqual(
        toListingViewFilters({ minPrice: '10', maxPrice: '40' }),
        { minPrice: '10', maxPrice: '40' }
    );
});
