import { LISTING_STATUSES } from '../../../domain/listings/listingRules.js';

const isChecked = (value) => value === true || value === '1' || value === 'on';

const optionalPrice = (value) => {
    if (value === undefined || value === null || String(value).trim() === '') return 0;
    return Number(value);
};

const requiredPrice = (value) => {
    if (value === undefined || value === null || String(value).trim() === '') return null;
    return Number(value);
};

const toListingDetails = (body) => {
    const isFree = isChecked(body.isFree);

    return {
        title: body.title ? body.title.trim() : null,
        description: body.description ? body.description.trim() : null,
        category: body.category || null,
        price: {
            retail: optionalPrice(body.retailPrice),
            asking: isFree ? 0 : requiredPrice(body.askingPrice)
        },
        isFree,
        condition: body.condition || null,
        meetupLocation: body.meetupLocation?.trim() || 'Campus Center'
    };
};

export const toCreateListingCommand = (body, ownerId) => ({
    ...toListingDetails(body),
    condition: body.condition || 'Good',
    owner: ownerId,
    status: LISTING_STATUSES.DRAFT
});

export const toUpdateListingCommand = (body) => ({
    ...toListingDetails(body),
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
