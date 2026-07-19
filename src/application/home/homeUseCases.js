import { fail, ok } from '../../shared/result.js';

const legalPages = {
    terms: {
        title: 'Terms',
        eyebrow: 'Fine Print',
        headline: 'Terms for using UniCycle.',
        intro: 'UniCycle is a student marketplace for campus handoffs. These terms explain the basic rules for listings, accounts, trades, and platform use.',
        updatedAt: 'July 2026',
        sections: [
            {
                title: 'Use the marketplace honestly',
                body: 'Post real items, use accurate photos, describe condition clearly, and keep prices and meetup details understandable. Do not post illegal, unsafe, counterfeit, restricted, or misleading items.'
            },
            {
                title: 'Accounts are your responsibility',
                body: 'Keep your login details private and use information you are allowed to share. You are responsible for activity tied to your account and for keeping your profile details current.'
            },
            {
                title: 'Student trades happen between users',
                body: 'UniCycle helps students discover listings and coordinate campus handoffs. Buyers and sellers are responsible for checking items, agreeing on price, choosing payment, and completing the exchange.'
            },
            {
                title: 'Listings can be reviewed or removed',
                body: 'We may review, hide, reject, or remove listings that appear unsafe, inaccurate, spammy, off-topic, or against these terms. We may also limit accounts that misuse the board.'
            },
            {
                title: 'No platform fees',
                body: 'UniCycle does not charge platform fees for student trades. Any payment for an item is handled directly between buyer and seller.'
            },
            {
                title: 'Use common sense at meetups',
                body: 'Meet in visible campus locations, inspect items before paying, and walk away from rushed or unclear trades. Safety guidance is part of using the marketplace responsibly.'
            }
        ]
    },
    privacy: {
        title: 'Privacy',
        eyebrow: 'Your Data',
        headline: 'Privacy in plain language.',
        intro: 'UniCycle only needs enough information to run student accounts, listings, messages, moderation, and basic marketplace safety.',
        updatedAt: 'July 2026',
        sections: [
            {
                title: 'Information you provide',
                body: 'We collect account details, profile information, listing content, uploaded images, categories, prices, item condition, and contact details you choose to share.'
            },
            {
                title: 'Information created by use',
                body: 'We may store activity such as listing views, listing status, session data, moderation actions, timestamps, and basic request information needed to keep the app working.'
            },
            {
                title: 'How information is used',
                body: 'We use information to show listings, manage accounts, support moderation, protect the board from misuse, improve reliability, and help students complete campus trades.'
            },
            {
                title: 'What is visible to others',
                body: 'Public listings can show item details, images, price, condition, category, seller profile information, and other details needed for buyers to evaluate the item.'
            },
            {
                title: 'What we do not sell',
                body: 'UniCycle does not sell student personal information. The project is built around a no platform fee marketplace model.'
            },
            {
                title: 'Your choices',
                body: 'You can update profile details, edit listings, remove images, mark listings unavailable, or contact us if something should be corrected or removed.'
            }
        ]
    },
    cookies: {
        title: 'Cookies',
        eyebrow: 'Browser Storage',
        headline: 'Cookies that keep the app usable.',
        intro: 'UniCycle uses essential cookies and local browser storage to keep sessions, preferences, and basic app behavior working.',
        updatedAt: 'July 2026',
        sections: [
            {
                title: 'Essential session cookies',
                body: 'Session cookies keep you logged in, protect account routes, and help the server remember your current visit. The app cannot work properly without them.'
            },
            {
                title: 'Preference storage',
                body: 'The interface may store choices such as theme preference in your browser so the app feels consistent when you return.'
            },
            {
                title: 'No ad tracking cookies',
                body: 'UniCycle does not rely on advertising cookies or cross-site ad tracking for the marketplace experience.'
            },
            {
                title: 'Managing cookies',
                body: 'You can clear or block cookies in your browser settings. If you block essential cookies, login and account features may stop working.'
            }
        ]
    }
};

const normalizeSearchTerm = (value = '') => String(value).trim().toLowerCase();

const matchesSearchQuery = (searchText, query) => normalizeSearchTerm(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => searchText.includes(term));

const articleSearchText = (article) => [
    article.title,
    article.summary,
    ...(article.keywords || []),
    ...(article.sections || []).flatMap((section) => [
        section.heading,
        ...(section.paragraphs || []),
        ...(section.steps || [])
    ])
].join(' ').toLowerCase();

export const createHomeUseCases = ({ marketplaceReadRepository, siteContent, supportContent }) => {
    const categoriesBySlug = new Map(supportContent.categories.map((category) => [category.slug, category]));
    const articlesBySlug = new Map(supportContent.articles.map((article) => [article.slug, article]));

    const presentArticle = (article) => ({
        ...article,
        categoryDetails: categoriesBySlug.get(article.category),
        relatedArticles: (article.related || [])
            .map((slug) => articlesBySlug.get(slug))
            .filter(Boolean)
    });

    const filterArticles = ({ query = '', category = '' } = {}) => {
        const normalizedQuery = normalizeSearchTerm(query);
        const normalizedCategory = normalizeSearchTerm(category);

        return supportContent.articles
            .filter((article) => !normalizedCategory || article.category === normalizedCategory)
            .filter((article) => !normalizedQuery || matchesSearchQuery(articleSearchText(article), normalizedQuery))
            .map(presentArticle);
    };

    return {
        async getLandingPage() {
            const featuredListings = await marketplaceReadRepository.getFeaturedActiveListings(8);
            const categories = await marketplaceReadRepository.getActiveCategories(24);

            return ok({
                title: 'Home',
                hero: siteContent.hero,
                featuredListings,
                categories
            });
        },

        getLandingPageFallback() {
            return ok({
                title: 'Home',
                hero: siteContent.hero,
                featuredListings: [],
                categories: []
            });
        },

        getHowItWorksPage() {
            return ok({
                title: 'How It Works',
                eyebrow: 'Campus trade, without the runaround',
                headline: 'Post it, agree, meet on campus.',
                intro: 'UniCycle is built for student-to-student exchanges: quick listings, clear messages, and meetups that stay close to campus life.',
                steps: [
                    {
                        number: '01',
                        title: 'List the item',
                        body: 'Add the name, price, condition, category, meetup preference, and a few photos. Drafts stay private until images are uploaded and the listing is submitted.'
                    },
                    {
                        number: '02',
                        title: 'Get reviewed',
                        body: 'Listings go through a simple moderation pass before they appear publicly, so the board stays useful and less noisy.'
                    },
                    {
                        number: '03',
                        title: 'Agree with the buyer',
                        body: 'Use the listing details and seller contact to settle price, timing, and location before meeting.'
                    },
                    {
                        number: '04',
                        title: 'Meet and trade',
                        body: 'Choose a visible campus spot, complete the handoff, then mark the listing sold or private when it is no longer available.'
                    }
                ],
                notes: [
                    'No platform fees.',
                    'Campus-first categories.',
                    'Seller profiles and listing status keep the board readable.'
                ]
            });
        },

        getSupportHubPage() {
            return ok({
                title: 'Help Centre',
                publicPage: 'support',
                categories: supportContent.categories,
                featuredArticles: supportContent.featuredSlugs
                    .map((slug) => articlesBySlug.get(slug))
                    .filter(Boolean)
                    .map(presentArticle),
                searchIndex: supportContent.articles.map((article) => ({
                    slug: article.slug,
                    title: article.title,
                    summary: article.summary,
                    category: categoriesBySlug.get(article.category)?.label || article.category,
                    searchText: articleSearchText(article)
                }))
            });
        },

        getSupportArticlesPage(filters = {}) {
            const normalizedCategory = normalizeSearchTerm(filters.category);
            const selectedCategory = normalizedCategory ? categoriesBySlug.get(normalizedCategory) : null;

            return ok({
                title: 'Help Articles',
                publicPage: 'support',
                query: String(filters.query || '').trim(),
                selectedCategory: selectedCategory || null,
                categories: supportContent.categories,
                articles: filterArticles({
                    query: filters.query,
                    category: selectedCategory?.slug || ''
                })
            });
        },

        getSupportArticlePage(slug) {
            const article = articlesBySlug.get(String(slug || '').trim());
            if (!article) {
                return fail('Help article not found.', 'SUPPORT_ARTICLE_NOT_FOUND');
            }

            return ok({
                title: article.title,
                publicPage: 'support',
                article: presentArticle(article)
            });
        },

        getSafetyCentrePage() {
            return ok({
                title: 'Safety Centre',
                publicPage: 'support',
                priorityArticles: [
                    'plan-a-safe-campus-meetup',
                    'recognize-payment-and-phishing-scams',
                    'when-a-safety-concern-is-urgent',
                    'report-a-listing-or-conversation'
                ].map((slug) => articlesBySlug.get(slug)).filter(Boolean).map(presentArticle)
            });
        },

        getLegalPage(pageKey) {
            return ok({
                publicPage: 'legal',
                ...legalPages[pageKey]
            });
        }
    };
};
