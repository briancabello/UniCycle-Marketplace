const LISTING_VIEW_DEFINITIONS = {
    browse: {
        key: 'browse',
        path: '/listings',
        navLabel: 'Browse Listings',
        title: 'Browse Listings',
        eyebrow: 'Campus Board',
        description: 'Search the full student board by category, condition, and price.',
        resultLabel: 'Active student listings',
        emptyTitle: 'No listings match this search',
        emptyDescription: 'Try a different keyword, category, or condition.',
        icon: 'bi-grid'
    },
    latest: {
        key: 'latest',
        path: '/listings/latest',
        navLabel: 'Latest Listings',
        title: 'Latest Listings',
        eyebrow: 'Fresh Posts',
        description: 'Newly approved items from students, ordered by the most recent post.',
        resultLabel: 'Newest posts first',
        emptyTitle: 'No latest listings yet',
        emptyDescription: 'Check back soon. New campus posts appear here after approval.',
        icon: 'bi-clock-history',
        presetFilters: {}
    },
    budget: {
        key: 'budget',
        path: '/listings/budget',
        navLabel: 'Budget Finds',
        title: 'Budget Finds',
        eyebrow: 'Under $25',
        description: 'Low-price campus finds for quick dorm, class, and everyday needs.',
        resultLabel: 'Items at $25 or less',
        emptyTitle: 'No budget finds right now',
        emptyDescription: 'Try clearing filters or checking again when more students post.',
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
        title: 'Like New',
        eyebrow: 'Best Condition',
        description: 'Clean, lightly used items marked Like New by student sellers.',
        resultLabel: 'Like New listings',
        emptyTitle: 'No Like New listings found',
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
