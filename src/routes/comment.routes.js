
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

router.get(
    '/:recipeId',
    getRecipeComments
);

router.get(
    '/admin/all',
    protect,
    authorizeRoles('ADMIN'),
    getAllCommentsForAdmin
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
    protect,
    authorizeRoles('ADMIN'),
    moderateComment
);

export default router;
