import {
    toCreateListingCommand,
    toUpdateListingCommand,
    toUpdateListingStatusCommand
} from '../commands/listingCommandMapper.js';
import { getCurrentUser } from '../session/currentUser.js';
import { MAX_LISTING_IMAGES } from '../../../domain/listings/listingRules.js';
import {
    getListingView,
    getListingViewLinks,
    toListingViewFilters
} from '../view-models/listingBrowseViewModel.js';
import {
    listingUrl,
    parseListingRouteId
} from '../view-helpers/listingUrls.js';

export const createListingController = ({ listingUseCases, favoriteUseCases }) => {
    const renderBrowseView = async (req, res, viewKey = 'browse') => {
        try {
            const pageMeta = getListingView(viewKey);
            const currentUser = getCurrentUser(req);
            const result = await listingUseCases.browseListings(toListingViewFilters(req.query, pageMeta.key), req.query.page);

            const favoriteIds = (currentUser && currentUser.role === 'student')
                ? await favoriteUseCases.listFavoriteIds(currentUser)
                : [];

            res.render('listings/index', {
                title: pageMeta.title,
                publicPage: 'listings',
                pageMeta,
                listingView: pageMeta.key,
                listingViewLinks: getListingViewLinks(),
                listings: result.value.listings,
                categories: result.value.categories,
                filters: result.value.filters,
                pagination: result.value.pagination,
                baseUrl: pageMeta.path,
                favoriteIds,
                user: currentUser
            });
        } catch (error) {
            console.error('Listings Index Error:', error);
            req.flash('error_msg', 'Error loading listings.');
            res.redirect('/');
        }
    };

    return {
        async getIndex(req, res) {
            return renderBrowseView(req, res);
        },

        async getLatest(req, res) {
            return renderBrowseView(req, res, 'latest');
        },

        async getBudget(req, res) {
            return renderBrowseView(req, res, 'budget');
        },

        async getLikeNew(req, res) {
            return renderBrowseView(req, res, 'likeNew');
        },

    async getDetails(req, res) {
        try {
            const currentUser = getCurrentUser(req);
            const listingId = parseListingRouteId(req.params.id);
            if (!listingId) {
                req.flash('error_msg', 'Listing not found.');
                return res.redirect('/listings');
            }

            const result = await listingUseCases.viewListing(listingId, currentUser);

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                return res.redirect('/listings');
            }

            const canSave = Boolean(currentUser && currentUser.role === 'student' && !result.value.isOwner);
            const isSaved = canSave
                ? await favoriteUseCases.isFavorited(listingId, currentUser)
                : false;

            const favoriteIds = (currentUser && currentUser.role === 'student')
                ? await favoriteUseCases.listFavoriteIds(currentUser)
                : [];

            res.render('listings/details', {
                title: result.value.listing.title,
                listing: result.value.listing,
                relatedListings: result.value.relatedListings,
                isOwner: result.value.isOwner,
                canSave,
                isSaved,
                favoriteIds,
                user: currentUser
            });
        } catch (error) {
            console.error('Listing Details Error:', error);
            req.flash('error_msg', 'Error loading listing details.');
            res.redirect('/listings');
        }
    },

    async postToggleFavorite(req, res) {
        const isAjax = req.headers['x-requested-with'] === 'XMLHttpRequest';
        let isSuccess = false;
        try {
            const result = await favoriteUseCases.toggleFavorite(req.params.id, getCurrentUser(req));
            isSuccess = result.ok;
            if (!isAjax) {
                req.flash(result.ok ? 'success_msg' : 'error_msg',
                    result.ok ? result.value.message : result.error.message);
            }
        } catch (error) {
            console.error('Toggle Favorite Error:', error);
            if (!isAjax) {
                req.flash('error_msg', 'Unable to update saved items. Please try again.');
            }
        }

        if (isAjax) {
            return res.json({ success: isSuccess });
        }

        const backTo = req.get('referer');
        res.redirect(backTo || `/listings/${req.params.id}`);
    },

    async getSavedListings(req, res) {
        try {
            const result = await favoriteUseCases.getSavedListings(getCurrentUser(req));

            res.render('listings/saved', {
                title: 'Saved Items',
                listings: result.value.listings,
                user: getCurrentUser(req)
            });
        } catch (error) {
            console.error('Saved Listings Error:', error);
            req.flash('error_msg', 'Error loading saved items.');
            res.redirect('/dashboard');
        }
    },

    async getCreateListing(req, res) {
        try {
            const result = await listingUseCases.getCreateListingForm();

            res.render('listings/create', {
                title: 'List an Item',
                categories: result.value.categories,
                conditions: result.value.conditions,
                formData: req.flash('formData')[0] || {},
                formErrorField: req.flash('formErrorField')[0] || '',
                user: getCurrentUser(req)
            });
        } catch (error) {
            console.error('Create Listing Error:', error);
            res.redirect('/dashboard');
        }
    },

    async postCreateListing(req, res) {
        try {
            const result = await listingUseCases.createListing(toCreateListingCommand(req.body, req.session.userId));

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                req.flash('formData', req.body);
                req.flash(
                    'formErrorField',
                    result.error.details?.field || (result.error.code === 'INVALID_CATEGORY' ? 'category' : '')
                );
                return res.redirect('/listings/create');
            }

            req.flash('success_msg', 'Item draft created. Now upload your images.');
            res.redirect(`/listings/upload/${result.value.listing._id}?created=1`);
        } catch (error) {
            console.error('Create Listing Error:', error);
            req.flash('error_msg', 'Error creating listing. Please try again.');
            req.flash('formData', req.body);
            res.redirect('/listings/create');
        }
    },

    async getEditListing(req, res) {
        try {
            const result = await listingUseCases.getEditableListing(req.params.id, getCurrentUser(req));

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                return res.redirect('/dashboard');
            }

            const formData = req.flash('formData')[0] || null;

            res.render('listings/edit', {
                title: 'Edit Listing',
                listing: result.value.listing,
                categories: result.value.categories,
                conditions: result.value.conditions,
                formData,
                user: getCurrentUser(req)
            });
        } catch (error) {
            console.error('Edit Listing Error:', error);
            res.redirect('/dashboard');
        }
    },

    async postEditListing(req, res) {
        try {
            const result = await listingUseCases.updateListing(
                req.params.id,
                toUpdateListingCommand(req.body),
                getCurrentUser(req)
            );

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                if (['INVALID_LISTING', 'INVALID_CATEGORY', 'NO_LISTING_CHANGES'].includes(result.error.code)) {
                    req.flash('formData', req.body);
                    return res.redirect(`/listings/edit/${req.params.id}`);
                }
                return res.redirect('/dashboard');
            }

            req.flash(
                'success_msg',
                result.value.pendingReview
                    ? 'Listing changes submitted for review.'
                    : 'Listing updated successfully.'
            );
            res.redirect(listingUrl(result.value.listing));
        } catch (error) {
            console.error('Edit Listing Error:', error);
            req.flash('error_msg', 'Error updating listing.');
            res.redirect(`/listings/edit/${req.params.id}`);
        }
    },

    async deleteListing(req, res) {
        const returnTo = req.body.returnTo === '/listings/my-listings?status=Draft'
            ? req.body.returnTo
            : '/dashboard';

        try {
            const result = await listingUseCases.deleteListing(req.params.id, getCurrentUser(req));

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                return res.redirect(returnTo);
            }

            req.flash('success_msg', 'Listing deleted successfully.');
            res.redirect(returnTo);
        } catch (error) {
            console.error('Delete Listing Error:', error);
            req.flash('error_msg', 'Error deleting listing.');
            res.redirect(returnTo);
        }
    },

    async getUploadImages(req, res) {
        try {
            const result = await listingUseCases.getUploadListing(req.params.id, getCurrentUser(req));

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                return res.redirect('/dashboard');
            }

            res.render('listings/upload', {
                title: 'Upload Images',
                listing: result.value.listing,
                user: getCurrentUser(req),
                maxListingImages: MAX_LISTING_IMAGES,
                createdFromListingForm: req.query.created === '1'
            });
        } catch (error) {
            console.error('Upload Page Error:', error);
            res.redirect('/dashboard');
        }
    },

    async postUploadImages(req, res) {
        try {
            const result = await listingUseCases.uploadListingImages(
                req.params.id,
                req.files || [],
                req.body,
                getCurrentUser(req)
            );

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                return res.redirect(result.error.code === 'IMAGE_REQUIRED' || result.error.code === 'IMAGE_LIMIT_EXCEEDED'
                    ? `/listings/upload/${req.params.id}`
                    : '/dashboard');
            }

            const uploadedPhotoLabel = result.value.uploadedCount === 1 ? 'photo' : 'photos';
            req.flash('success_msg', result.value.submittedOnly
                ? 'Listing submitted for review.'
                : result.value.submittedForReview
                    ? `${result.value.uploadedCount} ${uploadedPhotoLabel} uploaded. Your listing is now pending review.`
                    : result.value.pendingReview
                        ? `${result.value.uploadedCount} ${uploadedPhotoLabel} uploaded and sent for review. Your approved photos remain public until review is complete.`
                        : `${result.value.uploadedCount} ${uploadedPhotoLabel} uploaded.`);
            res.redirect('/listings/my-listings');
        } catch (error) {
            console.error('Upload Error:', error);
            req.flash('error_msg', 'Error uploading images. Please try again.');
            res.redirect(`/listings/upload/${req.params.id}`);
        }
    },

    async deleteImage(req, res) {
        try {
            const result = await listingUseCases.deleteListingImage(
                req.params.id,
                req.params.imageId,
                getCurrentUser(req)
            );

            if (!result.ok) {
                const status = result.error.code === 'LISTING_FORBIDDEN'
                    ? 403
                    : ['LAST_APPROVED_IMAGE_REQUIRED', 'LAST_SUBMITTED_IMAGE_REQUIRED'].includes(result.error.code)
                        ? 409
                        : 404;
                return res.status(status).json({ error: result.error.message });
            }

            res.json({ success: true });
        } catch (error) {
            console.error('Delete Image Error:', error);
            res.status(500).json({ error: 'Error deleting image' });
        }
    },

    async updateStatus(req, res) {
        try {
            const result = await listingUseCases.updateListingStatus(
                req.params.id,
                toUpdateListingStatusCommand(req.body),
                getCurrentUser(req)
            );

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                return res.redirect('/listings/my-listings');
            }

            req.flash('success_msg', req.body.status === 'Sold'
                ? 'Listing marked as sold with its sale details recorded.'
                : `Listing marked as ${req.body.status}.`);
            res.redirect('/listings/my-listings');
        } catch (error) {
            console.error('Status Update Error:', error);
            req.flash('error_msg', 'Error updating status.');
            res.redirect('/listings/my-listings');
        }
    },

    async getMyListings(req, res) {
        try {
            const { status, sort } = req.query;
            const result = await listingUseCases.getMyListings(req.session.userId, { status, sort });

            res.render('listings/my-listings', {
                title: 'My Listings',
                listings: result.value.listings,
                stats: result.value.stats,
                filters: result.value.filters,
                user: getCurrentUser(req)
            });
        } catch (error) {
            console.error('My Listings Error:', error);
            req.flash('error_msg', 'Error loading your listings.');
            res.redirect('/dashboard');
        }
    }
    };
};
