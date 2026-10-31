import mysql from "mysql2/promise";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { logEvent } from "../utils/logger.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "campustrade_db",

  ssl: process.env.DB_SSL === "true"
    ? {
        rejectUnauthorized: true,
        ...(process.env.DB_SSL_CA
          ? { ca: process.env.DB_SSL_CA.replace(/\\n/g, "\n") }
          : {}),
      }
    : undefined,

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  multipleStatements: true,
});
// Helper for safe migration execution with expected duplicate error filtering
const safeMigrate = async (connection, sql, description) => {
  try {
    await connection.query(sql);
  } catch (err) {
    const expectedErrorCodes = [
      1060, // Duplicate column name
      1061, // Duplicate key name
      1050, // Table already exists
      1062, // Duplicate entry
      1091, // Column/key doesn't exist to drop
      "ER_DUP_FIELDNAME",
      "ER_TABLE_EXISTS_ERROR",
      "ER_DUP_KEYNAME",
    ];

    if (
      expectedErrorCodes.includes(err.errno) ||
      expectedErrorCodes.includes(err.code)
    ) {
      return; // Safe expected duplicate, ignore
    }

    logEvent("error", `Database migration failure: ${description}`, {
      errorCode: err.errno || err.code,
      details: err.message,
    });
    throw new Error(`Migration failure (${description}): ${err.message}`);
  }
};

export const initDb = async () => {
  try {
    const connection = await pool.getConnection();
    console.log("✅ Connected to MySQL.");

    const schemaPath = path.join(__dirname, "../../schema.sql");

    if (fs.existsSync(schemaPath)) {
      const sql = fs.readFileSync(schemaPath, "utf8");
      try {
        await connection.query(sql);
        console.log("✅ Schema initialized.");
      } catch (err) {
        logEvent("warn", "Base schema initialization warning", {
          details: err.message,
        });
      }
    } else {
      console.log("❌ schema.sql not found:", schemaPath);
    }

    // Auto-migrate missing columns safely
    await safeMigrate(
      connection,
      "ALTER TABLE users ADD COLUMN department VARCHAR(100)",
      "users.department",
    );
    await safeMigrate(
      connection,
      "ALTER TABLE users ADD COLUMN semester VARCHAR(50)",
      "users.semester",
    );
    await safeMigrate(
      connection,
      "ALTER TABLE listings ADD COLUMN original_price DECIMAL(10,2)",
      "listings.original_price",
    );
    await safeMigrate(
      connection,
      "ALTER TABLE listings ADD COLUMN pickup_address TEXT",
      "listings.pickup_address",
    );
    await safeMigrate(
      connection,
      "ALTER TABLE listings ADD COLUMN campus_pickup BOOLEAN DEFAULT FALSE",
      "listings.campus_pickup",
    );
    await safeMigrate(
      connection,
      "ALTER TABLE listings ADD COLUMN local_delivery BOOLEAN DEFAULT FALSE",
      "listings.local_delivery",
    );
    await safeMigrate(
      connection,
      "ALTER TABLE listings ADD COLUMN is_featured BOOLEAN DEFAULT FALSE",
      "listings.is_featured",
    );
    await safeMigrate(
      connection,
      "ALTER TABLE listings ADD COLUMN boost_end_date TIMESTAMP NULL",
      "listings.boost_end_date",
    );

    await safeMigrate(
      connection,
      "ALTER TABLE featured_requests ADD COLUMN duration INT DEFAULT 7",
      "featured_requests.duration",
    );
    await safeMigrate(
      connection,
      "ALTER TABLE featured_requests ADD COLUMN amount DECIMAL(10,2) DEFAULT 0.00",
      "featured_requests.amount",
    );
    await safeMigrate(
      connection,
      "ALTER TABLE featured_requests ADD COLUMN note TEXT",
      "featured_requests.note",
    );
    await safeMigrate(
      connection,
      "ALTER TABLE featured_requests ADD COLUMN payment_status ENUM('pending', 'verified', 'rejected') DEFAULT 'pending'",
      "featured_requests.payment_status",
    );
    await safeMigrate(
      connection,
      "ALTER TABLE featured_requests ADD COLUMN requested_by INT",
      "featured_requests.requested_by",
    );
    await safeMigrate(
      connection,
      "ALTER TABLE featured_requests ADD COLUMN boost_start_date TIMESTAMP NULL",
      "featured_requests.boost_start_date",
    );
    await safeMigrate(
      connection,
      "ALTER TABLE featured_requests ADD COLUMN boost_end_date TIMESTAMP NULL",
      "featured_requests.boost_end_date",
    );

    await safeMigrate(
      connection,
      "ALTER TABLE banners ADD COLUMN is_pinned BOOLEAN DEFAULT FALSE",
      "banners.is_pinned",
    );
    await safeMigrate(
      connection,
      "ALTER TABLE banners ADD COLUMN created_by INT NULL",
      "banners.created_by",
    );
    await safeMigrate(
      connection,
      "ALTER TABLE reports ADD COLUMN action_taken VARCHAR(255) NULL",
      "reports.action_taken",
    );
    await safeMigrate(
      connection,
      "ALTER TABLE support_tickets ADD COLUMN assigned_to INT NULL",
      "support_tickets.assigned_to",
    );

    await safeMigrate(
      connection,
      `
      CREATE TABLE IF NOT EXISTS moderation_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        admin_id INT NOT NULL,
        action VARCHAR(100) NOT NULL,
        target_type VARCHAR(50) NOT NULL,
        target_id INT,
        reason TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE CASCADE
      );
    `,
      "table.moderation_logs",
    );

    await safeMigrate(
      connection,
      `
      CREATE TABLE IF NOT EXISTS banners (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        subtitle TEXT,
        image_url VARCHAR(255) NOT NULL,
        cta_text VARCHAR(100),
        cta_link VARCHAR(255),
        priority INT DEFAULT 0,
        is_active BOOLEAN DEFAULT TRUE,
        is_pinned BOOLEAN DEFAULT FALSE,
        created_by INT NULL,
        start_date TIMESTAMP NULL,
        end_date TIMESTAMP NULL,
        clicks INT DEFAULT 0,
        impressions INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      );
    `,
      "table.banners",
    );

    connection.release();
  } catch (error) {
    logEvent("critical", "Database initialization failed. Stopping startup.", {
      details: error.message,
    });
    console.error("❌ Database init failed:", error);
    process.exit(1);
  }
};

export default pool;
