
import mongoose from 'mongoose';
import Rating from '../models/rating.model.js';
import Recipe from '../models/recipe.model.js';

const validId = (id) => mongoose.isValidObjectId(id);

// Updates a recipe's average rating and total rating count.
const updateRecipeAverage = async (recipeId) => {
    const result = await Rating.aggregate([
        {
            $match: {
                recipeId: new mongoose.Types.ObjectId(recipeId)
            }
        },
        {
            $group: {
                _id: '$recipeId',
                averageRating: { $avg: '$value' },
                totalRatings: { $sum: 1 }
            }
        }
    ]);

    const average = result[0]?.averageRating ?? 0;
    const count = result[0]?.totalRatings ?? 0;

    await Recipe.findByIdAndUpdate(recipeId, {
        rating: Math.round(average * 10) / 10,
        ratingCount: count
    });

    return {
        rating: Math.round(average * 10) / 10,
        ratingCount: count
    };
};

// Allows an authenticated user to submit or update their rating for a recipe.
export const submitRating = async (req, res) => {
    try {
        const { recipeId } = req.params;
        const value = Number(req.body.value);

        if (!validId(recipeId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid recipe ID.'
            });
        }

        if (!Number.isInteger(value) || value < 1 || value > 5) {
            return res.status(400).json({
                success: false,
                message: 'Rating must be a whole number between 1 and 5.'
            });
        }

        const recipe = await Recipe.findOne({
            _id: recipeId,
            status: 'Published'
        });

        if (!recipe) {
            return res.status(404).json({
                success: false,
                message: 'Published recipe not found.'
            });
        }

        const userId = req.user.userId;

        try {
            await Rating.findOneAndUpdate(
                { userId, recipeId },
                { $set: { value } },
                {
                    new: true,
                    upsert: true,
                    runValidators: true,
                    setDefaultsOnInsert: true
                }
            );
        } catch (error) {
            // Handle a simultaneous first-time rating request.
            if (error.code !== 11000) throw error;

            await Rating.findOneAndUpdate(
                { userId, recipeId },
                { $set: { value } },
                { new: true, runValidators: true }
            );
        }

        const summary = await updateRecipeAverage(recipeId);

        return res.status(200).json({
            success: true,
            message: 'Your rating has been saved.',
            userRating: value,
            ...summary
        });

    } catch (error) {
        console.error('Submit rating error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to save your rating.'
        });
    }
};

// Retrieves a recipe's rating summary and the current user's rating, if available.
export const getRecipeRatings = async (req, res) => {
    try {
        const { recipeId } = req.params;

        if (!validId(recipeId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid recipe ID.'
            });
        }

        const recipe = await Recipe.findOne({
            _id: recipeId,
            status: 'Published'
        }).select('_id');

        if (!recipe) {
            return res.status(404).json({
                success: false,
                message: 'Published recipe not found.'
            });
        }

        const [result, userRating] = await Promise.all([
            Rating.aggregate([
                {
                    $match: {
                        recipeId: new mongoose.Types.ObjectId(recipeId)
                    }
                },
                {
                    $group: {
                        _id: '$recipeId',
                        averageRating: { $avg: '$value' },
                        totalRatings: { $sum: 1 }
                    }
                }
            ]),
            req.user
                ? Rating.findOne({
                    recipeId,
                    userId: req.user.userId
                }).select('value')
                : Promise.resolve(null)
        ]);

        const average = result[0]?.averageRating ?? 0;

        return res.status(200).json({
            success: true,
            rating: Math.round(average * 10) / 10,
            ratingCount: result[0]?.totalRatings ?? 0,
            userRating: userRating?.value ?? 0
        });

    } catch (error) {
        console.error('Get ratings error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to fetch ratings.'
        });
    }
};
