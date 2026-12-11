import express from 'express';

import { protect } from '../middleware/auth.middleware.js';

import { getWeeklyMealPlan, saveWeeklyMealPlan, deleteWeeklyMealPlan } from '../controllers/mealPlan.controller.js';

const router = express.Router();

// Require authentication for all meal plan operations.
router.use(protect);

// Retrieve the user's weekly meal plan.
router.get('/week', getWeeklyMealPlan);

// Create or update the user's weekly meal plan.
router.put('/week', saveWeeklyMealPlan);

// Delete the user's weekly meal plan.
router.delete('/week', deleteWeeklyMealPlan);

export default router;