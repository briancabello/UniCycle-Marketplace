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
    }
});
