const modelNotMigrated = (methodName) => {
    throw new Error(`Listing.${methodName} is not ready yet. This model is being migrated to MySQL.`);
};

export default class Listing {
    constructor(data = {}) {
        Object.assign(this, data);
    }

    async save() {
        modelNotMigrated('save');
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

    static async countDocuments() {
        modelNotMigrated('countDocuments');
    }
}
