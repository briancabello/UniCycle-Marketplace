import {
    preserveSafeFormData,
    syncSessionUser
} from '../session/currentUser.js';

export const createAuthController = ({ authUseCases }) => ({
    getRegister(req, res) {
        if (req.session.userId) {
            return res.redirect('/dashboard');
        }

        res.render('auth/register', {
            title: 'Start Selling',
            publicPage: 'auth'
        });
    },

    getLogin(req, res) {
        if (req.session.userId) {
            return res.redirect('/dashboard');
        }

        res.render('auth/login', {
            title: 'Login',
            publicPage: 'auth'
        });
    },

    async registerUser(req, res) {
        try {
            const result = await authUseCases.registerUser(req.body);

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                preserveSafeFormData(req, ['password', 'confirmPassword']);
                return res.redirect('/register');
            }

            req.flash('success_msg', 'Account created. You can now log in.');
            res.redirect('/login');
        } catch (error) {
            console.error('Registration Error:', error);
            preserveSafeFormData(req, ['password', 'confirmPassword']);
            req.flash('error_msg', 'An error occurred during registration.');
            res.redirect('/register');
        }
    },

    async loginUser(req, res) {
        try {
            const result = await authUseCases.loginUser(req.body);

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                return res.redirect('/login');
            }

            syncSessionUser(req, result.value.user);
            req.flash('success_msg', 'Welcome back.');
            res.redirect('/dashboard');
        } catch (error) {
            console.error('Login Error:', error);
            req.flash('error_msg', 'An error occurred during login.');
            res.redirect('/login');
        }
    },

    getForgotPassword(req, res) {
        if (req.session.userId) {
            return res.redirect('/dashboard');
        }

        res.render('auth/forgot-password', {
            title: 'Reset Password',
            publicPage: 'auth'
        });
    },

    async postForgotPassword(req, res) {
        try {
            const result = await authUseCases.resetPassword(req.body);

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                preserveSafeFormData(req, ['newPassword', 'confirmPassword']);
                return res.redirect('/forgot-password');
            }

            req.flash('success_msg', 'Password updated. You can now log in.');
            res.redirect('/login');
        } catch (error) {
            console.error('Forgot Password Error:', error);
            preserveSafeFormData(req, ['newPassword', 'confirmPassword']);
            req.flash('error_msg', 'Unable to reset password. Please try again.');
            res.redirect('/forgot-password');
        }
    },

    logoutUser(req, res) {
        req.session.destroy((err) => {
            if (err) {
                console.error('Logout Error:', err);
                return res.redirect('/dashboard');
            }
            res.clearCookie('connect.sid');
            res.redirect('/');
        });
    }
});
