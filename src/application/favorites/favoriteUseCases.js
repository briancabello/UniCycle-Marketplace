import { fail, ok } from '../../shared/result.js';
import { LISTING_ACTIVITY_TYPES } from '../../domain/listings/listingRules.js';

export const createFavoriteUseCases = ({ favoriteRepository, listingRepository, unitOfWork }) => ({
    async toggleFavorite(listingId, currentUser) {
        const listing = await listingRepository.findById(listingId);
        if (!listing) {
            return fail('Listing not found.', 'LISTING_NOT_FOUND');
        }

        if (listing.status !== 'Active' && listing.status !== 'Sold') {
            return fail('Only published listings can be saved.', 'LISTING_NOT_SAVEABLE');
        }

        const ownerId = listing.ownerId ?? listing.owner?.id;
        if (ownerId && ownerId.toString() === currentUser.id.toString()) {
            return fail('You cannot save your own listing.', 'OWN_LISTING');
        }

        const alreadySaved = await favoriteRepository.isFavorited(listingId, currentUser.id);
        if (alreadySaved) {
            await favoriteRepository.remove(listingId, currentUser.id);
            return ok({ saved: false, message: 'Removed from saved items.' });
        }

        await unitOfWork.run(async ({
            favoriteRepository: transactionalFavoriteRepository,
            listingRepository: transactionalListingRepository
        }) => {
            const added = await transactionalFavoriteRepository.add(listingId, currentUser.id);
            if (added) {
                await transactionalListingRepository.recordActivityEvent(
                    listing.id,
                    LISTING_ACTIVITY_TYPES.SAVE,
                    currentUser.id
                );
            }
        });
        return ok({ saved: true, message: 'Added to saved items.' });
    },

    async getSavedListings(currentUser) {
        const listings = await favoriteRepository.getSavedListings(currentUser.id);
        return ok({ listings });
    },

    async isFavorited(listingId, currentUser) {
        if (!currentUser) return false;
        return favoriteRepository.isFavorited(listingId, currentUser.id);
    },

    async listFavoriteIds(currentUser) {
        if (!currentUser) return [];
        return favoriteRepository.getFavoriteListingIds(currentUser.id);
    }
});
