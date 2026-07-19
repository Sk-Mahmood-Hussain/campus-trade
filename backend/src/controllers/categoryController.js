import pool from '../config/db.js';

export const getCategories = async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM categories WHERE status = 'active'");
    res.status(200).json(rows);
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};
