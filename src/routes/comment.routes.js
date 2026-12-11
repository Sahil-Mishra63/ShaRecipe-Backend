
import express from 'express';

import {
    createComment,
    getRecipeComments,
    updateComment,
    deleteComment,
    moderateComment,
    getAllCommentsForAdmin
} from '../controllers/comment.controller.js';

import {
    protect,
    authorizeRoles
} from '../middleware/auth.middleware.js';

const router = express.Router();

// router.use(protect);

// Public route to retrieve comments for a recipe.
router.get(
    '/:recipeId',
    getRecipeComments
);

// Admin only route to view all comments.
router.get(
    '/admin/all',
    protect,
    authorizeRoles('ADMIN'),
    getAllCommentsForAdmin
);

// Allow registered users and recipe creators to add comments.
router.post(
    '/:recipeId',
    protect,
    authorizeRoles('USER', 'RECIPE_CREATOR'),
    createComment
);

// Allow users to update their comments.
router.put(
    '/:id',
    protect,
    authorizeRoles('USER', 'RECIPE_CREATOR'),
    updateComment
);

// Allow users to delete comments.
router.delete(
    '/:id',
    protect,
    authorizeRoles('USER', 'RECIPE_CREATOR', 'ADMIN'),
    deleteComment
);

// Admin only route to hide or restore comments.
router.patch(
    '/:id/moderate',
    protect,
    authorizeRoles('ADMIN'),
    moderateComment
);

export default router;
