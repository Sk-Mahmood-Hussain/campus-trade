import React from "react";
import useAuthStore from "../store/authStore";
import useWishlistStore from "../store/wishlistStore";

const WishlistButton = ({ listing, className = "", iconSize = "text-lg" }) => {
  const { token } = useAuthStore();
  const { isWishlisted, toggleWishlist } = useWishlistStore();

  const listingId = Number(listing?.id || listing);
  const active = isWishlisted(listingId);

  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!token) {
      alert("Please sign in to save items to your wishlist.");
      return;
    }

    toggleWishlist(listing, token);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Toggle wishlist"
      className={`p-2.5 rounded-full transition-all duration-200 flex items-center justify-center ${
        active
          ? "bg-red-500/20 text-red-500 hover:bg-red-500/30 scale-105"
          : "bg-black/40 backdrop-blur-md text-white/80 hover:bg-white/20 hover:text-white"
      } ${className}`}
    >
      <span
        className={`material-symbols-outlined ${iconSize} transition-transform active:scale-125`}
        style={{
          fontVariationSettings: active ? "'FILL' 1, 'wght' 600" : "'FILL' 0, 'wght' 400",
        }}
      >
        favorite
      </span>
    </button>
  );
};

export default WishlistButton;
