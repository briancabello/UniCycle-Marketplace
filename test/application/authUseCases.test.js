import assert from 'node:assert/strict';
import test from 'node:test';
import { createAuthUseCases } from '../../src/application/auth/authUseCases.js';

test('registerUser creates a student account through the unit of work', async () => {
    const createdUsers = [];
    const userRepository = {
        findByEmailOrUsername: async () => null
    };
    const transactionalUserRepository = {
        create: async (user) => {
            createdUsers.push(user);
            return { id: 42, ...user };
        }
    };
    const unitOfWork = {
        run: (work) => work({ userRepository: transactionalUserRepository })
    };
    const passwordHasher = {
        hash: async () => 'hashed-password'
    };
    const authUseCases = createAuthUseCases({
        userRepository,
        passwordHasher,
        unitOfWork
    });

    const result = await authUseCases.registerUser({
        firstName: 'Brian',
        lastName: 'Cabello',
        username: 'bcabello',
        email: 'brian@example.edu',
        password: 'Password123',
        confirmPassword: 'Password123',
        dateOfBirth: '2000-01-01',
        phoneNumber: '(555) 555-5555',
        address: {
            street: '1 Campus Way',
            city: 'Brooklyn',
            state: 'NY',
            zipCode: '11201'
        }
    });

    assert.equal(result.ok, true);
    assert.equal(createdUsers.length, 1);
    assert.equal(createdUsers[0].role, 'student');
    assert.equal(createdUsers[0].password, 'hashed-password');
});

test('registerUser rejects duplicate email or username before hashing', async () => {
    let hashCalled = false;
    const authUseCases = createAuthUseCases({
        userRepository: {
            findByEmailOrUsername: async () => ({ id: 1 })
        },
        passwordHasher: {
            hash: async () => {
                hashCalled = true;
                return 'hashed-password';
            }
        },
        unitOfWork: {
            run: async () => {
                throw new Error('should not create duplicate user');
            }
        }
    });

    const result = await authUseCases.registerUser({
        firstName: 'Brian',
        lastName: 'Cabello',
        username: 'bcabello',
        email: 'brian@example.edu',
        password: 'Password123',
        confirmPassword: 'Password123',
        dateOfBirth: '2000-01-01',
        phoneNumber: '(555) 555-5555',
        address: {
            street: '1 Campus Way',
            city: 'Brooklyn',
            state: 'NY',
            zipCode: '11201'
        }
    });

    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'USER_ALREADY_EXISTS');
    assert.equal(hashCalled, false);
});

test('registerUser rejects non-campus and malformed email domains before repository access', async () => {
    const authUseCases = createAuthUseCases({
        userRepository: {
            findByEmailOrUsername: async () => {
                throw new Error('invalid registration should not reach the repository');
            }
        },
        passwordHasher: {
            hash: async () => {
                throw new Error('invalid registration should not hash a password');
            }
        },
        unitOfWork: {
            run: async () => {
                throw new Error('invalid registration should not start a transaction');
            }
        }
    });
    const registration = {
        firstName: 'Brian',
        lastName: 'Cabello',
        username: 'bcabello',
        password: 'Password123',
        confirmPassword: 'Password123',
        dateOfBirth: '2000-01-01',
        phoneNumber: '(555) 555-5555',
        address: {
            street: '1 Campus Way',
            city: 'Brooklyn',
            state: 'NY',
            zipCode: '11201'
        }
    };

    for (const email of ['student@campus.local', 'student@company.com', 'not-an-email.edu']) {
        const result = await authUseCases.registerUser({ ...registration, email });
        assert.equal(result.ok, false);
        assert.equal(result.error.code, 'INVALID_REGISTRATION');
        assert.equal(result.error.message, 'Registration requires a valid student email address ending in .edu.');
    }
});
