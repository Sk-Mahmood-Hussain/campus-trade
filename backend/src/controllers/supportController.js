import pool from '../config/db.js';

export const createTicket = async (req, res) => {
  try {
    const { subject, message, priority } = req.body;

    if (!subject || !message) {
      return res.status(400).json({ message: 'Subject and message are required.' });
    }

    // Insert support ticket
    const [ticketResult] = await pool.query(
      `INSERT INTO support_tickets (user_id, subject, message, status, priority) 
       VALUES (?, ?, ?, 'open', ?)`,
      [req.user.id, subject, message, priority || 'medium']
    );

    const ticketId = ticketResult.insertId;

    // Insert first message
    await pool.query(
      `INSERT INTO support_messages (ticket_id, sender_id, message) 
       VALUES (?, ?, ?)`,
      [ticketId, req.user.id, message]
    );

    res.status(201).json({
      message: 'Support ticket created successfully.',
      ticketId
    });
  } catch (error) {
    console.error('Create support ticket error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

export const getTickets = async (req, res) => {
  try {
    let query = `
      SELECT t.*, u.name AS user_name, u.email AS user_email 
      FROM support_tickets t
      JOIN users u ON t.user_id = u.id
    `;
    const params = [];

    // If not admin, restrict to own tickets
    if (req.user.role !== 'admin') {
      query += ' WHERE t.user_id = ?';
      params.push(req.user.id);
    }

    query += ' ORDER BY t.created_at DESC';

    const [rows] = await pool.query(query, params);
    res.status(200).json(rows);
  } catch (error) {
    console.error('Get support tickets error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

export const getTicketMessages = async (req, res) => {
  try {
    const { ticketId } = req.params;

    // Check permissions
    const [ticket] = await pool.query('SELECT * FROM support_tickets WHERE id = ?', [ticketId]);
    if (ticket.length === 0) {
      return res.status(404).json({ message: 'Ticket not found.' });
    }

    if (ticket[0].user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden. Access denied.' });
    }

    // Fetch messages
    const [messages] = await pool.query(
      `SELECT sm.*, u.name AS sender_name, u.profile_photo AS sender_photo, u.role AS sender_role 
       FROM support_messages sm
       JOIN users u ON sm.sender_id = u.id
       WHERE sm.ticket_id = ?
       ORDER BY sm.created_at ASC`,
      [ticketId]
    );

    res.status(200).json({
      ticket: ticket[0],
      messages
    });
  } catch (error) {
    console.error('Get support messages error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

export const sendSupportMessage = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ message: 'Message is required.' });
    }

    // Check permissions
    const [ticketRows] = await pool.query('SELECT * FROM support_tickets WHERE id = ?', [ticketId]);
    if (ticketRows.length === 0) {
      return res.status(404).json({ message: 'Ticket not found.' });
    }

    const ticket = ticketRows[0];
    if (ticket.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden. Access denied.' });
    }

    // Insert support message
    const [result] = await pool.query(
      `INSERT INTO support_messages (ticket_id, sender_id, message) 
       VALUES (?, ?, ?)`,
      [ticketId, req.user.id, message]
    );

    // Update ticket status
    // If admin replies, change to 'in_progress'. If user replies, change to 'open' (if closed/resolved)
    let newStatus = ticket.status;
    if (req.user.role === 'admin') {
      newStatus = 'in_progress';
    } else if (ticket.status === 'resolved' || ticket.status === 'closed') {
      newStatus = 'open';
    }

    await pool.query('UPDATE support_tickets SET status = ? WHERE id = ?', [newStatus, ticketId]);

    const [newMessage] = await pool.query(
      `SELECT sm.*, u.name AS sender_name, u.profile_photo AS sender_photo, u.role AS sender_role 
       FROM support_messages sm
       JOIN users u ON sm.sender_id = u.id
       WHERE sm.id = ?`,
      [result.insertId]
    );

    res.status(201).json(newMessage[0]);
  } catch (error) {
    console.error('Send support message error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

export const closeTicket = async (req, res) => {
  try {
    const { ticketId } = req.params;

    // Check permissions
    const [ticket] = await pool.query('SELECT * FROM support_tickets WHERE id = ?', [ticketId]);
    if (ticket.length === 0) {
      return res.status(404).json({ message: 'Ticket not found.' });
    }

    if (ticket[0].user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden. Access denied.' });
    }

    await pool.query("UPDATE support_tickets SET status = 'resolved' WHERE id = ?", [ticketId]);

    res.status(200).json({ message: 'Ticket marked as resolved.' });
  } catch (error) {
    console.error('Close ticket error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};
