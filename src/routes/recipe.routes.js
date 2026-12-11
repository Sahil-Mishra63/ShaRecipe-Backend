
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

// Allow recipe creators to upload recipe images.
router.post(
  '/upload-image',
  protect,
  authorizeRoles('RECIPE_CREATOR'),
  upload.single('image'),
  uploadRecipeImage
);

// Public route to retrieve published recipes.
router.get('/', getPublishedRecipes);

// Retrieve recipes created by the logged in creator.
router.get('/my-recipes',protect,authorizeRoles('RECIPE_CREATOR'),getMyRecipes);

// Admin only route to retrieve all recipes.
router.get('/admin/all',protect,authorizeRoles('ADMIN'),getAllRecipesForAdmin);

// Allow recipe creators to publish new recipes.
router.post('/',protect,authorizeRoles('RECIPE_CREATOR'),createRecipe);

// Retrieve a recipe by ID, with optional user authentication.
router.get('/:id', optionalProtect, getRecipeById);

// Allow creators to update or delete their own recipes. Admins can manage all recipes.
router.put('/:id',protect,authorizeRoles('RECIPE_CREATOR', 'ADMIN'),updateRecipe);

router.delete('/:id',protect,authorizeRoles('RECIPE_CREATOR', 'ADMIN'),deleteRecipe);

export default router;
