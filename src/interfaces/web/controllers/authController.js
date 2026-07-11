import {
    preserveSafeFormData,
    syncSessionUser
} from '../session/currentUser.js';

const REDIRECT_BASE_URL = 'http://unicycle.local';

export const isSafeRedirect = (target) => {
    if (typeof target !== 'string' || !target.startsWith('/') || target.startsWith('//') || target.startsWith('/\\')) {
        return false;
    }
    try {
        return new URL(target, REDIRECT_BASE_URL).origin === REDIRECT_BASE_URL;
    } catch {
        return false;
    }
};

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

            const returnTo = req.session.returnTo;
            delete req.session.returnTo;

            if (returnTo && isSafeRedirect(returnTo)) {
                res.redirect(returnTo);
            } else {
                res.redirect('/dashboard');
            }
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
            const result = await authUseCases.requestPasswordReset(req.body);
            // Neutral outcome either way — never reveal whether the email exists.
            req.flash('success_msg', result.value?.message
                || 'If an account exists for that email, a password reset link is on its way.');
            res.redirect('/forgot-password');
        } catch (error) {
            console.error('Request Password Reset Error:', error);
            req.flash('error_msg', 'Unable to process that request. Please try again.');
            res.redirect('/forgot-password');
        }
    },

    async getResetPassword(req, res) {
        if (req.session.userId) {
            return res.redirect('/dashboard');
        }

        const token = req.query.token;
        const result = await authUseCases.validateResetToken(token);
        if (!result.ok) {
            req.flash('error_msg', result.error.message);
            return res.redirect('/forgot-password');
        }

        res.render('auth/reset-password', {
            title: 'Set a new password',
            publicPage: 'auth',
            token
        });
    },

    async postResetPassword(req, res) {
        try {
            const result = await authUseCases.resetPasswordWithToken(req.body);

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                // Recoverable input errors: keep the user on the reset form with the token.
                if (req.body.token && (result.error.code === 'PASSWORD_MISMATCH' || result.error.code === 'WEAK_PASSWORD')) {
                    return res.redirect(`/reset-password?token=${encodeURIComponent(req.body.token)}`);
                }
                return res.redirect('/forgot-password');
            }

            req.flash('success_msg', 'Password updated. You can now log in.');
            res.redirect('/login');
        } catch (error) {
            console.error('Reset Password Error:', error);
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
