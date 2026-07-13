import { LISTING_STATUSES } from '../../../domain/listings/listingRules.js';

export const toCreateListingCommand = (body, ownerId) => ({
    title: body.title ? body.title.trim() : null,
    description: body.description ? body.description.trim() : null,
    category: body.category || null,
    price: {
        retail: parseFloat(body.retailPrice) || 0,
        asking: parseFloat(body.askingPrice) || 0
    },
    condition: body.condition || 'Good',
    meetupLocation: body.meetupLocation ? body.meetupLocation.trim() : 'Campus Center',
    owner: ownerId,
    status: LISTING_STATUSES.DRAFT
});

export const toUpdateListingCommand = (body) => ({
    title: body.title ? body.title.trim() : null,
    description: body.description ? body.description.trim() : null,
    category: body.category || null,
    price: {
        retail: parseFloat(body.retailPrice) || 0,
        asking: parseFloat(body.askingPrice) || 0
    },
    condition: body.condition || null,
    meetupLocation: body.meetupLocation ? body.meetupLocation.trim() : null,
    status: body.status || null
});

export const toUpdateListingStatusCommand = (body) => ({
    status: body.status || null,
    salePrice: body.salePrice === '' || body.salePrice === undefined
        ? null
        : Number(body.salePrice),
    buyerId: body.buyerId === '' || body.buyerId === undefined
        ? null
        : Number(body.buyerId),
    paymentStatus: body.paymentStatus || null,
    paymentMethod: body.paymentMethod || null,
    paymentMethodOther: body.paymentMethodOther ? body.paymentMethodOther.trim() : null
});
