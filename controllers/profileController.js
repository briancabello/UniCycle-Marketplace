import User from '../models/User.js';
import Listing from '../models/Listing.js';
import bcrypt from 'bcryptjs';
import { UserDTO } from '../dtos/UserDTO.js';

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
        const user = await User.findById(req.session.userId).lean();

        if (!user) {
            req.flash('error_msg', 'User not found.');
            return res.redirect('/dashboard');
        }

        // Get user's listing stats
        const listings = await Listing.find({ owner: user._id }).lean();
        const stats = {
            total: listings.length,
            active: listings.filter(l => l.status === 'Active').length,
            sold: listings.filter(l => l.status === 'Sold').length,
            totalEarnings: listings
                .filter(l => l.status === 'Sold')
                .reduce((sum, l) => sum + (l.price?.asking || 0), 0)
        };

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
        const user = await User.findById(req.session.userId).lean();

        if (!user) {
            req.flash('error_msg', 'User not found.');
            return res.redirect('/dashboard');
        }

        res.render('profile/edit', {
            title: 'Edit Profile',
            profile: user,
            formData: req.flash('formData')[0] || user,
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

        const user = await User.findById(req.session.userId);

        if (!user) {
            req.flash('error_msg', 'User not found.');
            return res.redirect('/dashboard');
        }

        // Update fields
        user.firstName = firstName || user.firstName;
        user.middleName = middleName || '';
        user.lastName = lastName || user.lastName;
        user.phoneNumber = phoneNumber || user.phoneNumber;
        user.bio = bio || '';

        if (address) {
            user.address = {
                street: address.street || user.address.street,
                city: address.city || user.address.city,
                state: address.state || user.address.state,
                zipCode: address.zipCode || user.address.zipCode
            };
        }

        await user.save();

        // Update session name if changed
        req.session.userName = `${user.firstName} ${user.lastName}`;

        req.flash('success_msg', 'Profile updated successfully.');
        res.redirect('/profile');

    } catch (error) {
        console.error('Update Profile Error:', error);

        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(val => val.message);
            req.flash('error_msg', messages[0]);
        } else {
            req.flash('error_msg', 'Error updating profile.');
        }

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

        const user = await User.findById(req.session.userId);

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

        // Hash and save new password
        // const salt = await bcrypt.genSalt(10);
        // user.password = await bcrypt.hash(newPassword, salt);
        user.password = newPassword;
        await user.save();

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
        const user = await User.findById(req.params.id)
            .select('firstName lastName username createdAt bio avatar')
            .lean();

        if (!user) {
            req.flash('error_msg', 'User not found.');
            return res.redirect('/listings');
        }

        // Get user's active listings
        const listings = await Listing.find({
            owner: user._id,
            status: 'Active'
        })
            .populate('category', 'name icon')
            .sort({ createdAt: -1 })
            .lean();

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
