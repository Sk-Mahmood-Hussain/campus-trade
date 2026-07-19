import pool from "../config/db.js";
import { uploadToCloudinary } from "../middlewares/upload.js";


export const getMyListings = async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await pool.query(
      `
      SELECT 
        l.*,
        c.name AS category_name,
        (SELECT COUNT(*) FROM chats ch WHERE ch.listing_id = l.id) AS chats,
        (SELECT COUNT(*) FROM wishlist w WHERE w.listing_id = l.id) AS saved,
        (SELECT COUNT(*) FROM reports r WHERE r.listing_id = l.id) AS reports
      FROM listings l
      JOIN categories c ON l.category_id = c.id
      WHERE l.seller_id = ?
      AND l.status != 'deleted'
      ORDER BY l.created_at DESC
      `,
      [userId]
    );

    res.status(200).json(rows);
  } catch (error) {
    console.error("Get my listings error:", error);
    res.status(500).json({
      message: "Internal server error",
    });
  }
};

export const getProfileStats = async (req, res) => {
  try {
    const userId = req.user.id;

    // ACTIVE
    const [[activeListings]] = await pool.query(
      `
      SELECT COUNT(*) as total
      FROM listings
      WHERE seller_id = ?
      AND status = 'available'
      `,
      [userId]
    );

    // SOLD
    const [[soldListings]] = await pool.query(
      `
      SELECT COUNT(*) as total,
      COALESCE(SUM(price),0) as earnings
      FROM listings
      WHERE seller_id = ?
      AND status = 'sold'
      `,
      [userId]
    );

    // RENTED
    const [[rentedListings]] = await pool.query(
      `
      SELECT COUNT(*) as total,
      COALESCE(SUM(daily_rate),0) as rent_income
      FROM listings
      WHERE seller_id = ?
      AND status = 'rented'
      `,
      [userId]
    );

    // HIDDEN
    const [[hiddenListings]] = await pool.query(
      `
      SELECT COUNT(*) as total
      FROM listings
      WHERE seller_id = ?
      AND status = 'hidden'
      `,
      [userId]
    );

    // TOTAL LISTINGS
    const [[totalListings]] = await pool.query(
      `
      SELECT COUNT(*) as total
      FROM listings
      WHERE seller_id = ?
      `,
      [userId]
    );

    // TOTAL WISHLIST SAVES
    const [[wishlistStats]] = await pool.query(
      `
      SELECT COUNT(*) as total
      FROM wishlist w
      JOIN listings l ON l.id = w.listing_id
      WHERE l.seller_id = ?
      `,
      [userId]
    );

    // TOTAL CHATS
    const [[chatStats]] = await pool.query(
      `
      SELECT COUNT(*) as total
      FROM chats
      WHERE seller_id = ?
      `,
      [userId]
    );

    // TOTAL PROFILE VIEWS (placeholder until listing_views table exists)
    const [[viewStats]] = await pool.query(
      `
      SELECT COALESCE(SUM(views),0) as total
      FROM listings
      WHERE seller_id = ?
      `,
      [userId]
    );

    // TOP LISTING
    const [topListings] = await pool.query(
      `
      SELECT 
        id,
        title,
        price,
        views,
        status
      FROM listings
      WHERE seller_id = ?
      ORDER BY views DESC
      LIMIT 1
      `,
      [userId]
    );

    // REVIEWS
    const [reviews] = await pool.query(
      `
      SELECT 
        r.id,
        r.rating,
        r.review,
        r.created_at,
        u.name as buyer_name,
        u.profile_photo as buyer_photo
      FROM reviews r
      JOIN users u ON r.buyer_id = u.id
      WHERE r.seller_id = ?
      ORDER BY r.created_at DESC
      `,
      [userId]
    );

    const totalEarnings = Number(soldListings.earnings || 0);
    const totalRentIncome = Number(rentedListings.rent_income || 0);
    const totalRevenue = totalEarnings + totalRentIncome;

    const conversionRate =
      viewStats.total > 0
        ? (
            ((soldListings.total + rentedListings.total) /
              viewStats.total) *
            100
          ).toFixed(2)
        : 0;

    res.status(200).json({
      totalListings: totalListings.total,
      activeListings: activeListings.total,
      soldListings: soldListings.total,
      rentedListings: rentedListings.total,
      hiddenListings: hiddenListings.total,

      totalEarnings,
      totalRentIncome,
      totalRevenue,

      totalViews: viewStats.total,
      totalWishlist: wishlistStats.total,
      totalChats: chatStats.total,

      conversionRate,

      topListing: topListings[0] || null,

      reviews,
    });
  } catch (error) {
    console.error("Profile stats error:", error);

    res.status(500).json({
      message: "Internal server error",
    });
  }
};
export const updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const {
      name,
      phone,
      address,
      university_id,
      roll_number,
      department,
      semester
    } = req.body;

    let profilePhoto = null;

    if (req.file) {
      profilePhoto = await uploadToCloudinary(
        req.file.buffer,
        "campustrade/profile"
      );
    }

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
        profile_photo = COALESCE(?, profile_photo)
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
        profilePhoto,
        userId
      ]
    );

    res.status(200).json({
      message: "Profile updated successfully"
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Profile update failed"
    });
  }
};


export const updateStudentID = async (req, res) => {
  try {
    const userId = req.user.id;

    if (!req.file) {
      return res.status(400).json({
        message: "Student ID required"
      });
    }

    const idCardUrl = await uploadToCloudinary(
      req.file.buffer,
      "campustrade/student-id"
    );

    await pool.query(
      `
      UPDATE users
      SET student_id_card = ?, is_verified = FALSE
      WHERE id = ?
      `,
      [idCardUrl, userId]
    );

    res.status(200).json({
      message: "Student ID updated successfully"
    });
  } catch (error) {
    console.error("Student ID update error:", error);

    res.status(500).json({
      message: "Internal server error"
    });
  }
};

// Get Top Sellers from MySQL ranked by sales, rating, listings
export const getTopSellers = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT u.id, u.name, u.profile_photo, u.is_verified, u.rating, un.name AS university_name,
       (SELECT COUNT(*) FROM listings l WHERE l.seller_id = u.id AND l.status != 'deleted') AS total_listings,
       (SELECT COUNT(*) FROM listings l WHERE l.seller_id = u.id AND l.status = 'sold') AS sales_count
       FROM users u
       LEFT JOIN universities un ON u.university_id = un.id
       WHERE u.id IN (SELECT DISTINCT seller_id FROM listings WHERE status != 'deleted') OR u.is_verified = TRUE
       ORDER BY sales_count DESC, u.rating DESC, total_listings DESC
       LIMIT 12`
    );

    res.status(200).json(rows);
  } catch (error) {
    console.error("Get top sellers error:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};

// Get Public Seller Profile (no sensitive data exposed)
export const getPublicSellerProfile = async (req, res) => {
  try {
    const { id } = req.params;

    const [users] = await pool.query(
      `SELECT u.id, u.name, u.profile_photo, u.role, u.is_verified, u.rating, u.created_at AS member_since,
              un.name AS university_name, u.department, u.semester
       FROM users u
       LEFT JOIN universities un ON u.university_id = un.id
       WHERE u.id = ?`,
      [id]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: "Seller not found." });
    }

    const seller = users[0];

    // Total listings
    const [[totalListingsRes]] = await pool.query(
      `SELECT COUNT(*) AS total FROM listings WHERE seller_id = ? AND status != 'deleted'`,
      [id]
    );

    // Completed sales
    const [[salesRes]] = await pool.query(
      `SELECT COUNT(*) AS total FROM listings WHERE seller_id = ? AND status = 'sold'`,
      [id]
    );

    // Active listings
    const [activeListings] = await pool.query(
      `SELECT l.*, c.name AS category_name, un.name AS university_name
       FROM listings l
       LEFT JOIN categories c ON l.category_id = c.id
       LEFT JOIN universities un ON l.university_id = un.id
       WHERE l.seller_id = ? AND l.status = 'available'
       ORDER BY l.created_at DESC`,
      [id]
    );

    // Reviews
    const [reviews] = await pool.query(
      `SELECT r.id, r.rating, r.review, r.created_at, u.name AS buyer_name, u.profile_photo AS buyer_photo
       FROM reviews r
       JOIN users u ON r.buyer_id = u.id
       WHERE r.seller_id = ?
       ORDER BY r.created_at DESC`,
      [id]
    );

    res.status(200).json({
      id: seller.id,
      name: seller.name,
      profile_photo: seller.profile_photo,
      university_name: seller.university_name,
      department: seller.department,
      semester: seller.semester,
      rating: seller.rating,
      is_verified: Boolean(seller.is_verified),
      role: seller.role,
      member_since: seller.member_since,
      totalListings: totalListingsRes.total || 0,
      completedSales: salesRes.total || 0,
      activeListings,
      reviews,
    });
  } catch (error) {
    console.error("Get public seller profile error:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};