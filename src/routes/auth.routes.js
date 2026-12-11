import express from 'express';
import rateLimit from 'express-rate-limit'
import { registerUser, loginUser, forgotPassword, resetPassword } from '../controllers/auth.controller.js';

const router = express.Router();

// Limit password recovery requests .
const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many password reset requests. Please try again later.'
  }
});

const resetPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many attempts. Please try again later.'
  }
});

// Public authentication routes.
router.post('/register', registerUser);
router.post('/login', loginUser);

// Password recovery routes with rate limiting.
router.post('/forgot-password', forgotPasswordLimiter, forgotPassword);
router.post('/reset-password', resetPasswordLimiter, resetPassword);

export default router;

