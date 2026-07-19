import express from 'express';
import { addToWishlist, removeFromWishlist, getWishlist } from '../controllers/wishlistController.js';
import { protect, checkProfileComplete, checkVerified } from '../middlewares/auth.js';

const router = express.Router();

router.use(protect);

// Get user's wishlist
router.get('/', getWishlist);

// Add listing to wishlist (Requires verification)
router.post('/', checkProfileComplete, checkVerified, addToWishlist);

// Remove listing from wishlist (Requires verification)
router.delete('/:listing_id', checkProfileComplete, checkVerified, removeFromWishlist);

export default router;
