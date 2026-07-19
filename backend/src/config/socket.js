import { Server } from "socket.io";
import jwt from "jsonwebtoken";

const userSockets = new Map();

export const initSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL,
      methods: ["GET", "POST"],
    },
  });

  /*
  |--------------------------------------------------------------------------
  | Socket Auth Middleware
  |--------------------------------------------------------------------------
  */

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (!token) {
        return next(new Error("Unauthorized: No token"));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      socket.userId = decoded.id.toString();

      next();
    } catch (error) {
      next(new Error("Unauthorized: Invalid token"));
    }
  });

  /*
  |--------------------------------------------------------------------------
  | Connection
  |--------------------------------------------------------------------------
  */

  io.on("connection", (socket) => {
    const userId = socket.userId;

    console.log("Socket connected:", socket.id, "User:", userId);

    // Register active socket
    if (!userSockets.has(userId)) {
      userSockets.set(userId, new Set());
    }

    userSockets.get(userId).add(socket.id);

    io.emit("user_status", {
      userId,
      status: "online",
    });

    /*
    |--------------------------------------------------------------------------
    | Chat Rooms
    |--------------------------------------------------------------------------
    */

    socket.on("join_chat", (chatId) => {
      if (!chatId) return;

      socket.join(`chat_${chatId}`);
    });

    socket.on("leave_chat", (chatId) => {
      if (!chatId) return;

      socket.leave(`chat_${chatId}`);
    });

    /*
    |--------------------------------------------------------------------------
    | Message Delivery
    |--------------------------------------------------------------------------
    */

    socket.on("send_message", ({ chatId, message }) => {
      if (!chatId || !message) return;

      io.to(`chat_${chatId}`).emit("receive_message", {
        chatId,
        message,
      });
    });

    /*
    |--------------------------------------------------------------------------
    | Typing Indicators
    |--------------------------------------------------------------------------
    */

    socket.on("chat_typing", ({ chatId }) => {
      if (!chatId) return;

      socket.to(`chat_${chatId}`).emit("chat_typing", {
        chatId,
        userId,
      });
    });

    socket.on("chat_stop_typing", ({ chatId }) => {
      if (!chatId) return;

      socket.to(`chat_${chatId}`).emit("chat_stop_typing", {
        chatId,
        userId,
      });
    });

    /*
    |--------------------------------------------------------------------------
    | Seen Receipts
    |--------------------------------------------------------------------------
    */

    socket.on("mark_seen", ({ chatId }) => {
      if (!chatId) return;

      socket.to(`chat_${chatId}`).emit("messages_seen", {
        chatId,
        seenBy: userId,
      });
    });

    /*
    |--------------------------------------------------------------------------
    | Support Rooms
    |--------------------------------------------------------------------------
    */

    socket.on("join_support", (ticketId) => {
      if (!ticketId) return;

      socket.join(`support_${ticketId}`);
    });

    socket.on("send_support_message", ({ ticketId, message }) => {
      if (!ticketId || !message) return;

      io.to(`support_${ticketId}`).emit("receive_support_message", {
        ticketId,
        message,
        senderId: userId,
      });
    });

    /*
    |--------------------------------------------------------------------------
    | Disconnect
    |--------------------------------------------------------------------------
    */

    socket.on("disconnect", () => {
      console.log("Socket disconnected:", socket.id);

      const sockets = userSockets.get(userId);

      if (sockets) {
        sockets.delete(socket.id);

        if (sockets.size === 0) {
          userSockets.delete(userId);

          io.emit("user_status", {
            userId,
            status: "offline",
          });
        }
      }
    });
  });

  return io;
};

/*
|--------------------------------------------------------------------------
| Emit directly to user
|--------------------------------------------------------------------------
*/

export const emitToUser = (io, userId, event, payload) => {
  if (!io || !userId) return;

  const sockets = userSockets.get(userId.toString());

  if (!sockets) return;

  sockets.forEach((socketId) => {
    io.to(socketId).emit(event, payload);
  });
};