
import User from '../models/user.model.js';
import cloudinary from '../config/cloudinary.js';

//Fetches the authenticated user's profile.
export const getMyProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId)
            .select('-password -resetPasswordTokenHash -resetPasswordExpires');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User profile not found.'
            });
        }

        return res.status(200).json({
            success: true,
            user
        });

    } catch (error) {
        console.error('Get profile error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to fetch your profile.'
        });
    }
};

// Validates and updates the authenticated user's profile information.
export const updateMyProfile = async (req, res) => {
    try {
        const { name, dietaryPreferences, allergies } = req.body;

        const updates = {};

        if (name !== undefined) {
            if (typeof name !== 'string' || !name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: 'Name cannot be empty.'
                });
            }

            updates.name = name.trim();
        }

        if (dietaryPreferences !== undefined) {
            if (
                !Array.isArray(dietaryPreferences) ||
                !dietaryPreferences.every(item => typeof item === 'string')
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid dietary preferences.'
                });
            }

            updates.dietaryPreferences = dietaryPreferences
                .map(item => item.trim())
                .filter(Boolean);
        }

        if (allergies !== undefined) {
            if (
                !Array.isArray(allergies) ||
                !allergies.every(item => typeof item === 'string')
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid allergies.'
                });
            }

            updates.allergies = allergies
                .map(item => item.trim())
                .filter(Boolean);
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No valid profile information provided.'
            });
        }

        const user = await User.findByIdAndUpdate(
            req.user.userId,
            { $set: updates },
            {
                new: true,
                runValidators: true
            }
        ).select('-password -resetPasswordTokenHash -resetPasswordExpires');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User profile not found.'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Profile updated successfully.',
            user
        });

    } catch (error) {
        console.error('Update profile error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to update your profile.'
        });
    }
};

// Uploads the profile image to Cloudinary and saves its URL in the user's account.
export const uploadProfileImage = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'Please select a profile image.'
            });
        }

        const uploadResult = await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                {
                    folder: 'sharecipe/profiles',
                    resource_type: 'image'
                },
                (error, result) => {
                    if (error) {
                        reject(error);
                    } else {
                        resolve(result);
                    }
                }
            );

            stream.end(req.file.buffer);
        });

        const user = await User.findByIdAndUpdate(
            req.user.userId,
            {
                $set: {
                    profileImage: uploadResult.secure_url
                }
            },
            {
                new: true
            }
        ).select('-password -resetPasswordTokenHash -resetPasswordExpires');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User profile not found.'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Profile picture updated successfully.',
            imageUrl: uploadResult.secure_url,
            user
        });

    } catch (error) {
        console.error('Profile image upload error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to upload profile picture.'
        });
    }
};
