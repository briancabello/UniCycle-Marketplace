import { db } from './mysqlConnection.js';
import { createCategoryRepository } from './repositories/categoryRepository.js';
import { createCaseRepository } from './repositories/caseRepository.js';
import { createFavoriteRepository } from './repositories/favoriteRepository.js';
import { createListingRepository } from './repositories/listingRepository.js';
import { createMarketplaceReadRepository } from './repositories/marketplaceReadRepository.js';
import { createMessagingRepository } from './repositories/messagingRepository.js';
import { createNotificationRepository } from './repositories/notificationRepository.js';
import { createPasswordResetTokenRepository } from './repositories/passwordResetTokenRepository.js';
import { createUserRepository } from './repositories/userRepository.js';

const createRepositories = (dbClient) => ({
    caseRepository: createCaseRepository(dbClient),
    categoryRepository: createCategoryRepository(dbClient),
    favoriteRepository: createFavoriteRepository(dbClient),
    listingRepository: createListingRepository(dbClient),
    marketplaceReadRepository: createMarketplaceReadRepository(dbClient),
    messagingRepository: createMessagingRepository(dbClient),
    notificationRepository: createNotificationRepository(dbClient),
    passwordResetTokenRepository: createPasswordResetTokenRepository(dbClient),
    userRepository: createUserRepository(dbClient)
});

export const mysqlUnitOfWork = {
    async run(work) {
        const connection = await db.getConnection();

        try {
            await connection.beginTransaction();
            const result = await work(createRepositories(connection));
            await connection.commit();
            return result;
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }
};
