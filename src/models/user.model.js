import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },
        password: {
            type: String,
            required: true,
            select: false
        },
        role: {
            type: String,
            enum: ['USER', 'RECIPE_CREATOR', 'ADMIN'],
            default: 'USER',
            required: true
        },
        isBlocked: {
            type: Boolean,
            default: false
        },
        profileImage: {
            type: String,
            default: ''
        },
        dietaryPreferences: {
            type: [String],
            default: []
        },
        allergies: {
            type: [String],
            default: []
        },
        resetPasswordTokenHash: {
            type: String,
            select: false
        },
        resetPasswordExpires:{
            type: Date,
            select: false
        }
    },
    {
        timestamps: true
    }
);

userSchema.index(
    {role:1},
    {
        unique: true,
        partialFilterExpression: {
            role: 'ADMIN'
        }
    }
);

const User = mongoose.model('User', userSchema);

export default User;