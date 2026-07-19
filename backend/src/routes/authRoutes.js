import express from 'express';
import passport from 'passport';
import { googleCallback, getCurrentUser, completeProfile } from '../controllers/authController.js';
import { protect } from '../middlewares/auth.js';
import upload from '../middlewares/upload.js';

const router = express.Router();

// Trigger Google OAuth Login
router.get(
  '/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

// Google OAuth Callback Route
router.get(
  '/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: '/login?error=unauthorized' }),
  googleCallback
);

// Get current user details
router.get('/me', protect, getCurrentUser);

// Complete profile registration
router.post(
  '/complete-profile',
  protect,
  upload.fields([
  { name: "profile_photo", maxCount: 1 },
  { name: "student_id_card", maxCount: 1 },
]),
  completeProfile
);

export default router;
