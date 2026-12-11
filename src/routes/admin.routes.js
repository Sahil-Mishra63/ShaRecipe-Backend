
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

// Restrict all admin routes to authenticated ADMIN users.
router.use(protect, authorizeRoles('ADMIN'));

// Admin dashboard statistics and user management routes.
router.get('/dashboard/stats', getDashboardStats);
router.get('/users', getAllUsers);

// Block or restore a user's account.
router.patch('/users/:id/block', blockUser);
router.patch('/users/:id/unblock', unblockUser);

export default router;
