import { create } from "zustand";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

const useAuthStore = create((set, get) => ({
  token: localStorage.getItem("token") || null,
  user: null,
  loading: false,

  setToken: (token) => {
    if (token) {
      localStorage.setItem("token", token);
    } else {
      localStorage.removeItem("token");
    }
    set({ token });
  },

  setUser: (user) => set({ user }),

  logout: () => {
    localStorage.clear();
    sessionStorage.clear();
    set({
      token: null,
      user: null,
      loading: false,
    });
  },

  fetchUser: async () => {
    const token = get().token;

    if (!token) {
      set({
        user: null,
        loading: false,
      });
      return null;
    }

    try {
      set({ loading: true });

      const response = await axios.get(`${API_URL}/api/auth/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      set({
        user: response.data,
        loading: false,
      });

      return response.data;
    } catch (error) {
      console.error("Fetch user failed:", error);

      if (error.response?.status === 401) {
        get().logout();
      }

      set({ loading: false });
      return null;
    }
  },
}));

export default useAuthStore;
