import bcrypt from 'bcryptjs';
import { UserDTO } from '../dtos/UserDTO.js';
import { userRepository } from '../repositories/userRepository.js';
import { marketplaceReadRepository } from '../repositories/marketplaceReadRepository.js';
import { isUSPhoneNumber, isUSZipCode } from '../utils/validation.js';

/**
 * Helper: Get user context from session
 */
const getUser = (req) => req.session.userId ? {
    _id: req.session.userId,
    role: req.session.userRole,
    name: req.session.userName
} : null;

// --- 1. VIEW OWN PROFILE ---
export const getProfile = async (req, res) => {
    try {
        const user = await userRepository.findById(req.session.userId);

        if (!user) {
            req.flash('error_msg', 'User not found.');
            return res.redirect('/dashboard');
        }

        // Get user's listing stats
        const stats = await marketplaceReadRepository.getUserListingStats(user.id);

        res.render('profile/index', {
            title: 'My Profile',
            profile: new UserDTO(user),
            stats,
            user: getUser(req)
        });

    } catch (error) {
        console.error('Profile Error:', error);
        req.flash('error_msg', 'Error loading profile.');
        res.redirect('/dashboard');
    }
};

// --- 2. EDIT PROFILE PAGE ---
export const getEditProfile = async (req, res) => {
    try {
        const user = await userRepository.findById(req.session.userId);

        if (!user) {
            req.flash('error_msg', 'User not found.');
            return res.redirect('/dashboard');
        }

        res.render('profile/edit', {
            title: 'Edit Profile',
            profile: user,
            formData: Object.keys(res.locals.formData || {}).length > 0 ? res.locals.formData : user,
            user: getUser(req)
        });

    } catch (error) {
        console.error('Edit Profile Error:', error);
        res.redirect('/profile');
    }
};

// --- 3. UPDATE PROFILE ---
export const postEditProfile = async (req, res) => {
    try {
        const {
            firstName, middleName, lastName,
            phoneNumber, bio, address
        } = req.body;

        const user = await userRepository.findById(req.session.userId);

        if (!user) {
            req.flash('error_msg', 'User not found.');
            return res.redirect('/dashboard');
        }

        const zipCode = address?.zipCode?.trim() || user.address.zipCode;

        if (!isUSZipCode(zipCode)) {
            req.flash('error_msg', 'Zip Code must be a valid US format, like 12345 or 12345-6789.');
            req.flash('formData', req.body);
            return res.redirect('/profile/edit');
        }

        if (!isUSPhoneNumber(phoneNumber || user.phoneNumber)) {
            req.flash('error_msg', 'Phone Number must use US format, like (555) 555-5555.');
            req.flash('formData', req.body);
            return res.redirect('/profile/edit');
        }

        const updatedUser = await userRepository.updateProfile(req.session.userId, {
            firstName: firstName || user.firstName,
            middleName: middleName || '',
            lastName: lastName || user.lastName,
            phoneNumber: phoneNumber || user.phoneNumber,
            bio: bio || '',
            address: {
                street: address?.street || user.address.street,
                city: address?.city || user.address.city,
                state: address?.state || user.address.state,
                zipCode
            }
        });

        // Update session name if changed
        req.session.userName = `${updatedUser.firstName} ${updatedUser.lastName}`;

        req.flash('success_msg', 'Profile updated successfully.');
        res.redirect('/profile');

    } catch (error) {
        console.error('Update Profile Error:', error);
        req.flash('error_msg', 'Error updating profile.');
        req.flash('formData', req.body);
        res.redirect('/profile/edit');
    }
};

// --- 4. CHANGE PASSWORD PAGE ---
export const getChangePassword = (req, res) => {
    res.render('profile/password', {
        title: 'Change Password',
        user: getUser(req)
    });
};

// --- 5. UPDATE PASSWORD ---
export const postChangePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword, confirmPassword } = req.body;

        // Validate new passwords match
        if (newPassword !== confirmPassword) {
            req.flash('error_msg', 'New passwords do not match.');
            return res.redirect('/profile/password');
        }

        // Validate password length
        if (newPassword.length < 8) {
            req.flash('error_msg', 'Password must be at least 8 characters.');
            return res.redirect('/profile/password');
        }

        const user = await userRepository.findById(req.session.userId);

        if (!user) {
            req.flash('error_msg', 'User not found.');
            return res.redirect('/dashboard');
        }

        // Verify current password
        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            req.flash('error_msg', 'Current password is incorrect.');
            return res.redirect('/profile/password');
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await userRepository.updatePassword(user.id, hashedPassword);

        req.flash('success_msg', 'Password changed successfully.');
        res.redirect('/profile');

    } catch (error) {
        console.error('Change Password Error:', error);
        req.flash('error_msg', 'Error changing password.');
        res.redirect('/profile/password');
    }
};

// --- 6. VIEW PUBLIC PROFILE ---
export const getPublicProfile = async (req, res) => {
    try {
        const user = await userRepository.findById(req.params.id);

        if (!user) {
            req.flash('error_msg', 'User not found.');
            return res.redirect('/listings');
        }

        if (user.accountStatus !== 'Active') {
            req.flash('error_msg', 'This profile is not available.');
            return res.redirect('/listings');
        }

        // Get user's active listings
        const listings = await marketplaceReadRepository.getActiveListingsForUser(user.id);

        res.render('profile/public', {
            title: `${user.firstName}'s Profile`,
            profile: user,
            listings,
            user: getUser(req)
        });

    } catch (error) {
        console.error('Public Profile Error:', error);
        req.flash('error_msg', 'Error loading profile.');
        res.redirect('/listings');
    }
};

// --- 7. DELETE OWN ACCOUNT ---
export const deleteAccount = async (req, res) => {
    try {
        const user = await userRepository.findById(req.session.userId);

        if (!user) {
            req.flash('error_msg', 'User not found.');
            return res.redirect('/dashboard');
        }

        if (user.role === 'admin') {
            req.flash('error_msg', 'Admin accounts must be deleted from Admin User Management.');
            return res.redirect('/profile');
        }

        const blockers = await userRepository.getUserDeleteBlockers(user.id);
        const hasBlockers = blockers.ownedListings > 0 ||
            blockers.moderatedListings > 0 ||
            blockers.createdCategories > 0 ||
            blockers.approvedCategories > 0;

        if (hasBlockers) {
            req.flash('error_msg', 'Your account cannot be deleted while it is connected to listings or categories.');
            return res.redirect('/profile');
        }

        await userRepository.updateAccountStatus(user.id, 'Deactivated');

        req.session.destroy((err) => {
            if (err) {
                console.error('Delete Account Session Error:', err);
            }
            res.clearCookie('connect.sid');
            res.redirect('/');
        });

    } catch (error) {
        console.error('Delete Account Error:', error);
        req.flash('error_msg', 'Error deleting account.');
        res.redirect('/profile');
    }
};
