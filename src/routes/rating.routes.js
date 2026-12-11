
import express from 'express';

import {
    submitRating,
    getRecipeRatings
} from '../controllers/rating.controller.js';

import {
    protect,
    authorizeRoles,
    optionalProtect
} from '../middleware/auth.middleware.js';

const router = express.Router();

// Require authentication for all rating routes.
router.use(protect);

// Retrieve ratings for a recipe.
router.get(
    '/:recipeId',
    optionalProtect,
    getRecipeRatings
);

// Allow users and recipe creators to submit ratings.
router.post(
    '/:recipeId',
    authorizeRoles('USER', 'RECIPE_CREATOR'),
    submitRating
);

export default router;
