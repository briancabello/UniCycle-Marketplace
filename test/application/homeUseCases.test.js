import test from 'node:test';
import assert from 'node:assert/strict';
import { createHomeUseCases } from '../../src/application/home/homeUseCases.js';
import { supportContent } from '../../data/supportContent.js';

const createUseCases = () => createHomeUseCases({
    marketplaceReadRepository: {},
    siteContent: { hero: {} },
    supportContent
});

test('landing page returns the real listing and category records supplied by the marketplace read model', async () => {
    const categories = [
        { id: 5, name: 'Art Supplies', icon: 'palette', listingCount: 6 },
        { id: 1, name: 'Textbooks', icon: 'book-open', listingCount: 6 }
    ];
    const featuredListings = [{ id: 42, title: 'Real listing' }];
    const requestedLimits = [];
    const useCases = createHomeUseCases({
        marketplaceReadRepository: {
            async getFeaturedActiveListings(limit) {
                requestedLimits.push(['listings', limit]);
                return featuredListings;
            },
            async getActiveCategories(limit) {
                requestedLimits.push(['categories', limit]);
                return categories;
            }
        },
        siteContent: { hero: {} },
        supportContent
    });

    const result = await useCases.getLandingPage();

    assert.equal(result.ok, true);
    assert.equal(result.value.categories, categories);
    assert.equal(result.value.featuredListings, featuredListings);
    assert.deepEqual(requestedLimits, [['listings', 8], ['categories', 24]]);
});

test('landing fallback does not fabricate listing or category records', () => {
    const result = createUseCases().getLandingPageFallback();

    assert.equal(result.ok, true);
    assert.deepEqual(result.value.featuredListings, []);
    assert.deepEqual(result.value.categories, []);
});

test('help article search matches titles, keywords, and article guidance without case sensitivity', () => {
    const useCases = createUseCases();

    const titleResult = useCases.getSupportArticlesPage({ query: 'SAFE CAMPUS MEETUP' });
    const partialPhraseResult = useCases.getSupportArticlesPage({ query: 'safe meetup' });
    const keywordResult = useCases.getSupportArticlesPage({ query: 'verification code' });
    const bodyResult = useCases.getSupportArticlesPage({ query: 'official directory' });

    assert.equal(titleResult.ok, true);
    assert.ok(titleResult.value.articles.some((article) => article.slug === 'plan-a-safe-campus-meetup'));
    assert.ok(partialPhraseResult.value.articles.some((article) => article.slug === 'plan-a-safe-campus-meetup'));
    assert.ok(keywordResult.value.articles.some((article) => article.slug === 'recognize-payment-and-phishing-scams'));
    assert.ok(bodyResult.value.articles.some((article) => article.slug === 'when-a-safety-concern-is-urgent'));
});

test('help article list applies a known category filter and ignores an unknown category', () => {
    const useCases = createUseCases();

    const reports = useCases.getSupportArticlesPage({ category: 'reports-moderation' });
    const unknown = useCases.getSupportArticlesPage({ category: 'not-a-topic' });

    assert.equal(reports.value.selectedCategory.slug, 'reports-moderation');
    assert.ok(reports.value.articles.length > 0);
    assert.ok(reports.value.articles.every((article) => article.category === 'reports-moderation'));
    assert.equal(unknown.value.selectedCategory, null);
    assert.equal(unknown.value.articles.length, supportContent.articles.length);
});

test('help article detail presents category and related article data', () => {
    const useCases = createUseCases();

    const result = useCases.getSupportArticlePage('inspect-before-you-pay');

    assert.equal(result.ok, true);
    assert.equal(result.value.article.categoryDetails.label, 'Buying');
    assert.ok(result.value.article.relatedArticles.length > 0);
    assert.ok(result.value.article.relatedArticles.every((article) => article.slug));
});

test('missing help article returns a stable application failure', () => {
    const useCases = createUseCases();

    const result = useCases.getSupportArticlePage('missing-article');

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'SUPPORT_ARTICLE_NOT_FOUND');
});

test('repo-authored support content has valid category and related-article references', () => {
    const categorySlugs = new Set(supportContent.categories.map((category) => category.slug));
    const articleSlugs = new Set(supportContent.articles.map((article) => article.slug));

    assert.equal(categorySlugs.size, supportContent.categories.length);
    assert.equal(articleSlugs.size, supportContent.articles.length);

    supportContent.articles.forEach((article) => {
        assert.ok(categorySlugs.has(article.category), `${article.slug} has an unknown category`);
        (article.related || []).forEach((slug) => {
            assert.ok(articleSlugs.has(slug), `${article.slug} links to unknown article ${slug}`);
        });
    });

    supportContent.featuredSlugs.forEach((slug) => {
        assert.ok(articleSlugs.has(slug), `featured article ${slug} does not exist`);
    });
});
