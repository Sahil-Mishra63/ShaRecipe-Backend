import express from 'express';

import { protect } from '../middleware/auth.middleware.js';

import { getWeeklyMealPlan, saveWeeklyMealPlan, deleteWeeklyMealPlan } from '../controllers/mealPlan.controller.js';

const router = express.Router();

router.use(protect);

router.get('/week', getWeeklyMealPlan);
router.put('/week', saveWeeklyMealPlan);
router.delete('/week', deleteWeeklyMealPlan);

export default router;