// DTO for creating a new listing
export const CreateListingDTO = (body, userId) => {
    return {
        title: body.title ? body.title.trim() : null,
        description: body.description ? body.description.trim() : null,
        category: body.category || null,
        price: {
            retail: parseFloat(body.retailPrice) || 0,
            asking: parseFloat(body.askingPrice) || 0
        },
        condition: body.condition || 'Good',
        meetupLocation: body.meetupLocation ? body.meetupLocation.trim() : 'Campus Center',
        owner: userId,
        status: 'Draft'
    };
};

// DTO for updating a listing
export const UpdateListingDTO = (body) => {
    const dto = {};

    if (body.title) dto.title = body.title.trim();
    if (body.description) dto.description = body.description.trim();
    if (body.category) dto.category = body.category;
    if (body.retailPrice !== undefined) {
        dto.price = dto.price || {};
        dto.price.retail = parseFloat(body.retailPrice);
    }
    if (body.askingPrice !== undefined) {
        dto.price = dto.price || {};
        dto.price.asking = parseFloat(body.askingPrice);
    }
    if (body.condition) dto.condition = body.condition;
    if (body.meetupLocation) dto.meetupLocation = body.meetupLocation.trim();
    if (body.status) dto.status = body.status;

    return dto;
};

// DTO for public listing display
export class ListingDisplayDTO {
    constructor(listing) {
        this.id = listing._id;
        this.title = listing.title;
        this.description = listing.description;
        this.category = listing.category;
        this.price = listing.price;
        this.savingsPercentage = listing.savingsPercentage ||
            (listing.price.retail > 0
                ? Math.round(((listing.price.retail - listing.price.asking) / listing.price.retail) * 100)
                : 0);
        this.primaryImage = listing.images?.[0]?.path || '/img/placeholder.svg';
        this.images = listing.images || [];
        this.condition = listing.condition;
        this.status = listing.status;
        this.views = listing.views || 0;
        this.favoritesCount = listing.favorites?.length || 0;
        this.meetupLocation = listing.meetupLocation;
        this.owner = listing.owner;
        this.createdAt = listing.createdAt;
        this.updatedAt = listing.updatedAt;
    }
}
