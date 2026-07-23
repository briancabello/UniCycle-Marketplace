const LISTING_PRICE_RANGES = Object.freeze([
    { value: 'any', label: 'Any price' },
    { value: 'free', label: 'Free', maxPrice: '0' },
    { value: 'under-25', label: 'Under $25', maxPrice: '25' },
    { value: '25-50', label: '$25–$50', minPrice: '25', maxPrice: '50' },
    { value: '50-100', label: '$50–$100', minPrice: '50', maxPrice: '100' },
    { value: '100-plus', label: '$100+', minPrice: '100' }
]);

const withSharedBrowseOptions = (definition) => ({
    ...definition,
    priceRanges: LISTING_PRICE_RANGES
});

const LISTING_VIEW_DEFINITIONS = {
    browse: withSharedBrowseOptions({
        key: 'browse',
        path: '/listings',
        navLabel: 'Browse Listings',
        title: 'Browse Listings',
        resultNoun: 'listing',
        emptyTitle: 'Nothing matched your search',
        emptyDescription: 'Adjust the keyword, category, or condition to keep browsing.',
        icon: 'bi-grid'
    }),
    latest: withSharedBrowseOptions({
        key: 'latest',
        path: '/listings/latest',
        navLabel: 'Latest Listings',
        title: 'Latest Listings',
        resultNoun: 'latest listing',
        emptyTitle: 'Fresh posts will show here',
        emptyDescription: 'New campus listings appear here after they are approved.',
        icon: 'bi-clock-history',
        presetFilters: {}
    }),
    budget: withSharedBrowseOptions({
        key: 'budget',
        path: '/listings/budget',
        navLabel: 'Budget Finds',
        title: 'Budget Finds',
        resultNoun: 'budget find',
        emptyTitle: 'Budget finds will show here',
        emptyDescription: 'Clear filters or check again when more students post under $25.',
        icon: 'bi-cash-coin',
        presetFilters: {
            maxPrice: '25',
            sort: 'price_asc'
        }
    }),
    likeNew: withSharedBrowseOptions({
        key: 'likeNew',
        path: '/listings/like-new',
        navLabel: 'Like New',
        title: 'Like New Listings',
        resultNoun: 'Like New listing',
        emptyTitle: 'Like New finds will show here',
        emptyDescription: 'Clear filters or browse the full board for more options.',
        icon: 'bi-stars',
        presetFilters: {
            condition: 'Like New'
        }
    })
};

const LISTING_VIEW_ORDER = ['browse', 'latest', 'budget', 'likeNew'];

const normalizeQueryValue = (value) => {
    if (Array.isArray(value)) {
        return value[0];
    }

    return value;
};

const stripEmptyFilters = (filters) => Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== null && value !== '')
);

export const getListingView = (key = 'browse') => LISTING_VIEW_DEFINITIONS[key] || LISTING_VIEW_DEFINITIONS.browse;

export const getListingViewLinks = () => LISTING_VIEW_ORDER.map((key) => {
    const view = LISTING_VIEW_DEFINITIONS[key];
    return {
        key: view.key,
        label: view.navLabel,
        href: view.path
    };
});

export const toListingViewFilters = (query = {}, viewKey = 'browse') => {
    const view = getListingView(viewKey);
    const filters = { ...(view.presetFilters || {}) };
    const allowedKeys = ['category', 'search', 'sort', 'condition', 'minPrice', 'maxPrice'];
    const requestedPriceRange = normalizeQueryValue(query.priceRange);
    const priceRange = LISTING_PRICE_RANGES.find(({ value }) => value === requestedPriceRange);

    if (priceRange) {
        delete filters.minPrice;
        delete filters.maxPrice;
        filters.priceRange = priceRange.value;

        if (priceRange.minPrice !== undefined) filters.minPrice = priceRange.minPrice;
        if (priceRange.maxPrice !== undefined) filters.maxPrice = priceRange.maxPrice;
    }

    allowedKeys.forEach((key) => {
        if (priceRange && (key === 'minPrice' || key === 'maxPrice')) return;
        if (Object.prototype.hasOwnProperty.call(query, key)) {
            filters[key] = normalizeQueryValue(query[key]);
        }
    });

    return stripEmptyFilters(filters);
};
