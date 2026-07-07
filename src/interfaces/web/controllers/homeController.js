export const createHomeController = ({ homeUseCases }) => ({
    async getHome(req, res) {
        if (req.session && req.session.userId) {
            return res.redirect('/dashboard');
        }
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
        const result = homeUseCases.getSafetyTipsPage();
        res.render('public/safety-tips', {
            ...result.value,
            user: req.user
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
