import pool from '../config/db.js';

// Get all users pending verification
export const getPendingVerifications = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT u.*, uni.name AS university_name 
       FROM users u
       LEFT JOIN universities uni ON u.university_id = uni.id
       WHERE u.is_verified = FALSE AND u.student_id_card IS NOT NULL AND u.is_banned = FALSE`
    );
    res.status(200).json(rows);
  } catch (error) {
    console.error('Get pending verifications error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Verify student
export const verifyStudent = async (req, res) => {
  try {
    const { userId } = req.params;

    // Update database
    await pool.query(
      "UPDATE users SET is_verified = TRUE, role = 'verified_student' WHERE id = ?",
      [userId]
    );

    // Create verification notification
    await pool.query(
      "INSERT INTO notifications (user_id, type, message) VALUES (?, 'account_verified', 'Congratulations! Your student ID has been verified by the admin. The marketplace is now fully unlocked.')",
      [userId]
    );

    res.status(200).json({ message: 'Student successfully verified and marketplace unlocked.' });
  } catch (error) {
    console.error('Verify student error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Reject verification
export const rejectVerification = async (req, res) => {
  try {
    const { userId } = req.params;

    // Reset student ID upload so they can re-upload
    await pool.query(
      "UPDATE users SET student_id_card = NULL, roll_number = NULL, is_verified = FALSE, role = 'student' WHERE id = ?",
      [userId]
    );

    // Create rejection notification
    await pool.query(
      "INSERT INTO notifications (user_id, type, message) VALUES (?, 'account_rejected', 'Your student verification was rejected. Please re-upload a clear copy of your Student ID card.')",
      [userId]
    );

    res.status(200).json({ message: 'Verification rejected. Notification sent to student.' });
  } catch (error) {
    console.error('Reject verification error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Ban / Unban User
export const toggleBanUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { ban } = req.body; // boolean

    await pool.query('UPDATE users SET is_banned = ? WHERE id = ?', [ban ? 1 : 0, userId]);

    res.status(200).json({ message: `User status updated. Banned: ${ban}` });
  } catch (error) {
    console.error('Toggle ban user error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Get listings reports
export const getListingReports = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT r.*, reporter.name AS reporter_name, l.title AS listing_title, l.status AS listing_status, seller.name AS seller_name
       FROM reports r
       JOIN users reporter ON r.reporter_id = reporter.id
       JOIN listings l ON r.listing_id = l.id
       JOIN users seller ON l.seller_id = seller.id
       ORDER BY r.created_at DESC`
    );
    res.status(200).json(rows);
  } catch (error) {
    console.error('Get listing reports error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Resolve listing report
export const resolveListingReport = async (req, res) => {
  try {
    const { reportId } = req.params;
    const { action } = req.body; // 'delete_listing' or 'dismiss'

    const [reports] = await pool.query('SELECT * FROM reports WHERE id = ?', [reportId]);
    if (reports.length === 0) {
      return res.status(404).json({ message: 'Report not found.' });
    }
    const report = reports[0];

    if (action === 'delete_listing') {
      await pool.query("UPDATE listings SET status = 'deleted' WHERE id = ?", [report.listing_id]);
    }

    await pool.query("UPDATE reports SET status = 'resolved' WHERE id = ?", [reportId]);

    res.status(200).json({ message: 'Report resolved successfully.' });
  } catch (error) {
    console.error('Resolve report error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Create featured request (Seller side)
export const requestFeatured = async (req, res) => {
  try {
    const { listing_id, message } = req.body;

    if (!listing_id) {
      return res.status(400).json({ message: 'Listing ID is required.' });
    }

    // Check ownership of listing
    const [listing] = await pool.query('SELECT * FROM listings WHERE id = ?', [listing_id]);
    if (listing.length === 0) {
      return res.status(404).json({ message: 'Listing not found.' });
    }
    if (listing[0].seller_id !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden. You do not own this listing.' });
    }

    await pool.query(
      `INSERT INTO featured_requests (seller_id, listing_id, message, status) 
       VALUES (?, ?, ?, 'pending')`,
      [req.user.id, listing_id, message || '']
    );

    res.status(201).json({ message: 'Featured listing request submitted successfully.' });
  } catch (error) {
    console.error('Request featured error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Get all featured requests (Admin side)
export const getFeaturedRequests = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT fr.*, s.name AS seller_name, l.title AS listing_title, l.price AS listing_price, l.images AS listing_images
       FROM featured_requests fr
       JOIN users s ON fr.seller_id = s.id
       JOIN listings l ON fr.listing_id = l.id
       ORDER BY fr.created_at DESC`
    );
    res.status(200).json(rows);
  } catch (error) {
    console.error('Get featured requests error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Approve/Reject featured request (Admin side)
export const handleFeaturedRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { status } = req.body; // 'approved' or 'rejected'

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: "Invalid status. Must be 'approved' or 'rejected'." });
    }

    // Update request status
    await pool.query('UPDATE featured_requests SET status = ? WHERE id = ?', [status, requestId]);

    // Send notification
    const [request] = await pool.query('SELECT * FROM featured_requests WHERE id = ?', [requestId]);
    if (request.length > 0) {
      const { seller_id, listing_id } = request[0];
      const msg = status === 'approved' 
        ? 'Your listing has been approved as a Featured Listing! It will now appear on the home page.' 
        : 'Your request to feature your listing was rejected by the admin.';
      
      await pool.query(
        "INSERT INTO notifications (user_id, type, message) VALUES (?, 'featured_update', ?)",
        [seller_id, msg]
      );
    }

    res.status(200).json({ message: `Featured request successfully ${status}.` });
  } catch (error) {
    console.error('Handle featured request error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Get platform analytics (Admin dashboard stats)
export const getAnalytics = async (req, res) => {
  try {
    const [userCount] = await pool.query('SELECT COUNT(*) AS count FROM users');
    const [verifiedCount] = await pool.query('SELECT COUNT(*) AS count FROM users WHERE is_verified = TRUE');
    const [pendingVerifCount] = await pool.query('SELECT COUNT(*) AS count FROM users WHERE is_verified = FALSE AND student_id_card IS NOT NULL');
    const [listingCount] = await pool.query("SELECT COUNT(*) AS count FROM listings WHERE status = 'available'");
    const [soldCount] = await pool.query("SELECT COUNT(*) AS count FROM listings WHERE status = 'sold'");
    const [rentedCount] = await pool.query("SELECT COUNT(*) AS count FROM listings WHERE status = 'rented'");
    const [reportCount] = await pool.query("SELECT COUNT(*) AS count FROM reports WHERE status = 'pending'");
    const [ticketCount] = await pool.query("SELECT COUNT(*) AS count FROM support_tickets WHERE status IN ('open', 'in_progress')");
    const [featuredReqCount] = await pool.query("SELECT COUNT(*) AS count FROM featured_requests WHERE status = 'pending'");
    const [revenueSum] = await pool.query("SELECT COALESCE(SUM(price), 0) AS total FROM listings WHERE status = 'sold'");

    // Top categories
    const [topCategories] = await pool.query(
      `SELECT c.name, COUNT(l.id) AS listing_count 
       FROM listings l
       JOIN categories c ON l.category_id = c.id
       GROUP BY c.name 
       ORDER BY listing_count DESC LIMIT 5`
    );

    // Top universities
    const [topUniversities] = await pool.query(
      `SELECT u.name, COUNT(l.id) AS listing_count 
       FROM listings l
       JOIN universities u ON l.university_id = u.id
       GROUP BY u.name 
       ORDER BY listing_count DESC LIMIT 5`
    );

    res.status(200).json({
      totalUsers: userCount[0].count,
      verifiedUsers: verifiedCount[0].count,
      pendingVerifications: pendingVerifCount[0].count,
      activeListings: listingCount[0].count,
      soldItems: soldCount[0].count,
      rentedItems: rentedCount[0].count,
      pendingReports: reportCount[0].count,
      openTickets: ticketCount[0].count,
      pendingFeatured: featuredReqCount[0].count,
      totalRevenue: Number(revenueSum[0].total || 0),
      topCategories,
      topUniversities
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// File report (Student side)
export const fileReport = async (req, res) => {
  try {
    const { listing_id, reason, comment } = req.body;

    if (!listing_id || !reason) {
      return res.status(400).json({ message: 'Listing ID and reason are required.' });
    }

    await pool.query(
      `INSERT INTO reports (reporter_id, listing_id, reason, comment, status) 
       VALUES (?, ?, ?, ?, 'pending')`,
      [req.user.id, listing_id, reason, comment || null]
    );

    res.status(201).json({ message: 'Report submitted successfully. Admin will review shortly.' });
  } catch (error) {
    console.error('File report error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Check if listing is already reported by current user
export const checkListingReportStatus = async (req, res) => {
  try {
    const { listingId } = req.params;
    const userId = req.user.id;

    const [rows] = await pool.query(
      "SELECT id FROM reports WHERE reporter_id = ? AND listing_id = ?",
      [userId, listingId]
    );

    res.status(200).json({ reported: rows.length > 0, already_reported: rows.length > 0 });
  } catch (error) {
    console.error('Check report status error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

