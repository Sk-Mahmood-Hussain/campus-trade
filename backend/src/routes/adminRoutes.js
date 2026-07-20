import express from 'express';
import {
  getPendingVerifications,
  verifyStudent,
  rejectVerification,
  requestReupload,
  toggleBanUser,
  getListingReports,
  resolveListingReport,
  requestFeatured,
  getFeaturedRequests,
  handleFeaturedRequest,
  getModerationLogs,
  getAnalytics,
  fileReport,
  checkListingReportStatus
} from '../controllers/adminController.js';
import { protect, restrictTo, checkProfileComplete, checkVerified } from '../middlewares/auth.js';

const router = express.Router();

// Student-facing actions
router.post('/reports', protect, checkProfileComplete, checkVerified, fileReport);
router.get('/reports/check/:listingId', protect, checkListingReportStatus);
router.post('/featured-requests', protect, checkProfileComplete, checkVerified, requestFeatured);

// Admin-facing control panel
router.get('/verifications', protect, restrictTo('admin'), getPendingVerifications);
router.post('/verifications/:userId/approve', protect, restrictTo('admin'), verifyStudent);
router.post('/verifications/:userId/reject', protect, restrictTo('admin'), rejectVerification);
router.post('/verifications/:userId/request-reupload', protect, restrictTo('admin'), requestReupload);
router.post('/users/:userId/ban', protect, restrictTo('admin'), toggleBanUser);

router.get('/reports', protect, restrictTo('admin'), getListingReports);
router.post('/reports/:reportId/resolve', protect, restrictTo('admin'), resolveListingReport);

router.get('/featured-requests', protect, restrictTo('admin'), getFeaturedRequests);
router.post('/featured-requests/:requestId/handle', protect, restrictTo('admin'), handleFeaturedRequest);

router.get('/moderation-logs', protect, restrictTo('admin'), getModerationLogs);
router.get('/analytics', protect, restrictTo('admin'), getAnalytics);

export default router;
