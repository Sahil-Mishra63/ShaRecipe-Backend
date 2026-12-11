
import express from 'express';
import { protect } from '../middleware/auth.middleware.js';
import {
  getPersonalizedRecommendations
} from '../controllers/recommendation.controller.js';

const router = express.Router();

router.get('/', protect, getPersonalizedRecommendations);

export default router;
