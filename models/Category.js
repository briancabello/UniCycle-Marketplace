import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema({
    // --- LIVE DATA (Public View) ---
    name: {
        type: String,
        required: [true, 'Category name is required.'],
        unique: true,
        trim: true,
        minlength: [3, 'Category name must be at least 3 characters long.'],
        maxlength: [50, 'Category name cannot exceed 50 characters.']
    },
    description: {
        type: String,
        trim: true,
        default: '',
        maxlength: [300, 'Description cannot exceed 300 characters.']
    },
    icon: {
        type: String,
        default: 'bi bi-tag',
        trim: true
    },
    status: {
        type: String,
        enum: {
            values: ['Active', 'Proposed', 'Hidden'],
            message: '{VALUE} is not a valid status.'
        },
        default: 'Active'
    },

    // --- AUDIT TRAIL ---
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Creator (User ID) is required.']
    },
    approvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    approvedAt: {
        type: Date
    },

    // --- PENDING UPDATES ("Shadow State") ---
    pendingName: {
        type: String,
        trim: true,
        // SPARSE INDEX IS CRITICAL HERE:
        // Allows multiple documents to have 'null' without throwing a unique error.
        // It only checks uniqueness if a real string value exists.
        index: { unique: true, sparse: true },
        minlength: [3, 'Pending name must be at least 3 characters long.'],
        maxlength: [50, 'Pending name cannot exceed 50 characters.']
    },
    pendingDescription: {
        type: String,
        trim: true,
        maxlength: [300, 'Pending description cannot exceed 300 characters.']
    },
    pendingIcon: {
        type: String,
        trim: true
    },
    pendingStatus: {
        type: String,
        enum: ['None', 'Pending Review', 'Rejected'],
        default: 'None'
    }

}, {
    timestamps: true
});

// Handle duplicate key errors gracefully (Optional but recommended)
categorySchema.post('save', function (error, doc, next) {
    if (error.name === 'MongoServerError' && error.code === 11000) {
        // Check which field caused the error
        if (error.keyPattern.name) {
            next(new Error('That category name is already in use.'));
        } else if (error.keyPattern.pendingName) {
            next(new Error('That pending category name is already being proposed.'));
        } else {
            next(error);
        }
    } else {
        next(error);
    }
});

const Category = mongoose.model('Category', categorySchema);

export default Category;
