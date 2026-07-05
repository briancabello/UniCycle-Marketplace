import { UserDTO } from '../dtos/UserDTO.js';
import {
    clearSessionUser,
    getCurrentUser,
    syncSessionUser
} from '../session/currentUser.js';

export const createProfileController = ({ profileUseCases, authUseCases }) => ({
    async getProfile(req, res) {
        try {
            const result = await profileUseCases.getProfile(req.session.userId);

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                return res.redirect('/dashboard');
            }

            res.render('profile/index', {
                title: 'My Profile',
                profile: new UserDTO(result.value.user),
                stats: result.value.stats,
                user: getCurrentUser(req)
            });
        } catch (error) {
            console.error('Profile Error:', error);
            req.flash('error_msg', 'Error loading profile.');
            res.redirect('/dashboard');
        }
    },

    async getEditProfile(req, res) {
        try {
            const result = await profileUseCases.getProfile(req.session.userId);

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                return res.redirect('/dashboard');
            }

            res.render('profile/edit', {
                title: 'Edit Profile',
                profile: result.value.user,
                formData: Object.keys(res.locals.formData || {}).length > 0
                    ? res.locals.formData
                    : result.value.user,
                user: getCurrentUser(req)
            });
        } catch (error) {
            console.error('Edit Profile Error:', error);
            res.redirect('/profile');
        }
    },

    async postEditProfile(req, res) {
        try {
            const result = await profileUseCases.updateProfile(req.session.userId, req.body);

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                req.flash('formData', req.body);
                return res.redirect('/profile/edit');
            }

            syncSessionUser(req, result.value.user);
            req.flash('success_msg', 'Profile updated successfully.');
            res.redirect('/profile');
        } catch (error) {
            console.error('Update Profile Error:', error);
            req.flash('error_msg', 'Error updating profile.');
            req.flash('formData', req.body);
            res.redirect('/profile/edit');
        }
    },

    getChangePassword(req, res) {
        res.render('profile/password', {
            title: 'Change Password',
            user: getCurrentUser(req)
        });
    },

    async postChangePassword(req, res) {
        try {
            const result = await authUseCases.changePassword(req.session.userId, req.body);

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                return res.redirect('/profile/password');
            }

            req.flash('success_msg', 'Password changed successfully.');
            res.redirect('/profile');
        } catch (error) {
            console.error('Change Password Error:', error);
            req.flash('error_msg', 'Error changing password.');
            res.redirect('/profile/password');
        }
    },

    async getPublicProfile(req, res) {
        try {
            const result = await profileUseCases.getPublicProfile(req.params.id);

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                return res.redirect('/listings');
            }

            res.render('profile/public', {
                title: `${result.value.user.firstName}'s Profile`,
                profile: result.value.user,
                listings: result.value.listings,
                user: getCurrentUser(req)
            });
        } catch (error) {
            console.error('Public Profile Error:', error);
            req.flash('error_msg', 'Error loading profile.');
            res.redirect('/listings');
        }
    },

    async deleteAccount(req, res) {
        try {
            const result = await profileUseCases.deleteOwnAccount(req.session.userId);

            if (!result.ok) {
                req.flash('error_msg', result.error.message);
                return res.redirect('/profile');
            }

            req.session.destroy((err) => {
                if (err) {
                    console.error('Delete Account Session Error:', err);
                    clearSessionUser(req);
                }
                res.clearCookie('connect.sid');
                res.redirect('/');
            });
        } catch (error) {
            console.error('Delete Account Error:', error);
            req.flash('error_msg', 'Error deleting account.');
            res.redirect('/profile');
        }
    }
});
