
import express from 'express';

import {
  getDashboardStats,
  getAllUsers
} from '../controllers/admin.controller.js';

import {
  protect,
  authorizeRoles
} from '../middleware/auth.middleware.js';

import {
  blockUser,
  unblockUser
} from '../controllers/admin.controller.js';

const router = express.Router();


router.use(protect, authorizeRoles('ADMIN'));

router.get('/dashboard/stats', getDashboardStats);
router.get('/users', getAllUsers);

router.patch('/users/:id/block', blockUser);
router.patch('/users/:id/unblock', unblockUser);

export default router;
