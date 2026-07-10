const getListingId = (listing) => listing?._id || listing?.id || listing?.listingId || null;

export const slugifyListingTitle = (title = '') => {
    const slug = String(title)
        .toLowerCase()
        .replace(/['’]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

    return slug;
};

export const listingUrl = (listing) => {
    const id = getListingId(listing);
    if (!id) return '/listings';

    const slug = slugifyListingTitle(listing?.title || listing?.listing?.title || '');
    return slug ? `/listings/${id}-${slug}` : `/listings/${id}`;
};

export const parseListingRouteId = (value) => {
    const match = String(value || '').match(/^(\d+)(?:-|$)/);
    return match ? match[1] : null;
};
