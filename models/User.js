const modelNotMigrated = (methodName) => {
    throw new Error(`User.${methodName} is not ready yet. This model is being migrated to MySQL.`);
};

export default class User {
    constructor(data = {}) {
        Object.assign(this, data);
    }

    async save() {
        modelNotMigrated('save');
    }

    async comparePassword() {
        modelNotMigrated('comparePassword');
    }

    static async findById() {
        modelNotMigrated('findById');
    }

    static async findOne() {
        modelNotMigrated('findOne');
    }

    static async find() {
        modelNotMigrated('find');
    }

    static async countDocuments() {
        modelNotMigrated('countDocuments');
    }
}
