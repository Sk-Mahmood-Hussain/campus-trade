import pool from "../config/db.js";
import { uploadToCloudinary } from "../middlewares/upload.js";
import { GoogleGenerativeAI } from "@google/generative-ai";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { parseBoolean } from "../utils/parseBoolean.js";

dotenv.config();

// Create listing
export const createListing = async (req, res) => {
  try {
    const {
      title,
      description,
      category_id,
      type,
      condition_status,
      price,
      original_price,
      hourly_rate,
      daily_rate,
      weekly_rate,
      security_deposit,
      pickup_address,
      campus_pickup,
      local_delivery,
    } = req.body;

    if (!title || !description || !category_id || !type) {
      return res.status(400).json({
        message: "Required fields missing.",
      });
    }

    let imageUrls = [];

    if (req.files?.length > 0) {
      for (const file of req.files) {
        const url = await uploadToCloudinary(
          file.buffer,
          "campustrade/listings"
        );
        imageUrls.push(url);
      }
    }

    const isCampusPickup = parseBoolean(campus_pickup, false) ? 1 : 0;
    const isLocalDelivery = parseBoolean(local_delivery, false) ? 1 : 0;

    // Price handling: Never convert missing price into 0. Keep NULL if missing or not sell.
    let parsedPrice = null;
    if (type === "sell" && price !== undefined && price !== "" && price !== null) {
      parsedPrice = parseFloat(price);
    } else if (price !== undefined && price !== "" && price !== null) {
      parsedPrice = parseFloat(price);
    }

    const [result] = await pool.query(
      `
      INSERT INTO listings (
        seller_id,
        title,
        description,
        category_id,
        type,
        condition_status,
        price,
        original_price,
        hourly_rate,
        daily_rate,
        weekly_rate,
        security_deposit,
        pickup_address,
        campus_pickup,
        local_delivery,
        university_id,
        images
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        req.user.id,
        title,
        description,
        category_id,
        type,
        condition_status || "good",
        parsedPrice,
        original_price ? parseFloat(original_price) : null,
        hourly_rate ? parseFloat(hourly_rate) : null,
        daily_rate ? parseFloat(daily_rate) : null,
        weekly_rate ? parseFloat(weekly_rate) : null,
        security_deposit ? parseFloat(security_deposit) : null,
        pickup_address || null,
        isCampusPickup,
        isLocalDelivery,
        req.user.university_id,
        JSON.stringify(imageUrls),
      ]
    );

    res.status(201).json({
      message: "Listing created successfully.",
      listingId: result.insertId,
    });
  } catch (error) {
    console.error("Create listing error:", error);
    res.status(500).json({
      message: "Internal server error.",
    });
  }
};


export const incrementListingView = async (req, res) => {
  try {
    const { id } = req.params;

    await pool.query(
      `
      UPDATE listings
      SET views = views + 1
      WHERE id = ?
      `,
      [id]
    );

    res.status(200).json({
      message: "View counted",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Internal server error",
    });
  }
};


// Update listing
export const updateListing = async (req, res) => {
  try {
    const { id } = req.params;

    const [existing] = await pool.query(
      "SELECT * FROM listings WHERE id = ?",
      [id]
    );

    if (!existing.length) {
      return res.status(404).json({
        message: "Listing not found.",
      });
    }

    const listing = existing[0];

    if (
      listing.seller_id !== req.user.id &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        message: "Forbidden.",
      });
    }

    // Parse stored DB images as ultimate fallback
    let dbStoredImages = [];
    try {
      if (typeof listing.images === "string") {
        dbStoredImages = JSON.parse(listing.images);
      } else if (Array.isArray(listing.images)) {
        dbStoredImages = listing.images;
      }
    } catch {
      dbStoredImages = [];
    }

    let finalImages = [];
    if (req.body.existing_images !== undefined) {
      try {
        const parsed = typeof req.body.existing_images === "string"
          ? JSON.parse(req.body.existing_images)
          : req.body.existing_images;
        if (Array.isArray(parsed)) {
          finalImages = parsed;
        } else {
          finalImages = dbStoredImages;
        }
      } catch {
        finalImages = dbStoredImages;
      }
    } else {
      finalImages = dbStoredImages;
    }

    if (req.files?.length > 0) {
      for (const file of req.files) {
        const url = await uploadToCloudinary(
          file.buffer,
          "campustrade/listings"
        );
        finalImages.push(url);
      }
    }

    // Protect against accidentally deleting all valid images
    if (finalImages.length === 0 && dbStoredImages.length > 0 && (!req.files || req.files.length === 0)) {
      finalImages = dbStoredImages;
    }

    const title = req.body.title || listing.title;
    const description = req.body.description || listing.description;
    const category_id = req.body.category_id || listing.category_id;
    const type = req.body.type || listing.type;
    const condition_status = req.body.condition_status || listing.condition_status;

    // Price handling: Never convert missing price into 0
    let price = listing.price;
    if (req.body.price !== undefined) {
      if (req.body.price === "" || req.body.price === null) {
        price = null;
      } else {
        price = parseFloat(req.body.price);
      }
    }

    const original_price = req.body.original_price !== undefined ? (req.body.original_price ? parseFloat(req.body.original_price) : null) : listing.original_price;
    const hourly_rate = req.body.hourly_rate !== undefined ? (req.body.hourly_rate ? parseFloat(req.body.hourly_rate) : null) : listing.hourly_rate;
    const daily_rate = req.body.daily_rate !== undefined ? (req.body.daily_rate ? parseFloat(req.body.daily_rate) : null) : listing.daily_rate;
    const weekly_rate = req.body.weekly_rate !== undefined ? (req.body.weekly_rate ? parseFloat(req.body.weekly_rate) : null) : listing.weekly_rate;
    const security_deposit = req.body.security_deposit !== undefined ? (req.body.security_deposit ? parseFloat(req.body.security_deposit) : null) : listing.security_deposit;
    const pickup_address = req.body.pickup_address !== undefined ? req.body.pickup_address : listing.pickup_address;
    
    const campus_pickup = req.body.campus_pickup !== undefined
      ? (parseBoolean(req.body.campus_pickup) ? 1 : 0)
      : listing.campus_pickup;
      
    const local_delivery = req.body.local_delivery !== undefined
      ? (parseBoolean(req.body.local_delivery) ? 1 : 0)
      : listing.local_delivery;

    await pool.query(
      `
      UPDATE listings
      SET
        title = ?,
        description = ?,
        category_id = ?,
        type = ?,
        condition_status = ?,
        price = ?,
        original_price = ?,
        hourly_rate = ?,
        daily_rate = ?,
        weekly_rate = ?,
        security_deposit = ?,
        pickup_address = ?,
        campus_pickup = ?,
        local_delivery = ?,
        images = ?,
        updated_at = NOW()
      WHERE id = ?
      `,
      [
        title,
        description,
        category_id,
        type,
        condition_status,
        price,
        original_price,
        hourly_rate,
        daily_rate,
        weekly_rate,
        security_deposit,
        pickup_address,
        campus_pickup,
        local_delivery,
        JSON.stringify(finalImages),
        id,
      ]
    );

    res.status(200).json({
      message: "Listing updated successfully.",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Internal server error.",
    });
  }
};

export const updateListingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatuses = [
      "available",
      "sold",
      "rented",
      "hidden",
    ];

    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid status provided.",
      });
    }

    const [existing] = await pool.query(
      "SELECT * FROM listings WHERE id = ?",
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        message: "Listing not found.",
      });
    }

    const listing = existing[0];

    if (
      listing.seller_id !== req.user.id &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        message: "Forbidden. You do not own this listing.",
      });
    }

    await pool.query(
      `
      UPDATE listings
      SET status = ?
      WHERE id = ?
      `,
      [status, id]
    );

    res.status(200).json({
      message: `Listing marked as ${status}`,
    });
  } catch (error) {
    console.error("Update listing status error:", error);

    res.status(500).json({
      message: "Internal server error.",
    });
  }
};

// Delete listing
export const deleteListing = async (req, res) => {
  try {
    const { id } = req.params;

    const [existing] = await pool.query("SELECT * FROM listings WHERE id = ?", [
      id,
    ]);
    if (existing.length === 0) {
      return res.status(404).json({ message: "Listing not found." });
    }

    if (existing[0].seller_id !== req.user.id && req.user.role !== "admin") {
      return res
        .status(403)
        .json({ message: "Forbidden. You do not own this listing." });
    }

    // Hard delete or Soft delete. Let's do Soft delete (mark as deleted) or Hard delete as desired.
    // The schema has status ENUM including 'deleted'. Let's mark as status = 'deleted' for transaction history integrity.
    await pool.query("UPDATE listings SET status = 'deleted' WHERE id = ?", [
      id,
    ]);

    res
      .status(200)
      .json({ message: "Listing successfully marked as deleted." });
  } catch (error) {
    console.error("Delete listing error:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};

// Get listings with advanced search and filters
export const getListings = async (req, res) => {
  try {
    const {
      search,
      university_id,
      category_id,
      type,
      condition_status,
      min_price,
      max_price,
      featured,
      verified_only,
      sort,
    } = req.query;

    let currentUserId = req.user?.id || 0;
    if (!currentUserId && req.headers.authorization?.startsWith("Bearer ")) {
      try {
        const token = req.headers.authorization.split(" ")[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET || "campustrade_secret_key");
        currentUserId = decoded.id;
      } catch (e) {
        // Token optional or invalid
      }
    }

    let query = `
      SELECT l.*, c.name AS category_name, COALESCE(u.name, su.name, 'Campus Marketplace') AS university_name, 
      COALESCE(s.name, 'Campus Student') AS seller_name, COALESCE(s.rating, 5) AS seller_rating, 
      COALESCE(s.is_verified, FALSE) AS seller_is_verified, s.profile_photo AS seller_photo,
      (l.is_featured = TRUE AND (l.boost_end_date IS NULL OR l.boost_end_date > NOW())) AS is_featured,
      (SELECT COUNT(*) FROM wishlist w WHERE w.listing_id = l.id AND w.user_id = ?) AS is_wishlisted
      FROM listings l
      LEFT JOIN categories c ON l.category_id = c.id
      LEFT JOIN universities u ON l.university_id = u.id
      LEFT JOIN users s ON l.seller_id = s.id
      LEFT JOIN universities su ON s.university_id = su.id
      WHERE (l.status = 'available' OR l.status IS NULL OR l.status = '' OR l.status = 'Available')
      AND (l.status IS NULL OR l.status != 'deleted')
    `;
    const params = [currentUserId];

    // Search query
    if (search && search.trim() !== "") {
      query += ` AND (l.title LIKE ? OR l.description LIKE ? OR c.name LIKE ? OR s.name LIKE ? OR u.name LIKE ?)`;
      const searchParam = `%${search.trim()}%`;
      params.push(
        searchParam,
        searchParam,
        searchParam,
        searchParam,
        searchParam,
      );
    }

    // Filters
    if (university_id && university_id !== "all" && university_id !== "undefined") {
      query += ` AND (l.university_id = ? OR s.university_id = ?)`;
      params.push(university_id, university_id);
    }

    if (category_id && category_id !== "all" && category_id !== "undefined") {
      query += ` AND l.category_id = ?`;
      params.push(category_id);
    }

    if (type && type !== "all" && type !== "undefined") {
      query += ` AND l.type = ?`;
      params.push(type);
    }

    if (condition_status && condition_status !== "all" && condition_status !== "undefined") {
      query += ` AND l.condition_status = ?`;
      params.push(condition_status);
    }

    if (min_price && !isNaN(min_price)) {
      query += ` AND l.price >= ?`;
      params.push(Number(min_price));
    }

    if (max_price && !isNaN(max_price)) {
      query += ` AND l.price <= ?`;
      params.push(Number(max_price));
    }

    if (verified_only === "true" || verified_only === true) {
      query += ` AND s.is_verified = TRUE`;
    }

    // Featured Listings filter using single source of truth
    if (featured === "true") {
      query += ` AND (l.is_featured = TRUE AND (l.boost_end_date IS NULL OR l.boost_end_date > NOW()))`;
    }

    // Sorting
    if (sort === "popular") {
      query += ` ORDER BY l.views DESC`;
    } else if (sort === "price_asc") {
      query += ` ORDER BY l.price ASC`;
    } else if (sort === "price_desc") {
      query += ` ORDER BY l.price DESC`;
    } else {
      // default: latest
      query += ` ORDER BY l.created_at DESC`;
    }

    if (req.query.limit) {
      const limitVal = parseInt(req.query.limit) || 20;
      const pageVal = parseInt(req.query.page) || 1;
      const offsetVal = (pageVal - 1) * limitVal;
      query += ` LIMIT ${limitVal} OFFSET ${offsetVal}`;
    }

    const [rows] = await pool.query(query, params);
    res.status(200).json(rows);
  } catch (error) {
    console.error("Get listings error:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};

// Get listing details
export const getListingById = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.query(
      `SELECT l.*, c.name AS category_name, u.name AS university_name, 
              s.name AS seller_name, s.email AS seller_email, s.phone AS seller_phone, s.profile_photo AS seller_photo, s.rating AS seller_rating,
              (l.is_featured = TRUE AND (l.boost_end_date IS NULL OR l.boost_end_date > NOW())) AS is_featured
       FROM listings l
       JOIN categories c ON l.category_id = c.id
       JOIN universities u ON l.university_id = u.id
       JOIN users s ON l.seller_id = s.id
       WHERE l.id = ? AND l.status != 'deleted'`,
      [id],
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Listing not found." });
    }

    const listing = rows[0];

    // Increment views asynchronously
    pool
      .query("UPDATE listings SET views = views + 1 WHERE id = ?", [id])
      .catch((err) => {
        console.error("Error incrementing views:", err);
      });

    res.status(200).json(listing);
  } catch (error) {
    console.error("Get listing by ID error:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};

// AI product description generator
export const generateDescription = async (req, res) => {
  try {
    const { title, category, condition } = req.body;

    if (!title) {
      return res
        .status(400)
        .json({
          message: "Product title is required to generate description.",
        });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(400).json({
        message:
          "AI description service is currently offline (GEMINI_API_KEY not configured).",
      });
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash-latest",
    });

    const prompt = `Write a premium, attractive, and informative product listing description for a student marketplace based on the following details:
    Product Title: ${title}
    Category: ${category || "General"}
    Condition: ${condition || "Good"}
    
    Guidelines:
    - Keep it under 150 words.
    - Highlight target audiences (e.g. engineering student, campus commuter).
    - Maintain a friendly, direct tone.
    - Use bullet points for specifications if appropriate.
    - End with a prompt for interested buyers to chat.`;

    const result = await model.generateContent(prompt);
    const description = result.response.text();

    res.status(200).json({ description });
  } catch (error) {
    console.error("AI description generator error:", error);
    res
      .status(500)
      .json({ message: "Failed to generate description. Please try again." });
  }
};

// Similar products and intelligent recommendations engine
export const getRecommendations = async (req, res) => {
  try {
    const { category_id, university_id, listing_id } = req.query;

    let currentUserId = req.user?.id || 0;
    if (!currentUserId && req.headers.authorization?.startsWith("Bearer ")) {
      try {
        const token = req.headers.authorization.split(" ")[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET || "campustrade_secret_key");
        currentUserId = decoded.id;
      } catch (e) {
        // Token optional
      }
    }

    let query = `
      SELECT l.*, c.name AS category_name, COALESCE(u.name, su.name, 'Campus Marketplace') AS university_name,
             COALESCE(s.name, 'Campus Student') AS seller_name, COALESCE(s.rating, 5) AS seller_rating,
             COALESCE(s.is_verified, FALSE) AS seller_is_verified, s.profile_photo AS seller_photo,
             (SELECT COUNT(*) FROM wishlist w WHERE w.listing_id = l.id AND w.user_id = ?) AS is_wishlisted
      FROM listings l
      LEFT JOIN categories c ON l.category_id = c.id
      LEFT JOIN universities u ON l.university_id = u.id
      LEFT JOIN users s ON l.seller_id = s.id
      LEFT JOIN universities su ON s.university_id = su.id
      WHERE (l.status = 'available' OR l.status IS NULL OR l.status = '' OR l.status = 'Available')
      AND (l.status IS NULL OR l.status != 'deleted')
    `;
    const params = [currentUserId];

    if (listing_id) {
      query += ` AND l.id != ?`;
      params.push(listing_id);
    }

    if (category_id && category_id !== "all" && category_id !== "undefined") {
      query += ` AND l.category_id = ?`;
      params.push(category_id);
    }

    if (university_id && university_id !== "all" && university_id !== "undefined") {
      query += ` AND (l.university_id = ? OR s.university_id = ?)`;
      params.push(university_id, university_id);
    }

    // Rank intelligently by views, recency, and seller rating
    query += ` ORDER BY l.views DESC, l.created_at DESC LIMIT 8`;

    const [rows] = await pool.query(query, params);

    res.status(200).json(rows);
  } catch (error) {
    console.error("Get recommendations error:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};