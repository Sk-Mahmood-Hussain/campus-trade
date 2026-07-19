import express from "express";
import {
  getActiveBanners,
  getAllBanners,
  createBanner,
  updateBanner,
  deleteBanner,
  trackBannerClick,
} from "../controllers/bannerController.js";
import { protect, restrictTo } from "../middlewares/auth.js";
import upload from "../middlewares/upload.js";

const router = express.Router();

// Public routes
router.get("/", getActiveBanners);
router.post("/:id/click", trackBannerClick);

// Admin-protected routes
router.get("/all", protect, restrictTo("admin"), getAllBanners);
router.post(
  "/",
  protect,
  restrictTo("admin"),
  upload.single("image"),
  createBanner
);
router.put(
  "/:id",
  protect,
  restrictTo("admin"),
  upload.single("image"),
  updateBanner
);
router.delete("/:id", protect, restrictTo("admin"), deleteBanner);

export default router;
