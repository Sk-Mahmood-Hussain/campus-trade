import express from 'express';
import { getNotifications, markAsRead, markAllAsRead } from '../controllers/notificationController.js';
import { protect, checkProfileComplete } from '../middlewares/auth.js';

const router = express.Router();

router.use(protect);
router.use(checkProfileComplete);

// Get notifications
router.get('/', getNotifications);

// Mark all as read
router.put('/read-all', markAllAsRead);

// Mark specific notification as read
router.put('/:notificationId/read', markAsRead);

export default router;
