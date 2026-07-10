import crypto from 'crypto';
import {
    canAuthenticate,
    isCampusEmailAddress,
    isValidUsername
} from '../../domain/users/userRules.js';
import { fail, ok } from '../../shared/result.js';
import { isUSPhoneNumber, isUSZipCode } from '../../shared/validation/usContactValidation.js';

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour
// Same response whether or not the email exists, to avoid account enumeration.
const NEUTRAL_RESET_MESSAGE = 'If an account exists for that email, a password reset link is on its way.';

const hashResetToken = (rawToken) => crypto.createHash('sha256').update(rawToken).digest('hex');

const normalizeRegistrationInput = (body) => ({
    firstName: body.firstName?.trim(),
    middleName: body.middleName?.trim() || '',
    lastName: body.lastName?.trim(),
    username: body.username?.trim().toLowerCase(),
    email: body.email?.trim().toLowerCase(),
    password: body.password,
    confirmPassword: body.confirmPassword,
    dateOfBirth: body.dateOfBirth,
    phoneNumber: body.phoneNumber?.trim(),
    address: {
        street: body.address?.street?.trim(),
        city: body.address?.city?.trim(),
        state: body.address?.state,
        zipCode: body.address?.zipCode?.trim()
    }
});

const validateRegistrationInput = (data) => {
    if (!data.firstName || !data.lastName || !data.username || !data.email || !data.dateOfBirth ||
        !data.phoneNumber || !data.address.street || !data.address.city || !data.address.state ||
        !data.address.zipCode) {
        return 'Please fill in all required fields.';
    }

    if (!isCampusEmailAddress(data.email)) {
        return 'Registration requires a valid student email address ending in .edu.';
    }

    if (!isUSZipCode(data.address.zipCode)) {
        return 'Zip Code must be a valid US format, like 12345 or 12345-6789.';
    }

    if (!isUSPhoneNumber(data.phoneNumber)) {
        return 'Phone Number must use US format, like (555) 555-5555.';
    }

    if (data.password !== data.confirmPassword) {
        return 'Passwords do not match.';
    }

    if (!isValidUsername(data.username)) {
        return 'Username can only contain letters, numbers, and underscores.';
    }

    return null;
};

export const createAuthUseCases = ({
    userRepository,
    passwordHasher,
    unitOfWork,
    passwordResetTokenRepository,
    mailer,
    appBaseUrl
}) => ({
    async registerUser(input) {
        const data = normalizeRegistrationInput(input);
        const validationMessage = validateRegistrationInput(data);

        if (validationMessage) {
            return fail(validationMessage, 'INVALID_REGISTRATION');
        }

        const existingUser = await userRepository.findByEmailOrUsername(data.email, data.username);
        if (existingUser) {
            return fail('Email or Username already registered.', 'USER_ALREADY_EXISTS');
        }

        const hashedPassword = await passwordHasher.hash(data.password);
        const user = await unitOfWork.run(async ({ userRepository: transactionalUserRepository }) => {
            return transactionalUserRepository.create({
                ...data,
                password: hashedPassword,
                role: 'student'
            });
        });

        return ok({ user });
    },

    async loginUser(input) {
        const normalizedEmail = input.email?.trim().toLowerCase();
        const user = await userRepository.findByEmail(normalizedEmail);
        const authentication = canAuthenticate(user);

        if (!authentication.allowed) {
            return fail(authentication.message, 'AUTHENTICATION_DENIED');
        }

        const passwordMatches = await passwordHasher.compare(input.password, user.password);
        if (!passwordMatches) {
            return fail('Invalid email or password.', 'INVALID_CREDENTIALS');
        }

        await unitOfWork.run(async ({ userRepository: transactionalUserRepository }) => {
            await transactionalUserRepository.updateLastLogin(user.id);
        });
        return ok({ user });
    },

    // Step 1: user submits their email. Always returns the same neutral message
    // (no account enumeration). If the account is real and eligible, issue a
    // single-use, hashed, 1-hour token and email the reset link.
    async requestPasswordReset(input) {
        const normalizedEmail = input.email?.trim().toLowerCase();
        const neutral = ok({ message: NEUTRAL_RESET_MESSAGE });
        if (!normalizedEmail) return neutral;

        const user = await userRepository.findByEmail(normalizedEmail);
        if (!user) return neutral;

        // Blocked/deactivated accounts silently get the same neutral response.
        if (!canAuthenticate(user).allowed) return neutral;

        const rawToken = crypto.randomBytes(32).toString('hex');
        const tokenHash = hashResetToken(rawToken);
        const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

        await passwordResetTokenRepository.invalidateForUser(user.id);
        await passwordResetTokenRepository.create({ userId: user.id, tokenHash, expiresAt });

        const resetUrl = `${appBaseUrl}/reset-password?token=${rawToken}`;
        await mailer.sendPasswordResetEmail(user.email, resetUrl);

        return neutral;
    },

    // Step 2 (GET): confirm a token is real, unused, and unexpired before showing
    // the set-new-password form.
    async validateResetToken(rawToken) {
        if (!rawToken) return fail('This reset link is invalid or has expired.', 'INVALID_TOKEN');
        const record = await passwordResetTokenRepository.findValidByHash(hashResetToken(rawToken));
        if (!record) return fail('This reset link is invalid or has expired.', 'INVALID_TOKEN');
        return ok();
    },

    // Step 3 (POST): consume the token and set the new password.
    async resetPasswordWithToken(input) {
        if (!input.token) {
            return fail('This reset link is invalid or has expired.', 'INVALID_TOKEN');
        }

        if (input.newPassword !== input.confirmPassword) {
            return fail('Passwords do not match.', 'PASSWORD_MISMATCH');
        }

        if (!input.newPassword || input.newPassword.length < 8) {
            return fail('Password must be at least 8 characters.', 'WEAK_PASSWORD');
        }

        const record = await passwordResetTokenRepository.findValidByHash(hashResetToken(input.token));
        if (!record) {
            return fail('This reset link is invalid or has expired.', 'INVALID_TOKEN');
        }

        const user = await userRepository.findById(record.userId);
        if (!user) {
            return fail('This reset link is invalid or has expired.', 'INVALID_TOKEN');
        }

        const authentication = canAuthenticate(user);
        if (!authentication.allowed) {
            return fail(authentication.message, 'AUTHENTICATION_DENIED');
        }

        const hashedPassword = await passwordHasher.hash(input.newPassword);
        await unitOfWork.run(async ({
            userRepository: transactionalUserRepository,
            passwordResetTokenRepository: transactionalPasswordResetTokenRepository
        }) => {
            await transactionalUserRepository.updatePassword(user.id, hashedPassword);
            await transactionalPasswordResetTokenRepository.markUsed(record.id);
        });

        return ok();
    },

    async changePassword(userId, input) {
        if (input.newPassword !== input.confirmPassword) {
            return fail('New passwords do not match.', 'PASSWORD_MISMATCH');
        }

        if (!input.newPassword || input.newPassword.length < 8) {
            return fail('Password must be at least 8 characters.', 'WEAK_PASSWORD');
        }

        const user = await userRepository.findById(userId);
        if (!user) {
            return fail('User not found.', 'USER_NOT_FOUND');
        }

        const passwordMatches = await passwordHasher.compare(input.currentPassword, user.password);
        if (!passwordMatches) {
            return fail('Current password is incorrect.', 'INVALID_CURRENT_PASSWORD');
        }

        const hashedPassword = await passwordHasher.hash(input.newPassword);
        await unitOfWork.run(async ({ userRepository: transactionalUserRepository }) => {
            await transactionalUserRepository.updatePassword(user.id, hashedPassword);
        });

        return ok();
    }
});
