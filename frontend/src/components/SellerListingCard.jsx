import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const SellerListingCard = ({ listing, token, fetchMyListings }) => {
  const navigate = useNavigate();

  const [deleteLoading, setDeleteLoading] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);

  // Boost Modal State
  const [showBoostModal, setShowBoostModal] = useState(false);
  const [boostDays, setBoostDays] = useState(5);
  const [boostMessage, setBoostMessage] = useState("");
  const [boostLoading, setBoostLoading] = useState(false);

  let images = [];

  try {
    if (typeof listing.images === "string" && listing.images.trim()) {
      images = listing.images.startsWith("[")
        ? JSON.parse(listing.images)
        : [listing.images];
    } else if (Array.isArray(listing.images)) {
      images = listing.images;
    }
  } catch {
    images = [];
  }

  const thumbnail =
    images[0] ||
    "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?q=80&w=300";

  const displayPrice =
    listing.type === "rent"
      ? listing.daily_rate || listing.weekly_rate || listing.hourly_rate
      : listing.price;

  const profit =
    listing.status === "sold"
      ? Number(listing.price || 0)
      : listing.status === "rented"
        ? Number(listing.daily_rate || 0)
        : 0;

  const handleDelete = async () => {
    if (!window.confirm("Delete this listing?")) return;

    try {
      setDeleteLoading(true);

      await axios.delete(
        `${API_URL}/api/listings/${listing.id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      fetchMyListings();
      alert("Listing deleted successfully.");
    } catch (error) {
      console.error(error);
      alert("Failed to delete listing.");
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleStatusUpdate = async (status) => {
    try {
      setStatusLoading(true);

      await axios.put(
        `${API_URL}/api/listings/${listing.id}/status`,
        { status },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      fetchMyListings();
    } catch (error) {
      console.error(error.response?.data || error.message);
    } finally {
      setStatusLoading(false);
    }
  };

  const handleSubmitBoost = async (e) => {
    e.preventDefault();
    const cost = boostDays * 10;

    try {
      setBoostLoading(true);
      await axios.post(
        `${API_URL}/api/admin/featured-requests`,
        {
          listing_id: listing.id,
          days: boostDays,
          amount: cost,
          message: boostMessage || `Boost request for ${boostDays} days (₹${cost}).`,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      alert(`Featured boost request for ₹${cost} (${boostDays} days) submitted to admin for approval!`);
      setShowBoostModal(false);
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Failed to submit boost request.");
    } finally {
      setBoostLoading(false);
    }
  };

  const getStatusColor = () => {
    switch (listing.status) {
      case "available":
        return "bg-green-500/20 text-green-400";
      case "sold":
        return "bg-blue-500/20 text-blue-400";
      case "rented":
        return "bg-yellow-500/20 text-yellow-400";
      case "hidden":
        return "bg-red-500/20 text-red-400";
      default:
        return "bg-white/10 text-white";
    }
  };

  return (
    <div className="glass-card p-5 rounded-3xl border border-white/10 relative">
      {/* Preview Area */}
      <div
        onClick={() => navigate(`/listings/${listing.id}`)}
        className="cursor-pointer"
      >
        <div className="relative aspect-[4/3] rounded-2xl overflow-hidden mb-5">
          <img
            src={thumbnail}
            alt={listing.title}
            className="w-full h-full object-cover hover:scale-105 transition"
          />

          <div className="absolute top-3 left-3">
            <span className="px-3 py-1 rounded-full bg-black/40 text-[10px] uppercase font-bold">
              {listing.type}
            </span>
          </div>

          <div
            className={`absolute top-3 right-3 px-3 py-1 rounded-full text-[10px] uppercase font-bold ${getStatusColor()}`}
          >
            {listing.status}
          </div>
        </div>

        <p className="text-xs text-primary uppercase mb-2 font-semibold">
          {listing.category_name}
        </p>

        <h3 className="font-bold text-lg mb-2 truncate">{listing.title}</h3>
      </div>

      {/* Price */}
      <div className="flex items-center gap-2 mb-4">
        <span className="text-2xl font-bold text-pink-400">
          ₹{displayPrice}
        </span>

        {listing.original_price &&
          Number(listing.original_price) > Number(displayPrice) && (
            <span className="text-sm line-through opacity-50">
              ₹{listing.original_price}
            </span>
          )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-2 mb-5">
        <MiniStat title="Views" value={listing.views || 0} />
        <MiniStat title="Chats" value={listing.chats || 0} />
        <MiniStat title="Saved" value={listing.saved || 0} />
        <MiniStat title="Profit" value={`₹${profit}`} />
      </div>

      {/* Address */}
      {listing.pickup_address && (
        <div className="mb-4 bg-white/5 rounded-xl px-3 py-2 text-xs text-white/70 truncate">
          Pickup: {listing.pickup_address}
        </div>
      )}

      {/* Actions */}
      <div className="grid grid-cols-2 gap-3 mb-3">
        <button
          onClick={() => navigate(`/edit-listing/${listing.id}`)}
          className="bg-white/5 hover:bg-white/10 py-3 rounded-xl text-xs font-bold"
        >
          Edit
        </button>

        <button
          onClick={() => navigate(`/listings/${listing.id}`)}
          className="bg-white/5 hover:bg-white/10 py-3 rounded-xl text-xs font-bold"
        >
          Preview
        </button>
      </div>

      {/* Status */}
      <select
        value={listing.status}
        onChange={(e) => handleStatusUpdate(e.target.value)}
        className="w-full appearance-none bg-[#1a1a22] text-white py-3 rounded-xl px-4 mb-3 border border-white/10 outline-none text-xs font-bold"
      >
        <option className="bg-[#1a1a22] text-white" value="available">
          Available
        </option>

        <option className="bg-[#1a1a22] text-white" value="sold">
          Sold
        </option>

        <option className="bg-[#1a1a22] text-white" value="rented">
          Rented
        </option>

        <option className="bg-[#1a1a22] text-white" value="hidden">
          Hidden
        </option>
      </select>

      {statusLoading && (
        <p className="text-xs text-primary mb-3">Updating status...</p>
      )}

      {/* Boost */}
      {!listing.is_featured && (
        <button
          onClick={() => setShowBoostModal(true)}
          className="w-full mb-3 bg-primary/20 border border-primary/40 text-primary hover:bg-primary hover:text-white transition-all py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5"
        >
          <span className="material-symbols-outlined text-sm">rocket_launch</span>
          Boost to Billboard (₹10/day)
        </button>
      )}

      {/* Delete */}
      <button
        onClick={handleDelete}
        disabled={deleteLoading}
        className="w-full bg-red-500/20 border border-red-500/30 py-3 rounded-xl text-red-400 font-semibold text-xs"
      >
        {deleteLoading ? "Deleting..." : "Delete Listing"}
      </button>

      {/* BOOST REQUEST MODAL */}
      {showBoostModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-6 z-50">
          <div className="glass-card max-w-md w-full p-6 rounded-3xl border border-white/10 bg-[#12111a] text-left space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-white/10">
              <h3 className="font-bold text-base flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">rocket_launch</span>
                Boost Listing Request
              </h3>
              <button onClick={() => setShowBoostModal(false)} className="text-white/60 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleSubmitBoost} className="space-y-4 text-xs">
              <div>
                <label className="block uppercase text-white/50 font-bold mb-1">Listing Title</label>
                <input
                  type="text"
                  value={listing.title}
                  disabled
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white/70 outline-none"
                />
              </div>

              <div>
                <label className="block uppercase text-white/50 font-bold mb-1">Boost Duration (Days)</label>
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={boostDays}
                  onChange={(e) => setBoostDays(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white outline-none focus:border-primary font-bold text-sm"
                  required
                />
              </div>

              <div className="p-4 rounded-2xl bg-primary/10 border border-primary/20 flex justify-between items-center">
                <div>
                  <span className="block text-[10px] text-white/60 uppercase font-bold">Daily Rate: ₹10 / day</span>
                  <span className="font-bold text-sm text-primary">Total Promotional Fee</span>
                </div>
                <span className="text-2xl font-bold text-cyan-400">₹{boostDays * 10}</span>
              </div>

              <div>
                <label className="block uppercase text-white/50 font-bold mb-1">Promotion Note to Admin</label>
                <textarea
                  placeholder="e.g. Featured campus textbook deal for midterm exams."
                  value={boostMessage}
                  onChange={(e) => setBoostMessage(e.target.value)}
                  rows={3}
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white outline-none focus:border-primary resize-none"
                />
              </div>

              <p className="text-[10px] text-white/40 leading-relaxed">
                * Approved listings are featured on the Student Hub Billboard across all universities.
              </p>

              <button
                type="submit"
                disabled={boostLoading}
                className="w-full bg-primary hover:bg-primary-container text-white py-3.5 rounded-xl font-bold text-xs transition-all shadow-lg"
              >
                {boostLoading ? "Submitting Request..." : `Submit Boost Request (₹${boostDays * 10})`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const MiniStat = ({ title, value }) => (
  <div className="bg-white/5 rounded-xl p-2 text-center">
    <p className="text-[10px] text-white/50">{title}</p>
    <h4 className="font-bold text-sm mt-1">{value}</h4>
  </div>
);

export default SellerListingCard;
