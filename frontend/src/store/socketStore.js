import { create } from "zustand";
import { io } from "socket.io-client";

const API_URL = import.meta.env.VITE_API_URL;

const useSocketStore = create((set, get) => ({
  socket: null,
  onlineUsers: {},
  notifications: [],

  initSocket: (token) => {
    if (!token) return;
    if (get().socket) return;

    const socket = io(API_URL, {
      auth: {
        token,
      },
      transports: ["websocket"],
    });

    socket.on("connect", () => {
      console.log("Socket connected:", socket.id);
    });

    socket.on("disconnect", () => {
      console.log("Socket disconnected");
    });

    socket.on("user_status", ({ userId, status }) => {
      set((state) => ({
        onlineUsers: {
          ...state.onlineUsers,
          [userId]: status === "online",
        },
      }));
    });

    socket.on("notification", (notification) => {
      set((state) => ({
        notifications: [notification, ...state.notifications],
      }));
    });

    set({ socket });
  },

  disconnectSocket: () => {
    const socket = get().socket;

    if (socket) {
      socket.disconnect();
      set({ socket: null });
    }
  },

  setNotifications: (notifications) => {
    set({ notifications });
  },

  addNotification: (notification) => {
    set((state) => ({
      notifications: [notification, ...state.notifications],
    }));
  },
}));

export default useSocketStore;