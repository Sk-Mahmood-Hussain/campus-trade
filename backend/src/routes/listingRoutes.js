import express from "express";

console.log("Listing routes loaded");
import {
  createListing,
  updateListing,
  updateListingStatus,
  deleteListing,
  getListings,
  getListingById,
  generateDescription,
  getRecommendations,
  incrementListingView,
} from "../controllers/listingController.js";

import {
  protect,
  checkProfileComplete,
  checkVerified,
} from "../middlewares/auth.js";

import upload from "../middlewares/upload.js";

const router = express.Router();

/*
|--------------------------------------------------------------------------
| PUBLIC ROUTES
|--------------------------------------------------------------------------
*/

// All listings
router.get("/", getListings);

// Recommendations
router.get("/recommendations", getRecommendations);

// Increment listing views
router.put("/:id/view", incrementListingView);

// IMPORTANT:
// status route BEFORE /:id
router.put("/:id/status", protect, updateListingStatus);

// Get single listing
router.get("/:id", getListingById);

/*
|--------------------------------------------------------------------------
| PROTECTED ROUTES
|--------------------------------------------------------------------------
*/

// Create listing
router.post(
  "/",
  protect,
  checkProfileComplete,
  checkVerified,
  upload.array("images", 5),
  createListing,
);

// Full listing update
router.put(
  "/:id",
  protect,
  checkProfileComplete,
  upload.array("images", 5),
  updateListing,
);

// Delete listing
router.delete("/:id", protect, deleteListing);

// AI Description
router.post(
  "/generate-description",
  protect,
  checkProfileComplete,
  checkVerified,
  generateDescription,
);

export default router;
