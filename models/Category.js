const modelNotMigrated = (methodName) => {
    throw new Error(`Category.${methodName} is not ready yet. This model is being migrated to MySQL.`);
};

export default class Category {
    constructor(data = {}) {
        Object.assign(this, data);
    }

    async save() {
        modelNotMigrated('save');
    }

    static async create() {
        modelNotMigrated('create');
    }

    static async find() {
        modelNotMigrated('find');
    }

    static async findById() {
        modelNotMigrated('findById');
    }

    static async findByIdAndUpdate() {
        modelNotMigrated('findByIdAndUpdate');
    }

    static async findByIdAndDelete() {
        modelNotMigrated('findByIdAndDelete');
    }

    static async findOne() {
        modelNotMigrated('findOne');
    }

    static async countDocuments() {
        modelNotMigrated('countDocuments');
    }
}
