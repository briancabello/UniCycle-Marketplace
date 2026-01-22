import mongoose from 'mongoose';

const listingSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },

    description: {
        type: String,
        required: true
    },

    category: {
        type: String,
        required: true
    },

    price: {
        retail: { type: Number, required: true }, // Used for BR-002
        asking: { type: Number, required: true }  // Used for BR-002
    },

    images: [
        {
            path: { type: String, required: true },
            isApproved: { type: Boolean, default: false }, // For UC-07
            uploadedAt: { type: Date, default: Date.now }
        }
    ],

    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User', // Links to your User model
        required: true
    },

    status: {
        type: String,
        enum: ['Draft', 'Pending', 'Active', 'Sold', 'Private'],
        default: 'Draft'
    },

    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

// CRITICAL: This is the default export your controller is looking for
const Listing = mongoose.model('Listing', listingSchema);
export default Listing;