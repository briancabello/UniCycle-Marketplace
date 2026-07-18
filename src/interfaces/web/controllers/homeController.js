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
        const campusSecurity = process.env.CAMPUS_SECURITY_PHONE
            ? {
                name: process.env.CAMPUS_SECURITY_NAME || 'Campus security',
                phone: process.env.CAMPUS_SECURITY_PHONE,
                office: process.env.CAMPUS_SECURITY_OFFICE || '',
                hours: process.env.CAMPUS_SECURITY_HOURS || ''
            }
            : null;
        res.render('public/support/safety', {
            ...result.value,
            campusSecurity,
            user: req.user,
            forcePublicLayout: !req.session?.userId
        });
    },

    getSupportHub(req, res) {
        // The Help Centre is for everyone. Logged-in students see the same hub
        // (search, articles, safety) plus their own "My Support Cases" panel and
        // an "View My Support Activity" link — the view already branches on `user`.
        const result = homeUseCases.getSupportHubPage();
        return res.render('public/support/index', {
            ...result.value,
            user: req.user,
            forcePublicLayout: !req.session?.userId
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
            forcePublicLayout: !req.session?.userId
        });
    },

    getSupportArticle(req, res) {
        const result = homeUseCases.getSupportArticlePage(req.params.slug);
        if (!result.ok) {
            return res.status(404).render('404', {
                title: 'Help Article Not Found',
                user: req.user,
                forcePublicLayout: !req.session?.userId
            });
        }

        return res.render('public/support/article', {
            ...result.value,
            user: req.user,
            forcePublicLayout: !req.session?.userId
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
