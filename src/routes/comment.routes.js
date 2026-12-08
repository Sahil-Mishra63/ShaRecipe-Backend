
import express from 'express';

import {
    createComment,
    getRecipeComments,
    updateComment,
    deleteComment,
    moderateComment
} from '../controllers/comment.controller.js';

import {
    protect,
    authorizeRoles
} from '../middleware/auth.middleware.js';

const router = express.Router();

// router.use(protect);

router.get(
    '/:recipeId',
    getRecipeComments
);

router.post(
    '/:recipeId',
    protect,
    authorizeRoles('USER', 'RECIPE_CREATOR'),
    createComment
);

router.put(
    '/:id',
    protect,
    authorizeRoles('USER', 'RECIPE_CREATOR'),
    updateComment
);

router.delete(
    '/:id',
    protect,
    authorizeRoles('USER', 'RECIPE_CREATOR', 'ADMIN'),
    deleteComment
);

router.patch(
    '/:id/moderate',
    authorizeRoles('ADMIN'),
    moderateComment
);

export default router;
