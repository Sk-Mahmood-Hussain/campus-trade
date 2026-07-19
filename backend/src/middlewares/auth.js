import jwt from "jsonwebtoken";
import pool from "../config/db.js";
import dotenv from "dotenv";

dotenv.config();

/*
|--------------------------------------------------------------------------
| Protect Route Middleware
|--------------------------------------------------------------------------
*/

export const protect = async (req, res, next) => {
  try {
    let token = null;

    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        message: "Authentication required. Token missing.",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const [rows] = await pool.query(
      `
      SELECT 
        id,
        name,
        email,
        role,
        is_verified,
        is_banned,
        university_id,
        roll_number,
        phone,
        address,
        student_id_card,
        profile_photo
      FROM users
      WHERE id = ?
      LIMIT 1
      `,
      [decoded.id]
    );

    if (!rows.length) {
      return res.status(401).json({
        message: "User not found.",
      });
    }

    const user = rows[0];

    if (user.is_banned) {
      return res.status(403).json({
        message: "Your account has been banned.",
        code: "ACCOUNT_BANNED",
      });
    }

    req.user = user;

    next();
  } catch (error) {
    console.error("Auth middleware error:", error.message);

    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        message: "Session expired. Please login again.",
        code: "TOKEN_EXPIRED",
      });
    }

    return res.status(401).json({
      message: "Invalid authentication token.",
      code: "INVALID_TOKEN",
    });
  }
};

/*
|--------------------------------------------------------------------------
| Role Restriction Middleware
|--------------------------------------------------------------------------
*/

export const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: "Unauthorized access.",
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Access denied.",
        code: "ROLE_RESTRICTED",
      });
    }

    next();
  };
};

/*
|--------------------------------------------------------------------------
| Profile Completion Check
|--------------------------------------------------------------------------
*/

export const checkProfileComplete = (req, res, next) => {
  const {
    university_id,
    roll_number,
    phone,
    address,
    student_id_card,
  } = req.user;

  const isComplete =
    university_id &&
    roll_number &&
    phone &&
    address &&
    student_id_card;

  if (!isComplete) {
    return res.status(403).json({
      message: "Complete your profile before continuing.",
      code: "PROFILE_INCOMPLETE",
    });
  }

  next();
};

/*
|--------------------------------------------------------------------------
| Verification Check
|--------------------------------------------------------------------------
*/

export const checkVerified = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      message: "Unauthorized access.",
    });
  }

  if (req.user.role === "admin") {
    return next();
  }

  if (!req.user.is_verified) {
    return res.status(403).json({
      message: "Your account is pending admin verification.",
      code: "PENDING_VERIFICATION",
    });
  }

  next();
};