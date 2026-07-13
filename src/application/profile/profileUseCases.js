import { ACCOUNT_STATUSES, canDeleteUser, USER_ROLES } from '../../domain/users/userRules.js';
import { fail, ok } from '../../shared/result.js';
import { isUSPhoneNumber, isUSZipCode } from '../../shared/validation/usContactValidation.js';

export const createProfileUseCases = ({
    userRepository,
    marketplaceReadRepository,
    avatarStorage,
    unitOfWork
}) => ({
    async getProfile(userId) {
        const user = await userRepository.findById(userId);
        if (!user) {
            return fail('User not found.', 'USER_NOT_FOUND');
        }

        const stats = await marketplaceReadRepository.getUserListingStats(user.id);
        return ok({ user, stats });
    },

    async updateProfile(userId, input) {
        const user = await userRepository.findById(userId);
        if (!user) {
            return fail('User not found.', 'USER_NOT_FOUND');
        }

        const zipCode = input.address?.zipCode?.trim() || user.address.zipCode;
        const phoneNumber = input.phoneNumber || user.phoneNumber;

        if (!isUSZipCode(zipCode)) {
            return fail('Zip Code must be a valid US format, like 12345 or 12345-6789.', 'INVALID_ZIP_CODE');
        }

        if (!isUSPhoneNumber(phoneNumber)) {
            return fail('Phone Number must use US format, like (555) 555-5555.', 'INVALID_PHONE_NUMBER');
        }

        const updatedUser = await unitOfWork.run(async ({ userRepository: transactionalUserRepository }) => {
            return transactionalUserRepository.updateProfile(userId, {
                firstName: input.firstName || user.firstName,
                middleName: input.middleName || '',
                lastName: input.lastName || user.lastName,
                phoneNumber,
                bio: input.bio || '',
                address: {
                    street: input.address?.street || user.address.street,
                    city: input.address?.city || user.address.city,
                    state: input.address?.state || user.address.state,
                    zipCode
                }
            });
        });

        return ok({ user: updatedUser });
    },

    async updateAvatar(userId, uploadedFile) {
        if (!uploadedFile) {
            return fail('Choose a profile photo before uploading.', 'AVATAR_REQUIRED');
        }

        const user = await userRepository.findById(userId);
        if (!user) {
            await avatarStorage.removeUploadedFile(uploadedFile);
            return fail('User not found.', 'USER_NOT_FOUND');
        }

        const avatarPath = avatarStorage.toPublicPath(uploadedFile);
        if (!avatarPath) {
            await avatarStorage.removeUploadedFile(uploadedFile);
            return fail('Unable to prepare the profile photo.', 'INVALID_AVATAR_UPLOAD');
        }

        let updatedUser;
        try {
            updatedUser = await unitOfWork.run(async ({ userRepository: transactionalUserRepository }) => {
                return transactionalUserRepository.updateAvatar(userId, avatarPath);
            });
        } catch (error) {
            await avatarStorage.removeUploadedFile(uploadedFile);
            throw error;
        }

        await avatarStorage.removeStoredAvatar(user.avatar);
        return ok({ user: updatedUser });
    },

    async removeAvatar(userId) {
        const user = await userRepository.findById(userId);
        if (!user) {
            return fail('User not found.', 'USER_NOT_FOUND');
        }

        if (user.avatar === avatarStorage.defaultAvatarPath) {
            return ok({ user });
        }

        const updatedUser = await unitOfWork.run(async ({ userRepository: transactionalUserRepository }) => {
            return transactionalUserRepository.updateAvatar(userId, avatarStorage.defaultAvatarPath);
        });

        await avatarStorage.removeStoredAvatar(user.avatar);
        return ok({ user: updatedUser });
    },

    async getPublicProfile(userId) {
        const user = await userRepository.findById(userId);
        if (!user) {
            return fail('User not found.', 'USER_NOT_FOUND');
        }

        if (user.accountStatus !== ACCOUNT_STATUSES.ACTIVE) {
            return fail('This profile is not available.', 'PROFILE_NOT_AVAILABLE');
        }

        const listings = await marketplaceReadRepository.getActiveListingsForUser(user.id);
        return ok({ user, listings });
    },

    async deleteOwnAccount(userId) {
        const user = await userRepository.findById(userId);
        if (!user) {
            return fail('User not found.', 'USER_NOT_FOUND');
        }

        if (user.role === USER_ROLES.ADMIN) {
            return fail('Admin accounts must be deleted from Admin User Management.', 'ADMIN_SELF_DELETE_DENIED');
        }

        const blockers = await userRepository.getUserDeleteBlockers(user.id);
        if (!canDeleteUser(blockers)) {
            return fail('Your account cannot be deleted while it is connected to listings or categories.', 'USER_DELETE_BLOCKED');
        }

        await unitOfWork.run(async ({ userRepository: transactionalUserRepository }) => {
            await transactionalUserRepository.updateAccountStatus(user.id, ACCOUNT_STATUSES.DEACTIVATED);
        });
        return ok();
    }
});
