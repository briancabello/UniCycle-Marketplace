import '../src/infrastructure/config/env.js';
import { userRepository } from '../src/infrastructure/database/mysql/repositories/userRepository.js';
import { db } from '../src/infrastructure/database/mysql/mysqlConnection.js';
import { bcryptPasswordHasher } from '../src/infrastructure/security/bcryptPasswordHasher.js';

const adminUser = {
    firstName: process.env.SEED_ADMIN_FIRST_NAME || 'Admin',
    middleName: process.env.SEED_ADMIN_MIDDLE_NAME || '',
    lastName: process.env.SEED_ADMIN_LAST_NAME || 'User',
    username: process.env.SEED_ADMIN_USERNAME || 'admin',
    email: process.env.SEED_ADMIN_EMAIL || 'admin@unicycle.local',
    password: process.env.SEED_ADMIN_PASSWORD || 'AdminPassword123!',
    role: 'admin',
    accountStatus: 'Active',
    dateOfBirth: process.env.SEED_ADMIN_DATE_OF_BIRTH || '2000-01-01',
    phoneNumber: process.env.SEED_ADMIN_PHONE || '(555) 555-5555',
    address: {
        street: process.env.SEED_ADMIN_STREET || '1 Campus Way',
        city: process.env.SEED_ADMIN_CITY || 'Campus City',
        state: process.env.SEED_ADMIN_STATE || 'CA',
        zipCode: process.env.SEED_ADMIN_ZIP || '90001'
    }
};

try {
    const existingUser = await userRepository.findByEmailOrUsername(adminUser.email, adminUser.username);

    if (existingUser) {
        console.log(`Admin seed skipped. User already exists: ${existingUser.email}`);
    } else {
        const hashedPassword = await bcryptPasswordHasher.hash(adminUser.password);
        await userRepository.create({
            ...adminUser,
            password: hashedPassword
        });

        console.log('Admin seed created.');
        console.log(`Email: ${adminUser.email}`);
        console.log(`Password: ${adminUser.password}`);
    }
} catch (error) {
    console.error(`Admin seed failed: ${error.message}`);
    process.exitCode = 1;
} finally {
    await db.end();
}
