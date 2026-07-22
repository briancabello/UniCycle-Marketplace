import { createAdminUseCases } from '../application/admin/adminUseCases.js';
import { createAuthUseCases } from '../application/auth/authUseCases.js';
import { createCategoryUseCases } from '../application/categories/categoryUseCases.js';
import { createCaseUseCases } from '../application/cases/caseUseCases.js';
import { createDashboardUseCases } from '../application/dashboard/dashboardUseCases.js';
import { createFavoriteUseCases } from '../application/favorites/favoriteUseCases.js';
import { createHomeUseCases } from '../application/home/homeUseCases.js';
import { createListingUseCases } from '../application/listings/listingUseCases.js';
import { createMessagingUseCases } from '../application/messaging/messagingUseCases.js';
import { createNotificationUseCases } from '../application/notifications/notificationUseCases.js';
import { createProfileUseCases } from '../application/profile/profileUseCases.js';
import { bcryptPasswordHasher } from '../infrastructure/security/bcryptPasswordHasher.js';
import { mysqlUnitOfWork } from '../infrastructure/database/mysql/mysqlUnitOfWork.js';
import { localListingImageStorage } from '../infrastructure/storage/localListingImageStorage.js';
import { localAvatarStorage } from '../infrastructure/storage/localAvatarStorage.js';
import { localCaseEvidenceStorage } from '../infrastructure/storage/localCaseEvidenceStorage.js';
import { categoryRepository } from '../infrastructure/database/mysql/repositories/categoryRepository.js';
import { caseRepository } from '../infrastructure/database/mysql/repositories/caseRepository.js';
import { favoriteRepository } from '../infrastructure/database/mysql/repositories/favoriteRepository.js';
import { listingRepository } from '../infrastructure/database/mysql/repositories/listingRepository.js';
import { marketplaceReadRepository } from '../infrastructure/database/mysql/repositories/marketplaceReadRepository.js';
import { messagingRepository } from '../infrastructure/database/mysql/repositories/messagingRepository.js';
import { notificationRepository } from '../infrastructure/database/mysql/repositories/notificationRepository.js';
import { passwordResetTokenRepository } from '../infrastructure/database/mysql/repositories/passwordResetTokenRepository.js';
import { userRepository } from '../infrastructure/database/mysql/repositories/userRepository.js';
import { smtpMailer } from '../infrastructure/mail/smtpMailer.js';
import { createAdminController } from '../interfaces/web/controllers/adminController.js';
import { createAuthController } from '../interfaces/web/controllers/authController.js';
import { createCategoryController } from '../interfaces/web/controllers/categoryController.js';
import { createCaseController } from '../interfaces/web/controllers/caseController.js';
import { createDashboardController } from '../interfaces/web/controllers/dashboardController.js';
import { createHomeController } from '../interfaces/web/controllers/homeController.js';
import { createListingController } from '../interfaces/web/controllers/listingController.js';
import { createMessageController } from '../interfaces/web/controllers/messageController.js';
import { createNotificationController } from '../interfaces/web/controllers/notificationController.js';
import { createProfileController } from '../interfaces/web/controllers/profileController.js';
import { createAuthMiddleware } from '../interfaces/web/middleware/authMiddleware.js';
import { createAdminRoutes } from '../interfaces/web/routes/adminRoutes.js';
import { createAuthRoutes } from '../interfaces/web/routes/authRoutes.js';
import { createCategoryRoutes } from '../interfaces/web/routes/categoryRoutes.js';
import { createCaseRoutes } from '../interfaces/web/routes/caseRoutes.js';
import { createDashboardRoutes } from '../interfaces/web/routes/dashboardRoutes.js';
import { createHomeRoutes } from '../interfaces/web/routes/homeRoutes.js';
import { createListingRoutes } from '../interfaces/web/routes/listingRoutes.js';
import { createMessageRoutes } from '../interfaces/web/routes/messageRoutes.js';
import { createNotificationRoutes } from '../interfaces/web/routes/notificationRoutes.js';
import { createProfileRoutes } from '../interfaces/web/routes/profileRoutes.js';
import { siteContent } from '../../data/siteContent.js';
import { supportContent } from '../../data/supportContent.js';

export const createContainer = () => {
    const repositories = {
        caseRepository,
        categoryRepository,
        listingRepository,
        marketplaceReadRepository,
        messagingRepository,
        notificationRepository,
        userRepository
    };

    const authUseCases = createAuthUseCases({
        userRepository,
        passwordHasher: bcryptPasswordHasher,
        unitOfWork: mysqlUnitOfWork,
        passwordResetTokenRepository,
        mailer: smtpMailer,
        appBaseUrl: process.env.APP_BASE_URL || `http://localhost:${process.env.PORT || 3002}`
    });
    const listingUseCases = createListingUseCases({
        listingRepository,
        marketplaceReadRepository,
        messagingRepository,
        listingImageStorage: localListingImageStorage,
        notificationRepository,
        userRepository,
        unitOfWork: mysqlUnitOfWork
    });
    const categoryUseCases = createCategoryUseCases({
        categoryRepository,
        marketplaceReadRepository,
        unitOfWork: mysqlUnitOfWork
    });
    const profileUseCases = createProfileUseCases({
        userRepository,
        marketplaceReadRepository,
        avatarStorage: localAvatarStorage,
        unitOfWork: mysqlUnitOfWork
    });
    const adminUseCases = createAdminUseCases({
        caseRepository,
        userRepository,
        listingRepository,
        marketplaceReadRepository,
        listingImageStorage: localListingImageStorage,
        passwordHasher: bcryptPasswordHasher,
        unitOfWork: mysqlUnitOfWork
    });
    const dashboardUseCases = createDashboardUseCases({
        userRepository,
        listingRepository,
        marketplaceReadRepository,
        favoriteRepository,
        messagingRepository,
        caseRepository
    });
    const homeUseCases = createHomeUseCases({
        marketplaceReadRepository,
        siteContent,
        supportContent
    });
    const messagingUseCases = createMessagingUseCases({
        caseRepository,
        messagingRepository,
        listingRepository,
        notificationRepository,
        unitOfWork: mysqlUnitOfWork
    });
    const favoriteUseCases = createFavoriteUseCases({
        favoriteRepository,
        listingRepository,
        unitOfWork: mysqlUnitOfWork
    });
    const notificationUseCases = createNotificationUseCases({
        notificationRepository
    });
    const caseUseCases = createCaseUseCases({
        caseRepository,
        listingRepository,
        marketplaceReadRepository,
        messagingRepository,
        notificationRepository,
        userRepository,
        caseEvidenceStorage: localCaseEvidenceStorage,
        unitOfWork: mysqlUnitOfWork
    });

    const useCases = {
        adminUseCases,
        authUseCases,
        caseUseCases,
        categoryUseCases,
        dashboardUseCases,
        favoriteUseCases,
        homeUseCases,
        listingUseCases,
        messagingUseCases,
        notificationUseCases,
        profileUseCases
    };

    const authMiddleware = createAuthMiddleware({
        userRepository,
        caseRepository,
        messagingRepository,
        marketplaceReadRepository,
        notificationUseCases
    });

    const controllers = {
        adminController: createAdminController({ adminUseCases }),
        authController: createAuthController({ authUseCases }),
        caseController: createCaseController({ caseUseCases }),
        categoryController: createCategoryController({ categoryUseCases }),
        dashboardController: createDashboardController({ dashboardUseCases }),
        homeController: createHomeController({ homeUseCases }),
        listingController: createListingController({ listingUseCases, favoriteUseCases }),
        messageController: createMessageController({ messagingUseCases }),
        notificationController: createNotificationController({ notificationUseCases }),
        profileController: createProfileController({ profileUseCases, authUseCases })
    };

    const routes = {
        adminRoutes: createAdminRoutes({
            adminController: controllers.adminController,
            authMiddleware
        }),
        authRoutes: createAuthRoutes({
            authController: controllers.authController
        }),
        caseRoutes: createCaseRoutes({
            caseController: controllers.caseController,
            authMiddleware
        }),
        categoryRoutes: createCategoryRoutes({
            categoryController: controllers.categoryController,
            authMiddleware
        }),
        dashboardRoutes: createDashboardRoutes({
            dashboardController: controllers.dashboardController
        }),
        homeRoutes: createHomeRoutes({
            homeController: controllers.homeController
        }),
        listingRoutes: createListingRoutes({
            listingController: controllers.listingController,
            authMiddleware
        }),
        messageRoutes: createMessageRoutes({
            messageController: controllers.messageController,
            authMiddleware
        }),
        notificationRoutes: createNotificationRoutes({
            notificationController: controllers.notificationController,
            authMiddleware
        }),
        profileRoutes: createProfileRoutes({
            profileController: controllers.profileController,
            authMiddleware
        })
    };

    return {
        repositories,
        useCases,
        authMiddleware,
        controllers,
        routes
    };
};
