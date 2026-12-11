
import express from 'express';
import upload from '../middleware/upload.middleware.js';
import { protect } from '../middleware/auth.middleware.js';
import {
    getMyProfile,
    updateMyProfile,
    uploadProfileImage
} from '../controllers/profile.controller.js';

const router = express.Router();


// Require authentication for all profile operations.
router.use(protect);

// Retrieve and update the logged in user's profile.
router.get('/me', getMyProfile);
router.patch('/me', updateMyProfile);

// Upload a profile image using Multer middleware.
router.post('/upload-image', upload.single('image'), uploadProfileImage);

export default router;
