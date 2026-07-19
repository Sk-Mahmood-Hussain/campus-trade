import express from "express";
import {
  getProfileStats,
  getMyListings,
  updateProfile,
  updateStudentID,
  getTopSellers,
  getPublicSellerProfile,
} from "../controllers/userController.js";
import { protect } from "../middlewares/auth.js";
import upload from "../middlewares/upload.js";

const router = express.Router();

// Public routes
router.get("/top-sellers", getTopSellers);
router.get("/seller/:id", getPublicSellerProfile);

router.use(protect);

router.get("/stats", getProfileStats);
router.get("/my-listings", getMyListings);

router.put("/profile", upload.single("profile_photo"), updateProfile);

router.put("/student-id", upload.single("student_id_card"), updateStudentID);

export default router;