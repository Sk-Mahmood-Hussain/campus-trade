import React from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuthStore from "../store/authStore";
import WishlistButton from "./WishlistButton";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const ListingCard = ({ listing }) => {
  const navigate = useNavigate();
  const { token, user } = useAuthStore();

  // Ownership Check
  const isMyListing =
    user && (user.id === listing.seller_id || user.id === listing.user_id);

  let images = [];
  try {
    if (typeof listing.images === "string") {
      if (listing.images.startsWith("[")) {
        images = JSON.parse(listing.images);
      } else {
        images = [listing.images];
      }
    } else if (Array.isArray(listing.images)) {
      images = listing.images;
    }
  } catch (error) {
    images = [];
  }

  const thumbnail =
    images[0] ||
    "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?q=80&w=300";

  const handleStartChat = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!token) {
      return alert("Please sign in first.");
    }

    if (!user?.is_verified) {
      return alert("Your account must be verified first by admin.");
    }

    if (isMyListing) {
      navigate(`/edit-listing/${listing.id}`);
      return;
    }

    try {
      const res = await axios.post(
        `${API_URL}/api/chats`,
        { listing_id: listing.id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      navigate(`/chats?chatId=${res.data.id}`);
    } catch (error) {
      console.error("Chat start failed:", error);
      alert(error.response?.data?.message || "Failed to start chat.");
    }
  };

  const handleEditClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(`/edit-listing/${listing.id}`);
  };

  const handleSellerClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (listing.seller_id) {
      navigate(`/seller/${listing.seller_id}`);
    }
  };

  const rentPrice =
    listing.daily_rate || listing.hourly_rate || listing.weekly_rate;

  const priceLabel =
    listing.type === "rent"
      ? rentPrice
        ? `₹${rentPrice}/day`
        : "Price unavailable"
      : `₹${listing.price || 0}`;

  const formattedCondition = listing.condition_status
    ? listing.condition_status
        .replace(/_/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase())
    : "Good";

  const universityShort =
    listing?.university_name || listing?.seller_university || "Campus Marketplace";

  // Time posted formatting
  const timePosted = listing.created_at
    ? new Date(listing.created_at).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      })
    : "Recent";

  return (
    <Link
      to={`/listings/${listing.id}`}
      className="glass-card flex flex-col p-4 rounded-3xl cursor-pointer relative overflow-hidden group border border-white/10 transition-all hover:scale-[1.02] hover:-translate-y-1 bg-white/5"
    >
      {/* Thumbnail */}
      <div className="w-full aspect-[4/3] rounded-2xl overflow-hidden bg-surface-container relative mb-4">
        <img
          src={thumbnail}
          alt={listing.title || "Listing"}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />

        <span
          className={`absolute top-3 left-3 text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full ${
            listing.type === "rent"
              ? "bg-purple-900/80 text-purple-300 border border-purple-500/40"
              : "bg-primary/80 text-white border border-primary/40"
          }`}
        >
          {listing.type === "rent" ? "Rent" : "Buy"}
        </span>

        <WishlistButton
          listing={listing}
          className="absolute top-3 right-3"
          iconSize="text-sm"
        />
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col justify-between space-y-3">
        <div>
          <div className="flex justify-between items-center mb-1 text-[10px] font-bold uppercase tracking-wider text-white/50">
            <span>{listing.category_name || "General"}</span>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-white/40">👁 {listing.views || 0}</span>
              <span className="bg-white/10 px-2 py-0.5 rounded text-white/80">
                {formattedCondition}
              </span>
            </div>
          </div>

          <h3 className="font-bold text-base truncate mb-1 text-white">
            {listing.title || "Untitled Listing"}
          </h3>
        </div>

        <div>
          {/* Price */}
          <div className="flex justify-between items-baseline mb-3">
            <div>
              {listing.type === "rent" ? (
                <div className="flex flex-col">
                  <span className="text-base font-bold text-cyan-400">
                    {priceLabel}
                  </span>
                  <span className="text-[10px] opacity-60">
                    Deposit: ₹{listing.security_deposit || 0}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-cyan-400">
                    ₹{listing.price || 0}
                  </span>
                  {listing.original_price &&
                    Number(listing.original_price) > Number(listing.price) && (
                      <span className="text-xs line-through opacity-50">
                        ₹{listing.original_price}
                      </span>
                    )}
                </div>
              )}
            </div>

            <span className="text-[10px] text-white/40 font-medium">{timePosted}</span>
          </div>

          {/* Seller & Location Footer */}
          <div className="pt-2 border-t border-white/10 flex flex-col gap-1.5 text-xs text-white/70">
            {/* Clickable Seller Header */}
            {listing.seller_name && (
              <div
                onClick={handleSellerClick}
                className="flex items-center justify-between cursor-pointer hover:opacity-80 transition-opacity"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src={listing.seller_photo || "/default-avatar.png"}
                    alt={listing.seller_name}
                    className="w-5 h-5 rounded-full object-cover shrink-0"
                  />
                  <span className="font-bold text-xs text-white truncate">
                    {listing.seller_name}
                  </span>
                  {listing.seller_is_verified ? (
                    <span className="material-symbols-outlined text-[14px] text-cyan-400 shrink-0">
                      verified
                    </span>
                  ) : null}
                </div>

                <div className="flex items-center gap-1 bg-white/10 px-2 py-0.5 rounded-full text-[10px] text-yellow-400 shrink-0">
                  <span>★</span>
                  <span className="text-white font-bold">
                    {parseFloat(listing.seller_rating || 5).toFixed(1)}
                  </span>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between text-[11px] text-white/60">
              <span className="truncate max-w-[170px] font-semibold">
                📍 {listing.pickup_address || universityShort}
              </span>
            </div>
          </div>

          {/* Action Buttons based on Ownership */}
          {isMyListing ? (
            <div className="mt-4 flex gap-2">
              <button
                onClick={handleEditClick}
                className="flex-1 bg-primary hover:bg-primary-container text-white py-2 rounded-xl text-xs font-bold transition-all"
              >
                Edit Listing
              </button>
            </div>
          ) : (
            <button
              onClick={handleStartChat}
              className="mt-4 w-full bg-primary hover:bg-primary-container text-white py-2.5 rounded-xl text-xs font-bold transition-all"
            >
              Message Seller
            </button>
          )}
        </div>
      </div>
    </Link>
  );
};

export default ListingCard;