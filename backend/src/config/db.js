import mysql from "mysql2/promise";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "campustrade_db",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  multipleStatements: true
});

export const initDb = async () => {
  try {
    const connection = await pool.getConnection();
    console.log("✅ Connected to MySQL.");

    const schemaPath = path.join(__dirname, "../../schema.sql");

    if (fs.existsSync(schemaPath)) {
      const sql = fs.readFileSync(schemaPath, "utf8");
      await connection.query(sql);
      console.log("✅ Schema initialized.");
    } else {
      console.log("❌ schema.sql not found:", schemaPath);
    }

    // Auto-migrate missing columns safely
    try {
      await connection.query("ALTER TABLE users ADD COLUMN department VARCHAR(100)");
    } catch (e) {
      // Column may already exist
    }

    try {
      await connection.query("ALTER TABLE users ADD COLUMN semester VARCHAR(50)");
    } catch (e) {
      // Column may already exist
    }

    try {
      await connection.query("ALTER TABLE listings ADD COLUMN original_price DECIMAL(10,2)");
    } catch (e) {
      // Column may already exist
    }

    try {
      await connection.query("ALTER TABLE listings ADD COLUMN pickup_address TEXT");
    } catch (e) {
      // Column may already exist
    }

    try {
      await connection.query("ALTER TABLE listings ADD COLUMN campus_pickup BOOLEAN DEFAULT TRUE");
    } catch (e) {
      // Column may already exist
    }

    try {
      await connection.query("ALTER TABLE listings ADD COLUMN local_delivery BOOLEAN DEFAULT FALSE");
    } catch (e) {
      // Column may already exist
    }

    try {
      await connection.query(`
        CREATE TABLE IF NOT EXISTS banners (
          id INT AUTO_INCREMENT PRIMARY KEY,
          title VARCHAR(255) NOT NULL,
          subtitle TEXT,
          image_url VARCHAR(255) NOT NULL,
          cta_text VARCHAR(100),
          cta_link VARCHAR(255),
          priority INT DEFAULT 0,
          is_active BOOLEAN DEFAULT TRUE,
          start_date TIMESTAMP NULL,
          end_date TIMESTAMP NULL,
          clicks INT DEFAULT 0,
          impressions INT DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        );
      `);
    } catch (e) {
      // Table may already exist
    }

    connection.release();
  } catch (error) {
    console.error("❌ Database init failed:", error);
    process.exit(1);
  }
};

export default pool;