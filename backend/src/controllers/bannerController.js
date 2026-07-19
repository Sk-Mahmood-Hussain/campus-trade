import pool from "../config/db.js";
import { uploadToCloudinary } from "../middlewares/upload.js";

// Get active public banners
export const getActiveBanners = async (req, res) => {
  try {
    const [banners] = await pool.query(
      `SELECT * FROM banners 
       WHERE is_active = TRUE 
       AND (start_date IS NULL OR start_date <= NOW()) 
       AND (end_date IS NULL OR end_date >= NOW()) 
       ORDER BY priority DESC, created_at DESC`
    );

    // Increment impressions for retrieved banners
    if (banners.length > 0) {
      const bannerIds = banners.map((b) => b.id);
      await pool.query(
        `UPDATE banners SET impressions = impressions + 1 WHERE id IN (?)`,
        [bannerIds]
      ).catch((err) => console.error("Error updating banner impressions:", err));
    }

    res.status(200).json(banners);
  } catch (error) {
    console.error("Get active banners error:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};

// Get all banners (Admin panel)
export const getAllBanners = async (req, res) => {
  try {
    const [banners] = await pool.query(
      `SELECT * FROM banners ORDER BY priority DESC, created_at DESC`
    );
    res.status(200).json(banners);
  } catch (error) {
    console.error("Get all banners error:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};

// Create banner (Admin)
export const createBanner = async (req, res) => {
  try {
    const {
      title,
      subtitle,
      cta_text,
      cta_link,
      priority,
      is_active,
      start_date,
      end_date,
      image_url,
    } = req.body;

    let bannerImageUrl = image_url || "";

    if (req.file) {
      bannerImageUrl = await uploadToCloudinary(
        req.file.buffer,
        "campustrade/banners"
      );
    }

    if (!title || !bannerImageUrl) {
      return res.status(400).json({
        message: "Title and Image are required for a banner.",
      });
    }

    const [result] = await pool.query(
      `INSERT INTO banners (
        title, subtitle, image_url, cta_text, cta_link, priority, is_active, start_date, end_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title,
        subtitle || null,
        bannerImageUrl,
        cta_text || "Explore",
        cta_link || "/explore",
        priority ? parseInt(priority) : 0,
        is_active === "false" || is_active === false ? 0 : 1,
        start_date || null,
        end_date || null,
      ]
    );

    res.status(201).json({
      message: "Banner created successfully.",
      bannerId: result.insertId,
    });
  } catch (error) {
    console.error("Create banner error:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};

// Update banner (Admin)
export const updateBanner = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      subtitle,
      cta_text,
      cta_link,
      priority,
      is_active,
      start_date,
      end_date,
    } = req.body;

    const [existing] = await pool.query("SELECT * FROM banners WHERE id = ?", [
      id,
    ]);

    if (existing.length === 0) {
      return res.status(404).json({ message: "Banner not found." });
    }

    const currentBanner = existing[0];
    let bannerImageUrl = currentBanner.image_url;

    if (req.file) {
      bannerImageUrl = await uploadToCloudinary(
        req.file.buffer,
        "campustrade/banners"
      );
    }

    await pool.query(
      `UPDATE banners SET 
        title = COALESCE(?, title),
        subtitle = COALESCE(?, subtitle),
        image_url = COALESCE(?, image_url),
        cta_text = COALESCE(?, cta_text),
        cta_link = COALESCE(?, cta_link),
        priority = COALESCE(?, priority),
        is_active = COALESCE(?, is_active),
        start_date = ?,
        end_date = ?
      WHERE id = ?`,
      [
        title !== undefined ? title : currentBanner.title,
        subtitle !== undefined ? subtitle : currentBanner.subtitle,
        bannerImageUrl,
        cta_text !== undefined ? cta_text : currentBanner.cta_text,
        cta_link !== undefined ? cta_link : currentBanner.cta_link,
        priority !== undefined ? parseInt(priority) : currentBanner.priority,
        is_active !== undefined
          ? is_active === "false" || is_active === false || is_active === 0
            ? 0
            : 1
          : currentBanner.is_active,
        start_date !== undefined ? start_date : currentBanner.start_date,
        end_date !== undefined ? end_date : currentBanner.end_date,
        id,
      ]
    );

    res.status(200).json({ message: "Banner updated successfully." });
  } catch (error) {
    console.error("Update banner error:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};

// Delete banner (Admin)
export const deleteBanner = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query("DELETE FROM banners WHERE id = ?", [id]);
    res.status(200).json({ message: "Banner deleted successfully." });
  } catch (error) {
    console.error("Delete banner error:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};

// Track banner click
export const trackBannerClick = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query("UPDATE banners SET clicks = clicks + 1 WHERE id = ?", [
      id,
    ]);
    res.status(200).json({ message: "Click counted." });
  } catch (error) {
    console.error("Track banner click error:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};
