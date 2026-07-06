const LISTING_VIEW_DEFINITIONS = {
    browse: {
        key: 'browse',
        path: '/listings',
        navLabel: 'Browse Listings',
        title: 'The campus board.',
        eyebrow: 'Campus Board',
        description: 'Search the full student board by category, condition, and price. Useful stuff, close enough to pick up between classes.',
        resultLabel: 'Active student listings',
        emptyTitle: 'Nothing matched your search',
        emptyDescription: 'Adjust the keyword, category, or condition to keep browsing.',
        icon: 'bi-grid'
    },
    latest: {
        key: 'latest',
        path: '/listings/latest',
        navLabel: 'Latest Listings',
        title: 'Fresh on the board.',
        eyebrow: 'Fresh Posts',
        description: 'Newly approved items from students, ordered by the most recent post. The good finds usually move first.',
        resultLabel: 'Newest posts first',
        emptyTitle: 'Fresh posts will show here',
        emptyDescription: 'New campus listings appear here after they are approved.',
        icon: 'bi-clock-history',
        presetFilters: {}
    },
    budget: {
        key: 'budget',
        path: '/listings/budget',
        navLabel: 'Budget Finds',
        title: 'Under $25 finds.',
        eyebrow: 'Under $25',
        description: 'Low-price campus finds for quick dorm, class, and everyday needs. Small buys, easy handoffs.',
        resultLabel: 'Items at $25 or less',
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
        title: 'Looks barely used.',
        eyebrow: 'Best Condition',
        description: 'Clean, lightly used items marked Like New by student sellers. Better than new pricing, without the mystery condition.',
        resultLabel: 'Like New listings',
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
