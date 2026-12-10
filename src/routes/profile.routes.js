
import express from 'express';
import upload from '../middleware/upload.middleware.js';
import { protect } from '../middleware/auth.middleware.js';
import {
    getMyProfile,
    updateMyProfile,
    uploadProfileImage
} from '../controllers/profile.controller.js';

const router = express.Router();

router.use(protect);

router.get('/me', getMyProfile);
router.patch('/me', updateMyProfile);

router.post('/upload-image', upload.single('image'), uploadProfileImage);

export default router;
