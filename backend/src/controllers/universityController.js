import pool from '../config/db.js';

export const getUniversities = async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM universities WHERE status = 'active' ORDER BY name ASC");
    res.status(200).json(rows);
  } catch (error) {
    console.error('Get universities error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};
