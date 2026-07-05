import bcrypt from 'bcryptjs';

export const bcryptPasswordHasher = {
    hash(password) {
        return bcrypt.hash(password, 10);
    },

    compare(password, hashedPassword) {
        return bcrypt.compare(password, hashedPassword);
    }
};
