import { createAdminUseCases } from '../application/admin/adminUseCases.js';
import { createAuthUseCases } from '../application/auth/authUseCases.js';
import { createCategoryUseCases } from '../application/categories/categoryUseCases.js';
import { createDashboardUseCases } from '../application/dashboard/dashboardUseCases.js';
import { createHomeUseCases } from '../application/home/homeUseCases.js';
import { createListingUseCases } from '../application/listings/listingUseCases.js';
import { createProfileUseCases } from '../application/profile/profileUseCases.js';
import { bcryptPasswordHasher } from '../infrastructure/security/bcryptPasswordHasher.js';
import { mysqlUnitOfWork } from '../infrastructure/database/mysql/mysqlUnitOfWork.js';
import { localListingImageStorage } from '../infrastructure/storage/localListingImageStorage.js';
import { categoryRepository } from '../infrastructure/database/mysql/repositories/categoryRepository.js';
import { listingRepository } from '../infrastructure/database/mysql/repositories/listingRepository.js';
import { marketplaceReadRepository } from '../infrastructure/database/mysql/repositories/marketplaceReadRepository.js';
import { userRepository } from '../infrastructure/database/mysql/repositories/userRepository.js';
import { createAdminController } from '../interfaces/web/controllers/adminController.js';
import { createAuthController } from '../interfaces/web/controllers/authController.js';
import { createCategoryController } from '../interfaces/web/controllers/categoryController.js';
import { createDashboardController } from '../interfaces/web/controllers/dashboardController.js';
import { createHomeController } from '../interfaces/web/controllers/homeController.js';
import { createListingController } from '../interfaces/web/controllers/listingController.js';
import { createProfileController } from '../interfaces/web/controllers/profileController.js';
import { createAuthMiddleware } from '../interfaces/web/middleware/authMiddleware.js';
import { createAdminRoutes } from '../interfaces/web/routes/adminRoutes.js';
import { createAuthRoutes } from '../interfaces/web/routes/authRoutes.js';
import { createCategoryRoutes } from '../interfaces/web/routes/categoryRoutes.js';
import { createDashboardRoutes } from '../interfaces/web/routes/dashboardRoutes.js';
import { createHomeRoutes } from '../interfaces/web/routes/homeRoutes.js';
import { createListingRoutes } from '../interfaces/web/routes/listingRoutes.js';
import { createProfileRoutes } from '../interfaces/web/routes/profileRoutes.js';
import { siteContent } from '../../data/siteContent.js';

export const createContainer = () => {
    const repositories = {
        categoryRepository,
        listingRepository,
        marketplaceReadRepository,
        userRepository
    };

    const authUseCases = createAuthUseCases({
        userRepository,
        passwordHasher: bcryptPasswordHasher,
        unitOfWork: mysqlUnitOfWork
    });
    const listingUseCases = createListingUseCases({
        listingRepository,
        marketplaceReadRepository,
        listingImageStorage: localListingImageStorage,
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
        unitOfWork: mysqlUnitOfWork
    });
    const adminUseCases = createAdminUseCases({
        userRepository,
        listingRepository,
        categoryRepository,
        marketplaceReadRepository,
        passwordHasher: bcryptPasswordHasher,
        unitOfWork: mysqlUnitOfWork
    });
    const dashboardUseCases = createDashboardUseCases({
        userRepository,
        marketplaceReadRepository
    });
    const homeUseCases = createHomeUseCases({
        marketplaceReadRepository,
        siteContent
    });

    const useCases = {
        adminUseCases,
        authUseCases,
        categoryUseCases,
        dashboardUseCases,
        homeUseCases,
        listingUseCases,
        profileUseCases
    };

    const authMiddleware = createAuthMiddleware({ userRepository });

    const controllers = {
        adminController: createAdminController({ adminUseCases }),
        authController: createAuthController({ authUseCases }),
        categoryController: createCategoryController({ categoryUseCases }),
        dashboardController: createDashboardController({ dashboardUseCases }),
        homeController: createHomeController({ homeUseCases }),
        listingController: createListingController({ listingUseCases }),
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
