import { DEFAULT_AVATAR_PATH, hasCustomAvatar } from '../../../shared/avatar.js';

export class UserDTO {
    constructor(user) {
        this.id = user._id;
        this.username = user.username;
        this.email = user.email;

        this.phoneNumber = user.phoneNumber;

        this.firstName = user.firstName;
        this.middleName = user.middleName || '';
        this.lastName = user.lastName;
        this.fullName = `${user.firstName} ${user.middleName ? user.middleName + ' ' : ''}${user.lastName}`.trim();

        this.avatar = user.avatar || DEFAULT_AVATAR_PATH;
        this.hasCustomAvatar = hasCustomAvatar(this.avatar);
        this.bio = user.bio || '';

        this.role = user.role;
        this.accountStatus = user.accountStatus || 'Active';

        if (user.address) {
            const { street, city, state, zipCode } = user.address;
            this.street = street;
            this.city = city;
            this.state = state;
            this.zipCode = zipCode;
            this.displayAddress = `${street}, ${city}, ${state} ${zipCode}`;
        }

        this.memberSince = user.createdAt
            ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
            : 'Recently';

        this.lastLogin = user.lastLogin
            ? new Date(user.lastLogin).toLocaleString()
            : 'First session';
    }
}

// Simplified DTO for public-facing data (no email/address)
export class PublicUserDTO {
    constructor(user) {
        this.id = user._id;
        this.username = user.username;
        this.firstName = user.firstName;
        this.lastName = user.lastName;
        this.fullName = `${user.firstName} ${user.lastName}`;
        this.avatar = user.avatar || DEFAULT_AVATAR_PATH;
        this.hasCustomAvatar = hasCustomAvatar(this.avatar);
        this.bio = user.bio || '';
        this.accountStatus = user.accountStatus || 'Active';
        this.memberSince = user.createdAt
            ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
            : 'Recently';
    }
}
