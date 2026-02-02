import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema({
    firstName: {
        type: String,
        required: [true, 'First name is required'],
        trim: true,
        minlength: 2,
        maxlength: 50
    },

    middleName: {
        type: String,
        trim: true,
        default: "",
        maxlength: 50
    },

    lastName: {
        type: String,
        required: [true, 'Last name is required'],
        trim: true,
        minlength: 2,
        maxlength: 50
    },

    username: {
        type: String,
        required: [true, 'Username is required'],
        unique: true,
        trim: true,
        lowercase: true,
        minlength: 3,
        maxlength: 20,
        match: [/^[a-zA-Z0-9_]+$/, 'Usernames can only contain letters, numbers, and underscores']
    },

    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        lowercase: true,
        trim: true,
        match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please use a valid email address']
    },

    password: {
        type: String,
        required: [true, 'Password is required'],
        minlength: 8
    },

    role: {
        type: String,
        required: true,
        enum: ['student', 'admin'],
        default: 'student'
    },

    dateOfBirth: {
        type: Date,
        required: [true, 'Date of birth is required'],
        validate: {
            validator: function (value) {
                const sixteenYearsAgo = new Date();
                sixteenYearsAgo.setFullYear(sixteenYearsAgo.getFullYear() - 16);
                return value <= sixteenYearsAgo;
            },
            message: 'You must be at least 16 years old to join UniCycle'
        }
    },

    phoneNumber: {
        type: String,
        required: [true, 'Phone number is required'],
        trim: true,
        match: [/^\(\d{3}\) \d{3}-\d{4}$/, 'Please use the format (XXX) XXX-XXXX']
    },

    address: {
        street: {
            type: String,
            required: [true, 'Street address is required'],
            trim: true,
            minlength: 5,
            maxlength: 100
        },
        city: {
            type: String,
            required: [true, 'City is required'],
            trim: true,
            minlength: 2,
            maxlength: 50
        },
        state: {
            type: String,
            required: [true, 'State is required'],
            trim: true,
            minlength: 2,
            maxlength: 50
        },
        zipCode: {
            type: String,
            required: [true, 'Zip code is required'],
            trim: true,
            minlength: 5,
            maxlength: 10
        }
    },

    avatar: {
        type: String,
        default: '/img/default-avatar.png'
    },

    bio: {
        type: String,
        maxlength: 500,
        default: ''
    },

    lastLogin: {
        type: Date
    }
}, { timestamps: true });

// --- PASSWORD HASHING ---
// userSchema.pre('save', async function (next) {
//     // Only hash if password was modified
//     if (!this.isModified('password')) return next();

//     try {
//         const salt = await bcrypt.genSalt(10);
//         this.password = await bcrypt.hash(this.password, salt);
//         next();
//     } catch (error) {
//         next(error);
//     }
// });
userSchema.pre('save', async function () {
    if (!this.isModified('password')) return;
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

// --- PASSWORD COMPARISON METHOD ---
userSchema.methods.comparePassword = async function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

// Virtual for full name
userSchema.virtual('fullName').get(function () {
    const middle = this.middleName ? ` ${this.middleName} ` : ' ';
    return `${this.firstName}${middle}${this.lastName}`;
});

// Virtual for display address
userSchema.virtual('displayAddress').get(function () {
    return `${this.address.street}, ${this.address.city}, ${this.address.state} ${this.address.zipCode}`;
});

// Ensure virtuals are included in JSON
userSchema.set('toJSON', { virtuals: true });
userSchema.set('toObject', { virtuals: true });

export default mongoose.model("User", userSchema);
