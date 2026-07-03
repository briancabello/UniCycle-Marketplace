// import User from '../models/User.js';
// import bcrypt from 'bcryptjs';

// /**
//  * GET: Show Register Page
//  * Renders the registration form
//  */
// export const getRegister = (req, res) => {
//     // If user is already logged in, send them to dashboard
//     if (req.session.userId) {
//         return res.redirect('/dashboard');
//     }

//     // Pass 'formData' if it exists (for repopulating fields on error)
//     const formData = req.flash('formData')[0] || {};

//     res.render('auth/register', {
//         title: 'Join Campus',
//         formData
//     });
// };

// /**
//  * GET: Show Login Page
//  * Renders the login form
//  */
// export const getLogin = (req, res) => {
//     // If user is already logged in, send them to dashboard
//     if (req.session.userId) {
//         return res.redirect('/dashboard');
//     }

//     res.render('auth/login', {
//         title: 'Login'
//     });
// };

// /**
//  * POST: Register User
//  * Handles creation of new student accounts
//  */
// export const registerUser = async (req, res) => {
//     try {
//         const {
//             firstName, middleName, lastName,
//             username, email, password, confirmPassword,
//             dateOfBirth, phoneNumber, address
//         } = req.body;

//         // 1. Password Confirmation Check
//         if (password !== confirmPassword) {
//             req.flash('error_msg', 'Passwords do not match.');
//             req.flash('formData', req.body);
//             return res.redirect('/register');
//         }

//         // 2. Check if User/Email already exists
//         const userExists = await User.findOne({ $or: [{ email }, { username }] });
//         if (userExists) {
//             req.flash('error_msg', 'Email or Username already registered.');
//             req.flash('formData', req.body);
//             return res.redirect('/register');
//         }

//         // 3. Hash Password
//         const salt = await bcrypt.genSalt(10);
//         const hashedPassword = await bcrypt.hash(password, salt);

//         // 4. Create User (Default role is student per BR-001)
//         const newUser = new User({
//             firstName,
//             middleName,
//             lastName,
//             username,
//             email,
//             password: hashedPassword,
//             dateOfBirth,
//             phoneNumber,
//             address,
//             role: 'student'
//         });

//         await newUser.save();

//         req.flash('success_msg', 'Account created! You can now login.');
//         res.redirect('/login');

//     } catch (error) {
//         console.error('Registration Error:', error);
//         req.flash('formData', req.body);

//         if (error.name === 'ValidationError') {
//             const messages = Object.values(error.errors).map(val => val.message);
//             req.flash('error_msg', messages[0]);
//         } else {
//             req.flash('error_msg', 'An error occurred during registration.');
//         }

//         res.redirect('/register');
//     }
// };

// /**
//  * POST: Login User
//  * Validates credentials and establishes session
//  */
// export const loginUser = async (req, res) => {
//     try {
//         const { email, password } = req.body;

//         // Find user by email
//         const user = await User.findOne({ email });
//         if (!user) {
//             req.flash('error_msg', 'Invalid email or password.');
//             return res.redirect('/login');
//         }

//         // Compare Hashed Passwords
//         const isMatch = await bcrypt.compare(password, user.password);
//         if (!isMatch) {
//             req.flash('error_msg', 'Invalid email or password.');
//             return res.redirect('/login');
//         }

//         // Establish Session Data
//         req.session.userId = user._id;
//         req.session.userName = user.firstName + ' ' + user.lastName;
//         req.session.userRole = user.role;

//         // Update Last Login Metadata
//         user.lastLogin = Date.now();
//         await user.save();

//         req.flash('success_msg', 'Welcome back!');

//         // Redirect to the dashboard route
//         res.redirect('/dashboard');

//     } catch (err) {
//         console.error('Login Error:', err);
//         req.flash('error_msg', 'An error occurred during login.');
//         res.redirect('/login');
//     }
// };

// /**
//  * GET: Logout User
//  * Destroys session and clears cookies
//  */
// export const logoutUser = (req, res) => {
//     req.session.destroy((err) => {
//         if (err) {
//             console.error('Logout Error:', err);
//             return res.redirect('/dashboard');
//         }
//         res.clearCookie('connect.sid');
//         res.redirect('/');
//     });
// };

import bcrypt from 'bcryptjs';
import { userRepository } from '../repositories/userRepository.js';
import { isUSPhoneNumber, isUSZipCode } from '../utils/validation.js';

const preserveRegistrationForm = (req) => {
    const { password, confirmPassword, ...safeFormData } = req.body;
    req.flash('formData', safeFormData);
};

const preserveForgotPasswordForm = (req) => {
    const { newPassword, confirmPassword, ...safeFormData } = req.body;
    req.flash('formData', safeFormData);
};

const formatDateInputValue = (date) => {
    if (!date) return '';
    if (typeof date === 'string') return date.split('T')[0];

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

/**
 * GET: Show Register Page
 * Renders the registration form
 */
export const getRegister = (req, res) => {
    // If user is already logged in, send them to dashboard
    if (req.session.userId) {
        return res.redirect('/dashboard');
    }

    res.render('auth/register', {
        title: 'Join Campus'
    });
};

/**
 * GET: Show Login Page
 * Renders the login form
 */
export const getLogin = (req, res) => {
    // If user is already logged in, send them to dashboard
    if (req.session.userId) {
        return res.redirect('/dashboard');
    }

    res.render('auth/login', {
        title: 'Login'
    });
};

/**
 * POST: Register User
 * Handles creation of new student accounts
 */
export const registerUser = async (req, res) => {
    try {
        const {
            firstName, middleName, lastName,
            username, email, password, confirmPassword,
            dateOfBirth, phoneNumber, address
        } = req.body;
        const normalizedUsername = username?.trim().toLowerCase();
        const normalizedEmail = email?.trim().toLowerCase();
        const normalizedZipCode = address?.zipCode?.trim();

        if (!firstName || !lastName || !normalizedUsername || !normalizedEmail || !dateOfBirth || !phoneNumber ||
            !address?.street || !address?.city || !address?.state || !normalizedZipCode) {
            req.flash('error_msg', 'Please fill in all required fields.');
            preserveRegistrationForm(req);
            return res.redirect('/register');
        }

        if (!isUSZipCode(normalizedZipCode)) {
            req.flash('error_msg', 'Zip Code must be a valid US format, like 12345 or 12345-6789.');
            preserveRegistrationForm(req);
            return res.redirect('/register');
        }

        if (!isUSPhoneNumber(phoneNumber)) {
            req.flash('error_msg', 'Phone Number must use US format, like (555) 555-5555.');
            preserveRegistrationForm(req);
            return res.redirect('/register');
        }

        // 1. Password Confirmation Check
        if (password !== confirmPassword) {
            req.flash('error_msg', 'Passwords do not match.');
            preserveRegistrationForm(req);
            return res.redirect('/register');
        }

        if (!/^[a-zA-Z0-9_]+$/.test(normalizedUsername || '')) {
            req.flash('error_msg', 'Username can only contain letters, numbers, and underscores.');
            preserveRegistrationForm(req);
            return res.redirect('/register');
        }

        // 2. Check if User/Email already exists
        const userExists = await userRepository.findByEmailOrUsername(normalizedEmail, normalizedUsername);
        if (userExists) {
            req.flash('error_msg', 'Email or Username already registered.');
            preserveRegistrationForm(req);
            return res.redirect('/register');
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        // 3. Create User
        await userRepository.create({
            firstName,
            middleName,
            lastName,
            username: normalizedUsername,
            email: normalizedEmail,
            password: hashedPassword,
            dateOfBirth,
            phoneNumber,
            address: {
                ...address,
                zipCode: normalizedZipCode
            },
            role: 'student'
        });

        req.flash('success_msg', 'Account created! You can now login.');
        res.redirect('/login');

    } catch (error) {
        console.error('Registration Error:', error);
        preserveRegistrationForm(req);

        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(val => val.message);
            req.flash('error_msg', messages[0]);
        } else {
            req.flash('error_msg', 'An error occurred during registration.');
        }

        res.redirect('/register');
    }
};

/**
 * POST: Login User
 * Validates credentials and establishes session
 */
export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;
        const normalizedEmail = email?.trim().toLowerCase();

        // Find user by email
        const user = await userRepository.findByEmail(normalizedEmail);
        if (!user) {
            req.flash('error_msg', 'Invalid email or password.');
            return res.redirect('/login');
        }

        if (user.accountStatus === 'Blocked') {
            req.flash('error_msg', 'Your account is blocked. Please contact an administrator.');
            return res.redirect('/login');
        }

        if (user.accountStatus === 'Deactivated') {
            req.flash('error_msg', 'This account is deactivated. Please contact an administrator.');
            return res.redirect('/login');
        }

        // Compare hashed passwords
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            req.flash('error_msg', 'Invalid email or password.');
            return res.redirect('/login');
        }

        // Establish Session Data
        req.session.userId = user.id;
        req.session.userName = user.firstName + ' ' + user.lastName;
        req.session.userRole = user.role;
        req.session.accountStatus = user.accountStatus;

        // Update Last Login Metadata
        await userRepository.updateLastLogin(user.id);

        req.flash('success_msg', 'Welcome back!');

        // Redirect to the dashboard route
        res.redirect('/dashboard');

    } catch (err) {
        console.error('Login Error:', err);
        req.flash('error_msg', 'An error occurred during login.');
        res.redirect('/login');
    }
};

/**
 * GET: Show Forgot Password Page
 * Uses account details to verify a student before resetting a password.
 */
export const getForgotPassword = (req, res) => {
    if (req.session.userId) {
        return res.redirect('/dashboard');
    }

    res.render('auth/forgot-password', {
        title: 'Reset Password'
    });
};

/**
 * POST: Reset Password
 * Demo recovery flow using existing account details; no email service required.
 */
export const postForgotPassword = async (req, res) => {
    try {
        const { email, username, dateOfBirth, newPassword, confirmPassword } = req.body;
        const normalizedEmail = email?.trim().toLowerCase();
        const normalizedUsername = username?.trim().toLowerCase();

        if (newPassword !== confirmPassword) {
            req.flash('error_msg', 'Passwords do not match.');
            preserveForgotPasswordForm(req);
            return res.redirect('/forgot-password');
        }

        if (!newPassword || newPassword.length < 8) {
            req.flash('error_msg', 'Password must be at least 8 characters.');
            preserveForgotPasswordForm(req);
            return res.redirect('/forgot-password');
        }

        const user = await userRepository.findByEmailAndUsername(normalizedEmail, normalizedUsername);

        if (!user || formatDateInputValue(user.dateOfBirth) !== dateOfBirth) {
            req.flash('error_msg', 'We could not verify an account with those details.');
            preserveForgotPasswordForm(req);
            return res.redirect('/forgot-password');
        }

        if (user.accountStatus !== 'Active') {
            req.flash('error_msg', 'This account is not active. Please contact an administrator.');
            preserveForgotPasswordForm(req);
            return res.redirect('/forgot-password');
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await userRepository.updatePassword(user.id, hashedPassword);

        req.flash('success_msg', 'Password updated. You can now log in.');
        res.redirect('/login');

    } catch (error) {
        console.error('Forgot Password Error:', error);
        req.flash('error_msg', 'Unable to reset password. Please try again.');
        preserveForgotPasswordForm(req);
        res.redirect('/forgot-password');
    }
};

/**
 * GET: Logout User
 * Destroys session and clears cookies
 */
export const logoutUser = (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error('Logout Error:', err);
            return res.redirect('/dashboard');
        }
        res.clearCookie('connect.sid');
        res.redirect('/');
    });
};
