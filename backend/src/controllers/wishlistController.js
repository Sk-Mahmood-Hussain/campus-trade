import pool from '../config/db.js';

export const addToWishlist = async (req, res) => {
  try {
    const { listing_id } = req.body;

    if (!listing_id) {
      return res.status(400).json({ message: 'Listing ID is required.' });
    }

    // Check if listing exists
    const [listing] = await pool.query('SELECT * FROM listings WHERE id = ?', [listing_id]);
    if (listing.length === 0) {
      return res.status(404).json({ message: 'Listing not found.' });
    }

    // Insert into wishlist (unique constraint will catch duplicates)
    await pool.query(
      'INSERT INTO wishlist (user_id, listing_id) VALUES (?, ?) ON DUPLICATE KEY UPDATE user_id=user_id',
      [req.user.id, listing_id]
    );

    res.status(200).json({ message: 'Listing added to wishlist.' });
  } catch (error) {
    console.error('Add to wishlist error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

export const removeFromWishlist = async (req, res) => {
  try {
    const { listing_id } = req.params;

    await pool.query(
      'DELETE FROM wishlist WHERE user_id = ? AND listing_id = ?',
      [req.user.id, listing_id]
    );

    res.status(200).json({ message: 'Listing removed from wishlist.' });
  } catch (error) {
    console.error('Remove from wishlist error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

export const getWishlist = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT l.*, c.name AS category_name, u.name AS university_name, s.name AS seller_name, s.rating AS seller_rating 
       FROM wishlist w
       JOIN listings l ON w.listing_id = l.id
       JOIN categories c ON l.category_id = c.id
       JOIN universities u ON l.university_id = u.id
       JOIN users s ON l.seller_id = s.id
       WHERE w.user_id = ? AND l.status = 'available'`,
      [req.user.id]
    );

    res.status(200).json(rows);
  } catch (error) {
    console.error('Get wishlist error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};
