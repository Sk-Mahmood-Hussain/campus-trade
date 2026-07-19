import { create } from "zustand";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const useWishlistStore = create((set, get) => ({
  wishlistItems: [],
  wishlistIds: new Set(),
  loading: false,

  fetchWishlist: async (token) => {
    if (!token) {
      set({ wishlistItems: [], wishlistIds: new Set() });
      return;
    }
    try {
      set({ loading: true });
      const res = await axios.get(`${API_URL}/api/wishlist`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const items = res.data || [];
      const ids = new Set(items.map((item) => Number(item.id)));
      set({ wishlistItems: items, wishlistIds: ids });
    } catch (err) {
      console.error("Fetch wishlist error:", err);
    } finally {
      set({ loading: false });
    }
  },

  toggleWishlist: async (listing, token) => {
    if (!token) return false;
    const listingId = Number(typeof listing === "object" ? listing.id : listing);
    const isCurrentlyWishlisted = get().wishlistIds.has(listingId);

    // Optimistic UI update
    const currentIds = new Set(get().wishlistIds);
    const currentItems = [...get().wishlistItems];

    if (isCurrentlyWishlisted) {
      currentIds.delete(listingId);
      set({
        wishlistIds: currentIds,
        wishlistItems: currentItems.filter((i) => Number(i.id) !== listingId),
      });

      try {
        await axios.delete(`${API_URL}/api/wishlist/${listingId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch (err) {
        console.error("Remove from wishlist error:", err);
        get().fetchWishlist(token);
      }
    } else {
      currentIds.add(listingId);
      set({
        wishlistIds: currentIds,
        wishlistItems: typeof listing === "object" ? [listing, ...currentItems] : currentItems,
      });

      try {
        await axios.post(
          `${API_URL}/api/wishlist`,
          { listing_id: listingId },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        get().fetchWishlist(token);
      } catch (err) {
        console.error("Add to wishlist error:", err);
        get().fetchWishlist(token);
      }
    }
    return !isCurrentlyWishlisted;
  },

  isWishlisted: (listingId) => {
    return get().wishlistIds.has(Number(listingId));
  },
}));

export default useWishlistStore;
