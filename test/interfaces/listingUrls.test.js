import assert from 'node:assert/strict';
import test from 'node:test';
import {
    listingUrl,
    parseListingRouteId,
    slugifyListingTitle
} from '../../src/interfaces/web/view-helpers/listingUrls.js';

test('listingUrl builds a hybrid id-title URL', () => {
    assert.equal(
        listingUrl({ id: 13, title: 'Essential Calculus: 3rd Edition!' }),
        '/listings/13-essential-calculus-3rd-edition'
    );
});

test('listingUrl falls back to the numeric URL when no title is available', () => {
    assert.equal(listingUrl({ _id: 13 }), '/listings/13');
});

test('parseListingRouteId accepts old numeric and new hybrid slug routes', () => {
    assert.equal(parseListingRouteId('13'), '13');
    assert.equal(parseListingRouteId('13-essential-calculus'), '13');
});

test('parseListingRouteId rejects non-id slugs', () => {
    assert.equal(parseListingRouteId('essential-calculus'), null);
    assert.equal(parseListingRouteId('13essential-calculus'), null);
});

test('slugifyListingTitle normalizes punctuation and spacing', () => {
    assert.equal(slugifyListingTitle('  Brian’s Desk Lamp / Like New  '), 'brians-desk-lamp-like-new');
});
