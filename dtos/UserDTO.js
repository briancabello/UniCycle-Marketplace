export class UserDTO {
    constructor(user) {
        this.id = user._id;
        this.username = user.username;
        this.email = user.email;

        this.phoneNumber = user.phoneNumber;

        this.firstName = user.firstName;
        this.lastName = user.lastName;
        this.fullName = `${user.firstName} ${user.middleName ? user.middleName + ' ' : ''}${user.lastName}`.trim();

        const { street, city, state, zipCode } = user.address;
        this.street = street;
        this.city = city;
        this.state = state;
        this.zipCode = zipCode;
        this.displayAddress = `${street}, ${city}, ${state} ${zipCode}`;

        this.memberSince = user.createdAt
            ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
            : 'Recently';

        this.lastLogin = user.lastLogin
            ? new Date(user.lastLogin).toLocaleString()
            : 'First session';
    }
}