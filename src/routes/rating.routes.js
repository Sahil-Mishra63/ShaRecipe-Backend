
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

router.use(protect);

router.get(
    '/:recipeId',
    optionalProtect,
    getRecipeRatings
);

router.post(
    '/:recipeId',
    authorizeRoles('USER', 'RECIPE_CREATOR'),
    submitRating
);

export default router;
