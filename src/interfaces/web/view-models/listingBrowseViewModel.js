const LISTING_VIEW_DEFINITIONS = {
    browse: {
        key: 'browse',
        path: '/listings',
        navLabel: 'Browse Listings',
        title: 'Browse Listings',
        resultNoun: 'listing',
        emptyTitle: 'Nothing matched your search',
        emptyDescription: 'Adjust the keyword, category, or condition to keep browsing.',
        icon: 'bi-grid'
    },
    latest: {
        key: 'latest',
        path: '/listings/latest',
        navLabel: 'Latest Listings',
        title: 'Latest Listings',
        resultNoun: 'latest listing',
        emptyTitle: 'Fresh posts will show here',
        emptyDescription: 'New campus listings appear here after they are approved.',
        icon: 'bi-clock-history',
        presetFilters: {}
    },
    budget: {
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
    },
    likeNew: {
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
    }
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

    allowedKeys.forEach((key) => {
        if (Object.prototype.hasOwnProperty.call(query, key)) {
            filters[key] = normalizeQueryValue(query[key]);
        }
    });

    return stripEmptyFilters(filters);
};
