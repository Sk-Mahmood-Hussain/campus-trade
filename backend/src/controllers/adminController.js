import pool from '../config/db.js';
import validateText from '../utils/validateText.js';
import logEvent from '../utils/logger.js';

// Helper to log moderation actions cleanly with log integrity checks
export const logModerationAction = async (dbClient, adminIdInput, action, targetType, targetId, reason = null) => {
  const adminId = Number(adminIdInput);
  if (!adminId || !Number.isInteger(adminId) || adminId <= 0) {
    logEvent('warn', 'Skipping moderation log due to invalid admin ID', { adminIdInput, action, targetType, targetId });
    return;
  }

  let sanitizedReason = null;
  if (reason) {
    try {
      sanitizedReason = validateText(reason, 500, "Reason");
    } catch {
      sanitizedReason = String(reason).substring(0, 500);
    }
  }

  try {
    const query = `INSERT INTO moderation_logs (admin_id, action, target_type, target_id, reason) VALUES (?, ?, ?, ?, ?)`;
    const params = [adminId, action, targetType, targetId || null, sanitizedReason];
    
    if (dbClient && typeof dbClient.query === 'function') {
      await dbClient.query(query, params);
    } else {
      await pool.query(query, params);
    }
    
    logEvent('info', `Moderation action logged: ${action}`, { adminId, targetType, targetId });
  } catch (err) {
    logEvent('error', 'Failed to insert moderation log', { adminId, action, details: err.message });
  }
};

// Get all users pending verification
export const getPendingVerifications = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT u.*, uni.name AS university_name 
       FROM users u
       LEFT JOIN universities uni ON u.university_id = uni.id
       WHERE u.is_verified = FALSE AND u.student_id_card IS NOT NULL AND u.is_banned = FALSE
       ORDER BY u.created_at DESC`
    );
    res.status(200).json(rows);
  } catch (error) {
    logEvent('error', 'Get pending verifications error', { details: error.message });
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Verify student (SQL Transaction)
export const verifyStudent = async (req, res) => {
  const adminId = Number(req.user?.id);
  if (!adminId || !Number.isInteger(adminId) || adminId <= 0) {
    return res.status(401).json({ message: 'Unauthorized. Invalid admin session.' });
  }

  const { userId } = req.params;
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    await connection.query(
      "UPDATE users SET is_verified = TRUE, role = 'verified_student' WHERE id = ?",
      [userId]
    );

    await connection.query(
      "INSERT INTO notifications (user_id, type, message) VALUES (?, 'account_verified', 'Congratulations! Your student ID has been verified by the admin. The marketplace is now fully unlocked.')",
      [userId]
    );

    await logModerationAction(connection, adminId, 'APPROVE_VERIFICATION', 'USER', userId, 'Student ID document verified');

    await connection.commit();
    res.status(200).json({ message: 'Student successfully verified and marketplace unlocked.' });
  } catch (error) {
    await connection.rollback();
    logEvent('error', 'Verify student error', { adminId, userId, details: error.message });
    res.status(500).json({ message: 'Internal server error.' });
  } finally {
    connection.release();
  }
};

// Reject verification (SQL Transaction + Text Validation)
export const rejectVerification = async (req, res) => {
  const adminId = Number(req.user?.id);
  if (!adminId || !Number.isInteger(adminId) || adminId <= 0) {
    return res.status(401).json({ message: 'Unauthorized. Invalid admin session.' });
  }

  const { userId } = req.params;
  let reasonText = null;
  try {
    reasonText = validateText(req.body.reason, 500, "Rejection Reason", false);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    await connection.query(
      "UPDATE users SET student_id_card = NULL, roll_number = NULL, is_verified = FALSE, role = 'student' WHERE id = ?",
      [userId]
    );

    await connection.query(
      "INSERT INTO notifications (user_id, type, message) VALUES (?, 'account_rejected', ?)",
      [userId, reasonText ? `Verification rejected: ${reasonText}` : 'Your student verification was rejected. Please re-upload a clear copy of your Student ID card.']
    );

    await logModerationAction(connection, adminId, 'REJECT_VERIFICATION', 'USER', userId, reasonText || 'Document unreadable or invalid');

    await connection.commit();
    res.status(200).json({ message: 'Verification rejected. Notification sent to student.' });
  } catch (error) {
    await connection.rollback();
    logEvent('error', 'Reject verification error', { adminId, userId, details: error.message });
    res.status(500).json({ message: 'Internal server error.' });
  } finally {
    connection.release();
  }
};

// Request Document Re-upload (SQL Transaction + Text Validation)
export const requestReupload = async (req, res) => {
  const adminId = Number(req.user?.id);
  if (!adminId || !Number.isInteger(adminId) || adminId <= 0) {
    return res.status(401).json({ message: 'Unauthorized. Invalid admin session.' });
  }

  const { userId } = req.params;
  let noteText = null;
  try {
    noteText = validateText(req.body.note, 500, "Re-upload Note", false);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    await connection.query(
      "UPDATE users SET student_id_card = NULL WHERE id = ?",
      [userId]
    );

    await connection.query(
      "INSERT INTO notifications (user_id, type, message) VALUES (?, 'reupload_requested', ?)",
      [userId, noteText ? `Re-upload requested: ${noteText}` : 'Please re-upload a higher resolution photo of your student ID card.']
    );

    await logModerationAction(connection, adminId, 'REQUEST_REUPLOAD', 'USER', userId, noteText || 'Requested higher quality ID photo');

    await connection.commit();
    res.status(200).json({ message: 'Re-upload request sent to student.' });
  } catch (error) {
    await connection.rollback();
    logEvent('error', 'Request re-upload error', { adminId, userId, details: error.message });
    res.status(500).json({ message: 'Internal server error.' });
  } finally {
    connection.release();
  }
};

// Ban / Unban / Suspend User (SQL Transaction)
export const toggleBanUser = async (req, res) => {
  const adminId = Number(req.user?.id);
  if (!adminId || !Number.isInteger(adminId) || adminId <= 0) {
    return res.status(401).json({ message: 'Unauthorized. Invalid admin session.' });
  }

  const { userId } = req.params;
  const { ban } = req.body;
  let reasonText = null;
  try {
    reasonText = validateText(req.body.reason, 500, "Ban Reason", false);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    await connection.query('UPDATE users SET is_banned = ? WHERE id = ?', [ban ? 1 : 0, userId]);

    if (ban) {
      await connection.query(
        "UPDATE listings SET status = 'hidden' WHERE seller_id = ?",
        [userId]
      );
    }

    await logModerationAction(
      connection,
      adminId,
      ban ? 'BAN_USER' : 'UNBAN_USER',
      'USER',
      userId,
      reasonText || (ban ? 'User suspended due to policy violation' : 'User unbanned')
    );

    await connection.commit();
    res.status(200).json({ message: `User status updated. Banned: ${ban}` });
  } catch (error) {
    await connection.rollback();
    logEvent('error', 'Toggle ban user error', { adminId, userId, details: error.message });
    res.status(500).json({ message: 'Internal server error.' });
  } finally {
    connection.release();
  }
};

// Get listings reports
export const getListingReports = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT r.*, reporter.name AS reporter_name, l.title AS listing_title, l.status AS listing_status, seller.id AS seller_id, seller.name AS seller_name
       FROM reports r
       JOIN users reporter ON r.reporter_id = reporter.id
       JOIN listings l ON r.listing_id = l.id
       JOIN users seller ON l.seller_id = seller.id
       ORDER BY r.created_at DESC`
    );
    res.status(200).json(rows);
  } catch (error) {
    logEvent('error', 'Get listing reports error', { details: error.message });
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Resolve listing report (SQL Transaction + Text Validation + Distinct Statuses)
export const resolveListingReport = async (req, res) => {
  const adminId = Number(req.user?.id);
  if (!adminId || !Number.isInteger(adminId) || adminId <= 0) {
    return res.status(401).json({ message: 'Unauthorized. Invalid admin session.' });
  }

  const { reportId } = req.params;
  const { action } = req.body; // 'delete_listing', 'dismiss', 'warn_seller', 'suspend_seller'
  
  let noteText = null;
  try {
    noteText = validateText(req.body.note, 500, "Action Note", false);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [reports] = await connection.query('SELECT * FROM reports WHERE id = ? FOR UPDATE', [reportId]);
    if (reports.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Report not found.' });
    }
    const report = reports[0];

    const [listings] = await connection.query('SELECT seller_id, title FROM listings WHERE id = ?', [report.listing_id]);
    const sellerId = listings.length > 0 ? listings[0].seller_id : null;

    if (action === 'delete_listing') {
      await connection.query("UPDATE listings SET status = 'deleted' WHERE id = ?", [report.listing_id]);
      if (sellerId) {
        await connection.query(
          "INSERT INTO notifications (user_id, type, message) VALUES (?, 'report_action', ?)",
          [sellerId, `Your listing "${listings[0].title}" was removed by admin for violating community standards.`]
        );
      }
    } else if (action === 'warn_seller' && sellerId) {
      await connection.query(
        "INSERT INTO notifications (user_id, type, message) VALUES (?, 'warning', ?)",
        [sellerId, noteText || `Warning: Your listing "${listings[0].title}" received reports. Please review campus policies.`]
      );
    } else if (action === 'suspend_seller' && sellerId) {
      await connection.query("UPDATE users SET is_banned = TRUE WHERE id = ?", [sellerId]);
      await connection.query("UPDATE listings SET status = 'hidden' WHERE seller_id = ?", [sellerId]);
    }

    // Meaningful distinct report statuses: 'dismissed', 'actioned', or 'resolved'
    const newStatus = action === 'dismiss' ? 'dismissed' : (action === 'delete_listing' || action === 'suspend_seller' ? 'actioned' : 'resolved');
    
    await connection.query(
      "UPDATE reports SET status = ?, action_taken = ? WHERE id = ?",
      [newStatus, action || 'processed', reportId]
    );

    await logModerationAction(connection, adminId, `REPORT_ACTION_${(action || 'RESOLVE').toUpperCase()}`, 'REPORT', reportId, noteText || `Action: ${action}`);

    await connection.commit();
    res.status(200).json({ message: `Report processed successfully (${action}).`, status: newStatus });
  } catch (error) {
    await connection.rollback();
    logEvent('error', 'Resolve report error', { adminId, reportId, details: error.message });
    res.status(500).json({ message: 'Internal server error.' });
  } finally {
    connection.release();
  }
};

// Create featured boost request (SQL Transaction + Text Validation + Canonical Chat IDs)
export const requestFeatured = async (req, res) => {
  const userId = Number(req.user?.id);
  if (!userId || !Number.isInteger(userId) || userId <= 0) {
    return res.status(401).json({ message: 'Unauthorized session.' });
  }

  const { listing_id, duration = 7, amount = 50 } = req.body;
  let noteText = null;
  try {
    noteText = validateText(req.body.note || req.body.message, 1000, "Boost Note", false);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }

  const boostMessage = noteText || `Billboard Boost Request for ${duration} days (₹${amount}).`;

  if (!listing_id) {
    return res.status(400).json({ message: 'Listing ID is required.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [listing] = await connection.query('SELECT * FROM listings WHERE id = ?', [listing_id]);
    if (listing.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Listing not found.' });
    }

    const listingItem = listing[0];
    if (listingItem.seller_id !== userId && req.user.role !== 'admin') {
      await connection.rollback();
      return res.status(403).json({ message: 'Forbidden. You do not own this listing.' });
    }

    // Store boost request in MySQL with seller_id preserved as listing.seller_id
    const [insertResult] = await connection.query(
      `INSERT INTO featured_requests (seller_id, listing_id, message, duration, amount, note, payment_status, requested_by, status) 
       VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, 'pending')`,
      [
        listingItem.seller_id,
        listing_id,
        boostMessage,
        parseInt(duration) || 7,
        parseFloat(amount) || 50.00,
        boostMessage,
        userId
      ]
    );

    // CANONICAL PARTICIPANT CHAT CREATION:
    // buyer_id = student (targetSellerId), seller_id = admin (primaryAdminId)
    const [admins] = await connection.query("SELECT id FROM users WHERE role = 'admin'");
    if (admins.length > 0) {
      const primaryAdminId = admins[0].id;
      const studentId = listingItem.seller_id;

      // Canonical lookup & insert using standard buyer_id=studentId, seller_id=primaryAdminId
      const [existingChat] = await connection.query(
        `SELECT id FROM chats 
         WHERE listing_id = ? 
           AND ((buyer_id = ? AND seller_id = ?) OR (buyer_id = ? AND seller_id = ?))`,
        [listing_id, studentId, primaryAdminId, primaryAdminId, studentId]
      );

      let chatId = null;
      if (existingChat.length > 0) {
        chatId = existingChat[0].id;
      } else {
        const [newChat] = await connection.query(
          "INSERT INTO chats (buyer_id, seller_id, listing_id) VALUES (?, ?, ?)",
          [studentId, primaryAdminId, listing_id]
        );
        chatId = newChat.insertId;
      }

      await connection.query(
        "INSERT INTO messages (chat_id, sender_id, message) VALUES (?, ?, ?)",
        [
          chatId,
          userId,
          `📌 [BILLBOARD BOOST REQUEST] Item: "${listingItem.title}" (#${listing_id}). Duration: ${duration} Days (₹${amount}). Note: ${boostMessage}`
        ]
      );
    } else {
      logEvent('warn', 'No admin accounts found during boost request creation. Stored safely in DB queue.', { listing_id });
    }

    await connection.commit();
    res.status(201).json({
      message: 'Featured boost request submitted to Admin. Please await admin review & payment verification.',
      requestId: insertResult.insertId,
    });
  } catch (error) {
    await connection.rollback();
    logEvent('error', 'Request featured error', { userId, listing_id, details: error.message });
    res.status(500).json({ message: 'Internal server error.' });
  } finally {
    connection.release();
  }
};

// Get all featured requests (Admin side)
export const getFeaturedRequests = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT fr.*, s.name AS seller_name, s.profile_photo AS seller_photo, uni.name AS seller_university,
              l.title AS listing_title, l.price AS listing_price, l.images AS listing_images, l.type AS listing_type
       FROM featured_requests fr
       JOIN users s ON fr.seller_id = s.id
       LEFT JOIN universities uni ON s.university_id = uni.id
       JOIN listings l ON fr.listing_id = l.id
       ORDER BY fr.created_at DESC`
    );
    res.status(200).json(rows);
  } catch (error) {
    logEvent('error', 'Get featured requests error', { details: error.message });
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Approve / Reject / Manage featured boost request (SQL Transaction + Lifecycle Sync)
export const handleFeaturedRequest = async (req, res) => {
  const adminId = Number(req.user?.id);
  if (!adminId || !Number.isInteger(adminId) || adminId <= 0) {
    return res.status(401).json({ message: 'Unauthorized. Invalid admin session.' });
  }

  const { requestId } = req.params;
  const { status, action, daysToAdd = 7 } = req.body; 
  // targetStatus options: 'approved', 'rejected', 'verify_payment', 'remove_boost', 'extend', 'expire'
  const targetStatus = action || status;

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [request] = await connection.query('SELECT * FROM featured_requests WHERE id = ? FOR UPDATE', [requestId]);
    if (request.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Featured boost request not found.' });
    }

    const boostReq = request[0];
    const { seller_id, listing_id, duration = 7 } = boostReq;

    if (targetStatus === 'approved') {
      // DYNAMIC BOOST EXPIRATION CALCULATED IN MYSQL
      await connection.query(
        "UPDATE listings SET is_featured = TRUE, boost_end_date = DATE_ADD(NOW(), INTERVAL ? DAY) WHERE id = ?",
        [parseInt(duration) || 7, listing_id]
      );

      await connection.query(
        "UPDATE featured_requests SET status = 'approved', payment_status = 'verified', boost_start_date = NOW(), boost_end_date = DATE_ADD(NOW(), INTERVAL ? DAY) WHERE id = ?",
        [parseInt(duration) || 7, requestId]
      );

      await connection.query(
        "INSERT INTO notifications (user_id, type, message) VALUES (?, 'featured_update', ?)",
        [
          seller_id,
          `🎉 Great news! Your boost request (${duration} Days) has been APPROVED by the Admin! Your item is now featured live on the Campus Billboard.`
        ]
      );

      await logModerationAction(connection, adminId, 'APPROVE_BOOST', 'LISTING', listing_id, `Approved boost for ${duration} days`);

    } else if (targetStatus === 'rejected') {
      await connection.query(
        "UPDATE listings SET is_featured = FALSE WHERE id = ?",
        [listing_id]
      );

      await connection.query(
        "UPDATE featured_requests SET status = 'rejected', payment_status = 'rejected' WHERE id = ?",
        [requestId]
      );

      await connection.query(
        "INSERT INTO notifications (user_id, type, message) VALUES (?, 'featured_update', ?)",
        [
          seller_id,
          'Your boost request for billboard feature was reviewed and rejected by the admin.'
        ]
      );

      await logModerationAction(connection, adminId, 'REJECT_BOOST', 'LISTING', listing_id, 'Rejected boost request');

    } else if (targetStatus === 'verify_payment') {
      await connection.query(
        "UPDATE featured_requests SET payment_status = 'verified' WHERE id = ?",
        [requestId]
      );

      await logModerationAction(connection, adminId, 'VERIFY_PAYMENT', 'BOOST_REQUEST', requestId, 'Payment verified manually by admin');

    } else if (targetStatus === 'remove_boost') {
      await connection.query(
        "UPDATE listings SET is_featured = FALSE, boost_end_date = NOW() WHERE id = ?",
        [listing_id]
      );

      await connection.query(
        "UPDATE featured_requests SET status = 'removed', boost_end_date = NOW() WHERE id = ?",
        [requestId]
      );

      await logModerationAction(connection, adminId, 'REMOVE_BOOST', 'LISTING', listing_id, 'Boost manually removed by admin');

    } else if (targetStatus === 'expire') {
      await connection.query(
        "UPDATE listings SET is_featured = FALSE, boost_end_date = NOW() WHERE id = ?",
        [listing_id]
      );

      await connection.query(
        "UPDATE featured_requests SET status = 'expired', boost_end_date = NOW() WHERE id = ?",
        [requestId]
      );

      await logModerationAction(connection, adminId, 'EXPIRE_BOOST', 'LISTING', listing_id, 'Boost expired immediately by admin');

    } else if (targetStatus === 'extend') {
      await connection.query(
        "UPDATE listings SET is_featured = TRUE, boost_end_date = DATE_ADD(COALESCE(boost_end_date, NOW()), INTERVAL ? DAY) WHERE id = ?",
        [parseInt(daysToAdd) || 7, listing_id]
      );

      await connection.query(
        "UPDATE featured_requests SET status = 'extended', boost_end_date = DATE_ADD(COALESCE(boost_end_date, NOW()), INTERVAL ? DAY) WHERE id = ?",
        [parseInt(daysToAdd) || 7, requestId]
      );

      await logModerationAction(connection, adminId, 'EXTEND_BOOST', 'LISTING', listing_id, `Extended boost by ${daysToAdd} days`);
    } else {
      await connection.rollback();
      return res.status(400).json({ message: 'Invalid boost action.' });
    }

    await connection.commit();
    res.status(200).json({ message: `Featured boost request successfully updated (${targetStatus}).` });
  } catch (error) {
    await connection.rollback();
    logEvent('error', 'Handle featured request error', { adminId, requestId, details: error.message });
    res.status(500).json({ message: 'Internal server error.' });
  } finally {
    connection.release();
  }
};

// Get moderation logs (Admin side - PII SAFE: EXCLUDES admin_email)
export const getModerationLogs = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT ml.id, ml.action, ml.target_type, ml.target_id, ml.reason, ml.created_at, u.name AS admin_name
       FROM moderation_logs ml
       JOIN users u ON ml.admin_id = u.id
       ORDER BY ml.created_at DESC LIMIT 50`
    );
    res.status(200).json(rows);
  } catch (error) {
    logEvent('error', 'Get moderation logs error', { details: error.message });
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
    const [activeBoostCount] = await pool.query("SELECT COUNT(*) AS count FROM listings WHERE is_featured = TRUE AND boost_end_date > NOW()");
    const [revenueSum] = await pool.query("SELECT COALESCE(SUM(price), 0) AS total FROM listings WHERE status = 'sold'");

    const [topCategories] = await pool.query(
      `SELECT c.name, COUNT(l.id) AS listing_count 
       FROM listings l
       JOIN categories c ON l.category_id = c.id
       GROUP BY c.name 
       ORDER BY listing_count DESC LIMIT 5`
    );

    const [topUniversities] = await pool.query(
      `SELECT u.name, COUNT(l.id) AS listing_count 
       FROM listings l
       JOIN universities u ON l.university_id = u.id
       GROUP BY u.name 
       ORDER BY listing_count DESC LIMIT 5`
    );

    const [recentLogs] = await pool.query(
      `SELECT ml.id, ml.action, ml.target_type, ml.target_id, ml.reason, ml.created_at, u.name AS admin_name 
       FROM moderation_logs ml
       JOIN users u ON ml.admin_id = u.id
       ORDER BY ml.created_at DESC LIMIT 5`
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
      activeBoosts: activeBoostCount[0].count,
      totalRevenue: Number(revenueSum[0].total || 0),
      topCategories,
      topUniversities,
      recentLogs
    });
  } catch (error) {
    logEvent('error', 'Get analytics error', { details: error.message });
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// File report (Student side + Text Validation)
export const fileReport = async (req, res) => {
  const userId = Number(req.user?.id);
  if (!userId || !Number.isInteger(userId) || userId <= 0) {
    return res.status(401).json({ message: 'Unauthorized session.' });
  }

  const { listing_id } = req.body;
  let reasonText = null;
  let commentText = null;

  try {
    reasonText = validateText(req.body.reason, 255, "Report Reason", true);
    commentText = validateText(req.body.comment, 1000, "Report Comment", false);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }

  if (!listing_id) {
    return res.status(400).json({ message: 'Listing ID is required.' });
  }

  try {
    await pool.query(
      `INSERT INTO reports (reporter_id, listing_id, reason, comment, status) 
       VALUES (?, ?, ?, ?, 'pending')`,
      [userId, listing_id, reasonText, commentText || null]
    );

    res.status(201).json({ message: 'Report submitted successfully. Admin will review shortly.' });
  } catch (error) {
    logEvent('error', 'File report error', { userId, listing_id, details: error.message });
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
    logEvent('error', 'Check report status error', { details: error.message });
    res.status(500).json({ message: 'Internal server error.' });
  }
};
