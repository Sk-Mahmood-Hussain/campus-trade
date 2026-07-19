import express from 'express';
import {
  createTicket,
  getTickets,
  getTicketMessages,
  sendSupportMessage,
  closeTicket
} from '../controllers/supportController.js';
import { protect, checkProfileComplete } from '../middlewares/auth.js';

const router = express.Router();

router.use(protect);
router.use(checkProfileComplete);

// Create a support ticket
router.post('/', createTicket);

// Get list of support tickets (User's own, or all if Admin)
router.get('/', getTickets);

// Get messages for a ticket
router.get('/:ticketId/messages', getTicketMessages);

// Send message to a support ticket
router.post('/:ticketId/messages', sendSupportMessage);

// Resolve support ticket
router.post('/:ticketId/close', closeTicket);

export default router;
