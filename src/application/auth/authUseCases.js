import { canAuthenticate, isValidUsername } from '../../domain/users/userRules.js';
import { fail, ok } from '../../shared/result.js';
import { isUSPhoneNumber, isUSZipCode } from '../../shared/validation/usContactValidation.js';

const formatDateInputValue = (date) => {
    if (!date) return '';
    if (typeof date === 'string') return date.split('T')[0];

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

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

    if (!data.email.endsWith('.edu')) {
        return 'Registration is restricted to verified student emails ending in .edu.';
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

export const createAuthUseCases = ({ userRepository, passwordHasher, unitOfWork }) => ({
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

    async resetPassword(input) {
        const normalizedEmail = input.email?.trim().toLowerCase();
        const normalizedUsername = input.username?.trim().toLowerCase();

        if (input.newPassword !== input.confirmPassword) {
            return fail('Passwords do not match.', 'PASSWORD_MISMATCH');
        }

        if (!input.newPassword || input.newPassword.length < 8) {
            return fail('Password must be at least 8 characters.', 'WEAK_PASSWORD');
        }

        const user = await userRepository.findByEmailAndUsername(normalizedEmail, normalizedUsername);
        if (!user || formatDateInputValue(user.dateOfBirth) !== input.dateOfBirth) {
            return fail('We could not verify an account with those details.', 'ACCOUNT_NOT_VERIFIED');
        }

        const authentication = canAuthenticate(user);
        if (!authentication.allowed) {
            return fail(authentication.message, 'AUTHENTICATION_DENIED');
        }

        const hashedPassword = await passwordHasher.hash(input.newPassword);
        await unitOfWork.run(async ({ userRepository: transactionalUserRepository }) => {
            await transactionalUserRepository.updatePassword(user.id, hashedPassword);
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
