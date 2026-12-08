
import express from 'express';
import upload from '../middleware/upload.middleware.js';

import {
  createRecipe,
  getPublishedRecipes,
  getRecipeById,
  getMyRecipes,
  updateRecipe,
  deleteRecipe,
  getAllRecipesForAdmin,
  uploadRecipeImage
} from '../controllers/recipe.controller.js';

import {
  protect,
  authorizeRoles,
  optionalProtect
} from '../middleware/auth.middleware.js';

const router = express.Router();

router.post(
  '/upload-image',
  protect,
  authorizeRoles('RECIPE_CREATOR'),
  upload.single('image'),
  uploadRecipeImage
);

router.get('/', getPublishedRecipes);

router.get('/my-recipes',protect,authorizeRoles('RECIPE_CREATOR'),getMyRecipes);

router.get('/admin/all',protect,authorizeRoles('ADMIN'),getAllRecipesForAdmin);

router.post('/',protect,authorizeRoles('RECIPE_CREATOR'),createRecipe);

router.get('/:id', optionalProtect, getRecipeById);

router.put('/:id',protect,authorizeRoles('RECIPE_CREATOR', 'ADMIN'),updateRecipe);

router.delete('/:id',protect,authorizeRoles('RECIPE_CREATOR', 'ADMIN'),deleteRecipe);

export default router;
