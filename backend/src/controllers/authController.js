import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { uploadToCloudinary } from '../middlewares/upload.js';
import dotenv from 'dotenv';

dotenv.config();

// Create JWT token helper
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d'
  });
};

export const googleCallback = async (req, res) => {
  try {
    if (!req.user) {
      return res.redirect(`${process.env.FRONTEND_URL}/login?error=auth_failed`);
    }

    const token = generateToken(req.user.id);
    
    // Check if user profile is incomplete
    const isProfileIncomplete = !req.user.university_id || !req.user.roll_number || !req.user.student_id_card;
    
    // Redirect to frontend
    res.redirect(
      `${process.env.FRONTEND_URL}/auth-callback?token=${token}&isNewUser=${isProfileIncomplete}`
    );
  } catch (error) {
    console.error('Google callback error:', error);
    res.redirect(`${process.env.FRONTEND_URL}/login?error=server_error`);
  }
};

export const getCurrentUser = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT u.*, uni.name AS university_name 
       FROM users u 
       LEFT JOIN universities uni ON u.university_id = uni.id 
       WHERE u.id = ?`,
      [req.user.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }
    res.status(200).json(rows[0]);
  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

export const completeProfile = async (req, res) => {
  try {
    const {
      name,
      university_id,
      roll_number,
      phone,
      address,
      department,
      semester,
    } = req.body;

    if (
      !name ||
      !university_id ||
      !roll_number ||
      !phone ||
      !address ||
      !department ||
      !semester
    ) {
      return res.status(400).json({
        message: "All profile details are required.",
      });
    }

    if (!req.files || !req.files.student_id_card) {
      return res.status(400).json({
        message: "Student ID card file is required.",
      });
    }

    // check duplicate roll number
    const [existingRoll] = await pool.query(
      `
      SELECT id 
      FROM users 
      WHERE university_id = ? 
      AND roll_number = ? 
      AND id != ?
      `,
      [university_id, roll_number, req.user.id]
    );

    if (existingRoll.length > 0) {
      return res.status(400).json({
        message:
          "A student with this roll number already exists in this university.",
      });
    }

    let profilePhotoUrl = null;
    let studentIdUrl = null;

    // upload profile photo (optional)
    if (req.files.profile_photo) {
      profilePhotoUrl = await uploadToCloudinary(
        req.files.profile_photo[0].buffer,
        "campustrade/profile"
      );
    }

    // upload student ID (required)
    studentIdUrl = await uploadToCloudinary(
      req.files.student_id_card[0].buffer,
      "campustrade/student-id"
    );

    await pool.query(
      `
      UPDATE users
      SET
        name = ?,
        phone = ?,
        address = ?,
        university_id = ?,
        roll_number = ?,
        department = ?,
        semester = ?,
        student_id_card = ?,
        profile_photo = COALESCE(?, profile_photo),
        is_verified = FALSE
      WHERE id = ?
      `,
      [
        name,
        phone,
        address,
        university_id,
        roll_number,
        department,
        semester,
        studentIdUrl,
        profilePhotoUrl,
        req.user.id,
      ]
    );

    const [updatedUser] = await pool.query(
      `
      SELECT u.*, uni.name AS university_name
      FROM users u
      LEFT JOIN universities uni ON u.university_id = uni.id
      WHERE u.id = ?
      `,
      [req.user.id]
    );

    res.status(200).json({
      message: "Profile completed successfully. Pending verification.",
      user: updatedUser[0],
    });
  } catch (error) {
    console.error("Complete profile error:", error);

    res.status(500).json({
      message: "Internal server error.",
    });
  }
};