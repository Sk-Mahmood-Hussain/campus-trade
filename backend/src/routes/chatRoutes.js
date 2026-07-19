import express from "express";
import {
  createChat,
  getChats,
  getChatContact,
  getMessages,
  sendMessage,
} from "../controllers/chatController.js";
import {
  protect,
  checkProfileComplete,
  checkVerified,
} from "../middlewares/auth.js";
import upload from "../middlewares/upload.js";

const router = express.Router();

router.use(protect);
router.use(checkProfileComplete);
router.use(checkVerified); // Locked for unverified users

// Create or get a chat room
router.post("/", createChat);

// Get list of active chats for the logged-in student
router.get("/", getChats);

// Get chat contact details for the active chat
router.get("/:chatId/contact", getChatContact);

// Get messages in a specific chat
router.get("/:chatId/messages", getMessages);

// Send message (supports single attachment file)
router.post("/:chatId/messages", upload.single("attachment"), sendMessage);

export default router;
