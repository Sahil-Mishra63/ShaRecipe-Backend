
import express from 'express';

import {
  getDashboardStats,
  getAllUsers
} from '../controllers/admin.controller.js';

import {
  protect,
  authorizeRoles
} from '../middleware/auth.middleware.js';

const router = express.Router();


router.use(protect, authorizeRoles('ADMIN'));

router.get('/dashboard/stats', getDashboardStats);
router.get('/users', getAllUsers);

export default router;
