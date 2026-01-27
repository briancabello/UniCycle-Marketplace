import mongoose from 'mongoose';

const listingSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Title is required'],
        trim: true,
        minlength: [3, 'Title must be at least 3 characters'],
        maxlength: [100, 'Title cannot exceed 100 characters']
    },

    description: {
        type: String,
        required: [true, 'Description is required'],
        minlength: [10, 'Description must be at least 10 characters'],
        maxlength: [2000, 'Description cannot exceed 2000 characters']
    },

    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
        required: [true, 'Category is required']
    },

    price: {
        retail: {
            type: Number,
            required: [true, 'Retail price is required'],
            min: [0, 'Price cannot be negative']
        },
        asking: {
            type: Number,
            required: [true, 'Asking price is required'],
            min: [0, 'Price cannot be negative']
        }
    },

    images: [
        {
            path: { type: String, required: true },
            filename: { type: String },
            isApproved: { type: Boolean, default: false },
            uploadedAt: { type: Date, default: Date.now }
        }
    ],

    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Owner is required']
    },

    // Status workflow: Draft → Pending → Active | Sold | Private
    status: {
        type: String,
        enum: {
            values: ['Draft', 'Pending', 'Active', 'Sold', 'Private', 'Rejected'],
            message: '{VALUE} is not a valid status'
        },
        default: 'Draft'
    },

    // Moderation fields
    moderatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    moderatedAt: {
        type: Date
    },
    rejectionReason: {
        type: String,
        maxlength: 500
    },

    // Listing metadata
    condition: {
        type: String,
        enum: ['New', 'Like New', 'Good', 'Fair', 'Poor'],
        default: 'Good'
    },

    views: {
        type: Number,
        default: 0
    },

    favorites: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],

    // Location (for pickup)
    meetupLocation: {
        type: String,
        maxlength: 200,
        default: 'Campus Center'
    }

}, {
    timestamps: true
});

// Virtual for savings percentage (BR-002)
listingSchema.virtual('savingsPercentage').get(function () {
    if (!this.price.retail || this.price.retail <= 0) return 0;
    const savings = ((this.price.retail - this.price.asking) / this.price.retail) * 100;
    return Math.round(savings);
});

// Virtual for primary image
listingSchema.virtual('primaryImage').get(function () {
    if (this.images && this.images.length > 0) {
        return this.images[0].path;
    }
    return '/img/placeholder.jpg';
});

// Index for search optimization
listingSchema.index({ title: 'text', description: 'text' });
listingSchema.index({ status: 1, createdAt: -1 });
listingSchema.index({ owner: 1, status: 1 });
listingSchema.index({ category: 1, status: 1 });

// Ensure virtuals are included
listingSchema.set('toJSON', { virtuals: true });
listingSchema.set('toObject', { virtuals: true });

const Listing = mongoose.model('Listing', listingSchema);
export default Listing;
