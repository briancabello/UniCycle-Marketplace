export const createHomeController = ({ homeUseCases }) => ({
    async getHome(req, res) {
        try {
            const result = await homeUseCases.getLandingPage();

            res.render('index', {
                ...result.value,
                user: req.user
            });
        } catch (error) {
            console.error('Home Error:', error);
            const fallback = homeUseCases.getLandingPageFallback();
            res.render('index', {
                ...fallback.value,
                user: req.user
            });
        }
    },

    getHowItWorks(req, res) {
        const result = homeUseCases.getHowItWorksPage();
        res.render('public/how-it-works', {
            ...result.value,
            user: req.user
        });
    },

    getSafetyTips(req, res) {
        const result = homeUseCases.getSafetyCentrePage();
        res.render('public/support/safety', {
            ...result.value,
            user: req.user,
            forcePublicLayout: true
        });
    },

    getSupportHub(req, res) {
        const result = homeUseCases.getSupportHubPage();
        res.render('public/support/index', {
            ...result.value,
            user: req.user,
            forcePublicLayout: true
        });
    },

    getSupportArticles(req, res) {
        const result = homeUseCases.getSupportArticlesPage({
            query: req.query.q,
            category: req.query.category
        });
        res.render('public/support/articles', {
            ...result.value,
            user: req.user,
            forcePublicLayout: true
        });
    },

    getSupportArticle(req, res) {
        const result = homeUseCases.getSupportArticlePage(req.params.slug);
        if (!result.ok) {
            return res.status(404).render('404', {
                title: 'Help Article Not Found',
                user: req.user,
                forcePublicLayout: true
            });
        }

        return res.render('public/support/article', {
            ...result.value,
            user: req.user,
            forcePublicLayout: true
        });
    },

    getTerms(req, res) {
        const result = homeUseCases.getLegalPage('terms');
        res.render('public/legal-page', {
            ...result.value,
            user: req.user
        });
    },

    getPrivacy(req, res) {
        const result = homeUseCases.getLegalPage('privacy');
        res.render('public/legal-page', {
            ...result.value,
            user: req.user
        });
    },

    getCookies(req, res) {
        const result = homeUseCases.getLegalPage('cookies');
        res.render('public/legal-page', {
            ...result.value,
            user: req.user
        });
    }
});
