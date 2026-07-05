import { getCurrentUser } from '../session/currentUser.js';

export const createDashboardController = ({ dashboardUseCases }) => ({
    async getDashboard(req, res) {
        try {
            const result = await dashboardUseCases.getDashboard(getCurrentUser(req));

            res.render(result.value.view, {
                title: result.value.title,
                ...result.value.data
            });
        } catch (error) {
            console.error('Dashboard Error:', error);
            req.flash('error_msg', 'Error loading dashboard.');
            res.redirect('/');
        }
    }
});
