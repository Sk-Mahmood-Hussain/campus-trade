import pool from "../config/db.js";
import { uploadToCloudinary } from "../middlewares/upload.js";

export const createChat = async (req, res) => {
  try {
    const { listing_id } = req.body;
    const buyerId = req.user.id;

    if (!listing_id) {
      return res.status(400).json({
        message: "Listing ID required",
      });
    }

    const [listingRows] = await pool.query(
      `
      SELECT l.*, u.id as seller_id
      FROM listings l
      JOIN users u ON l.seller_id = u.id
      WHERE l.id = ?
      `,
      [listing_id],
    );

    if (!listingRows.length) {
      return res.status(404).json({
        message: "Listing not found",
      });
    }

    const listing = listingRows[0];

    if (listing.seller_id === buyerId) {
      return res.status(400).json({
        message: "Cannot chat on your own listing",
      });
    }

    await pool.query(
      `
      INSERT INTO chats (listing_id, buyer_id, seller_id)
      VALUES (?, ?, ?)
      ON DUPLICATE KEY UPDATE id=id
      `,
      [listing_id, buyerId, listing.seller_id],
    );

    const [chatRows] = await pool.query(
      `
      SELECT * FROM chats
      WHERE listing_id=? AND buyer_id=? AND seller_id=?
      `,
      [listing_id, buyerId, listing.seller_id],
    );

    return res.status(200).json(chatRows[0]);
  } catch (error) {
    console.error("Create chat error:", error);
    res.status(500).json({
      message: "Internal server error",
    });
  }
};

export const getChats = async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await pool.query(
      `
      SELECT 
        c.id,
        c.listing_id,
        c.buyer_id,
        c.seller_id,
        c.created_at,

        l.title AS listing_title,
        l.price AS listing_price,
        l.images AS listing_images,

        CASE 
          WHEN c.buyer_id = ? THEN c.seller_id
          ELSE c.buyer_id
        END AS other_user_id,

        u.name AS other_user_name,
        u.profile_photo AS other_user_photo,

        (
          SELECT message
          FROM messages
          WHERE chat_id = c.id
          ORDER BY created_at DESC
          LIMIT 1
        ) AS last_message,

        (
          SELECT created_at
          FROM messages
          WHERE chat_id = c.id
          ORDER BY created_at DESC
          LIMIT 1
        ) AS last_message_time,

        (
          SELECT COUNT(*)
          FROM messages
          WHERE chat_id = c.id
          AND sender_id != ?
          AND seen = FALSE
        ) AS unread_count

      FROM chats c

      JOIN listings l ON l.id = c.listing_id

      JOIN users u ON u.id =
      CASE
        WHEN c.buyer_id = ? THEN c.seller_id
        ELSE c.buyer_id
      END

      WHERE c.buyer_id = ? OR c.seller_id = ?

      ORDER BY last_message_time DESC, c.created_at DESC
      `,
      [userId, userId, userId, userId, userId],
    );

    res.status(200).json(rows);
  } catch (error) {
    console.error("Get chats error:", error);
    res.status(500).json({
      message: "Internal server error",
    });
  }
};

export const getChatContact = async (req, res) => {
  try {
    const { chatId } = req.params;
    const userId = req.user.id;

    const [chatRows] = await pool.query(
      `
      SELECT *
      FROM chats
      WHERE id = ?
      `,
      [chatId],
    );

    if (!chatRows.length) {
      return res.status(404).json({
        message: "Chat not found",
      });
    }

    const chat = chatRows[0];

    // Only buyer/seller/admin can access
    if (
      chat.buyer_id !== userId &&
      chat.seller_id !== userId &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        message: "Unauthorized",
      });
    }

    const targetUserId =
      chat.buyer_id === userId ? chat.seller_id : chat.buyer_id;

    const [userRows] = await pool.query(
      `
      SELECT id, name, phone
      FROM users
      WHERE id = ?
      `,
      [targetUserId],
    );

    if (!userRows.length) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    res.status(200).json(userRows[0]);
  } catch (error) {
    console.error("Get chat contact error:", error);

    res.status(500).json({
      message: "Internal server error",
    });
  }
};

export const getMessages = async (req, res) => {
  try {
    const { chatId } = req.params;
    const userId = req.user.id;

    const [chatRows] = await pool.query(`SELECT * FROM chats WHERE id=?`, [
      chatId,
    ]);

    if (!chatRows.length) {
      return res.status(404).json({
        message: "Chat not found",
      });
    }

    const chat = chatRows[0];

    if (
      chat.buyer_id !== userId &&
      chat.seller_id !== userId &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        message: "Unauthorized",
      });
    }

    await pool.query(
      `
      UPDATE messages
      SET seen = TRUE
      WHERE chat_id = ?
      AND sender_id != ?
      `,
      [chatId, userId],
    );

    const [messages] = await pool.query(
      `
      SELECT 
        m.*,
        u.name AS sender_name,
        u.profile_photo AS sender_photo
      FROM messages m
      JOIN users u ON u.id = m.sender_id
      WHERE m.chat_id = ?
      ORDER BY m.created_at ASC
      `,
      [chatId],
    );

    res.status(200).json(messages);
  } catch (error) {
    console.error("Get messages error:", error);
    res.status(500).json({
      message: "Internal server error",
    });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { chatId } = req.params;
    const { message } = req.body;
    const senderId = req.user.id;

    const [chatRows] = await pool.query(
      `
      SELECT * FROM chats WHERE id=?
      `,
      [chatId],
    );

    if (!chatRows.length) {
      return res.status(404).json({
        message: "Chat not found",
      });
    }

    const chat = chatRows[0];

    if (chat.buyer_id !== senderId && chat.seller_id !== senderId) {
      return res.status(403).json({
        message: "Unauthorized",
      });
    }

    let attachmentUrl = null;

    if (req.file) {
      attachmentUrl = await uploadToCloudinary(
        req.file.buffer,
        "campustrade/chat",
      );
    }

    if (!message && !attachmentUrl) {
      return res.status(400).json({
        message: "Empty message not allowed",
      });
    }

    const [result] = await pool.query(
      `
      INSERT INTO messages (
        chat_id,
        sender_id,
        message,
        attachment,
        seen
      )
      VALUES (?, ?, ?, ?, FALSE)
      `,
      [chatId, senderId, message || null, attachmentUrl],
    );

    const [messageRows] = await pool.query(
      `
      SELECT 
        m.*,
        u.name AS sender_name,
        u.profile_photo AS sender_photo
      FROM messages m
      JOIN users u ON u.id = m.sender_id
      WHERE m.id = ?
      `,
      [result.insertId],
    );

    res.status(201).json(messageRows[0]);
  } catch (error) {
    console.error("Send message error:", error);
    res.status(500).json({
      message: "Internal server error",
    });
  }
};
