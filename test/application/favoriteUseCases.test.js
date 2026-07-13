import assert from 'node:assert/strict';
import test from 'node:test';
import { createFavoriteUseCases } from '../../src/application/favorites/favoriteUseCases.js';

const currentUser = { id: 7, role: 'student' };

const buildUseCases = ({ listing, favorited = false, calls = {} } = {}) => createFavoriteUseCases({
    listingRepository: {
        findById: async () => listing
    },
    favoriteRepository: {
        isFavorited: async () => favorited,
        remove: async (listingId, userId) => { calls.removed = { listingId, userId }; },
        getSavedListings: async () => []
    },
    unitOfWork: {
        run: (work) => work({
            favoriteRepository: {
                add: async (listingId, userId) => {
                    calls.added = { listingId, userId };
                    return true;
                }
            },
            listingRepository: {
                recordActivityEvent: async (listingId, eventType, actorId) => {
                    calls.activity = { listingId, eventType, actorId };
                }
            }
        })
    }
});

test('toggleFavorite saves an active listing owned by someone else', async () => {
    const calls = {};
    const useCases = buildUseCases({
        listing: { id: 10, status: 'Active', ownerId: 3 },
        favorited: false,
        calls
    });

    const result = await useCases.toggleFavorite(10, currentUser);
    assert.equal(result.ok, true);
    assert.equal(result.value.saved, true);
    assert.deepEqual(calls.added, { listingId: 10, userId: 7 });
    assert.deepEqual(calls.activity, { listingId: 10, eventType: 'Save', actorId: 7 });
});

test('toggleFavorite removes an existing favorite', async () => {
    const calls = {};
    const useCases = buildUseCases({
        listing: { id: 10, status: 'Active', ownerId: 3 },
        favorited: true,
        calls
    });

    const result = await useCases.toggleFavorite(10, currentUser);
    assert.equal(result.ok, true);
    assert.equal(result.value.saved, false);
    assert.deepEqual(calls.removed, { listingId: 10, userId: 7 });
});

test('toggleFavorite rejects missing, unpublished, and own listings', async () => {
    const missing = await buildUseCases({ listing: null }).toggleFavorite(99, currentUser);
    assert.equal(missing.error.code, 'LISTING_NOT_FOUND');

    const draft = await buildUseCases({ listing: { id: 10, status: 'Draft', ownerId: 3 } })
        .toggleFavorite(10, currentUser);
    assert.equal(draft.error.code, 'LISTING_NOT_SAVEABLE');

    const own = await buildUseCases({ listing: { id: 10, status: 'Active', ownerId: 7 } })
        .toggleFavorite(10, currentUser);
    assert.equal(own.error.code, 'OWN_LISTING');
});
