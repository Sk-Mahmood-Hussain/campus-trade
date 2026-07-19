import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import ListingCard from "../components/ListingCard";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const SellerProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [seller, setSeller] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchSellerProfile = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`${API_URL}/api/users/seller/${id}`);
        setSeller(res.data);
      } catch (err) {
        console.error("Seller profile error:", err);
        setError("Seller profile not found or unavailable.");
      } finally {
        setLoading(false);
      }
    };

    fetchSellerProfile();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0d0d14] text-white pt-24 px-6 flex justify-center items-center">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error || !seller) {
    return (
      <div className="min-h-screen bg-[#0d0d14] text-white pt-24 px-6 flex flex-col justify-center items-center space-y-4">
        <span className="material-symbols-outlined text-6xl text-white/30">account_circle</span>
        <h2 className="text-xl font-bold">{error || "Seller profile not found"}</h2>
        <button
          onClick={() => navigate("/explore")}
          className="bg-primary px-6 py-2.5 rounded-xl font-bold text-xs"
        >
          Return to Marketplace
        </button>
      </div>
    );
  }

  const memberDate = seller.member_since
    ? new Date(seller.member_since).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
      })
    : "Verified Member";

  return (
    <div className="relative min-h-screen bg-[#0d0d14] text-white pt-24 pb-16 px-4 md:px-8">
      {/* Background Blobs */}
      <div className="blob top-10 left-0 opacity-20"></div>
      <div className="blob bottom-0 right-0 opacity-20"></div>

      <div className="max-w-[1400px] mx-auto relative z-10 space-y-10">
        
        {/* Seller Header Card */}
        <div className="glass-card p-6 md:p-10 rounded-[36px] border border-white/10 bg-gradient-to-r from-purple-950/40 via-purple-900/20 to-black/80 flex flex-col md:flex-row items-center md:items-start gap-8 relative overflow-hidden">
          {/* Avatar */}
          <div className="relative shrink-0">
            <img
              src={seller.profile_photo || "/default-avatar.png"}
              alt={seller.name}
              className="w-28 h-28 md:w-36 md:h-36 rounded-full object-cover border-4 border-primary/40 shadow-2xl"
            />
            {seller.is_verified && (
              <span
                className="material-symbols-outlined absolute bottom-1 right-1 text-cyan-400 bg-black rounded-full text-2xl p-1 shadow-lg"
                title="Verified Student ID"
              >
                verified
              </span>
            )}
          </div>

          {/* Details */}
          <div className="flex-1 text-center md:text-left space-y-4">
            <div>
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-1">
                <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
                  {seller.name}
                </h1>
                {seller.is_verified && (
                  <span className="px-3 py-1 rounded-full bg-cyan-400/10 border border-cyan-400/30 text-cyan-400 text-xs font-bold uppercase tracking-wider">
                    Verified Student
                  </span>
                )}
              </div>
              <p className="text-sm text-white/60 font-medium">
                🎓 {seller.university_name || "Campus Student"}
                {seller.department ? ` • ${seller.department}` : ""}
              </p>
            </div>

            {/* Stats Row */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-6 text-xs border-t border-white/10 pt-4">
              <div className="flex items-center gap-1.5 text-yellow-400">
                <span className="material-symbols-outlined text-lg">star</span>
                <span className="font-bold text-sm text-white">
                  {parseFloat(seller.rating || 5).toFixed(1)} / 5.0
                </span>
                <span className="text-white/40">({seller.reviews?.length || 0} reviews)</span>
              </div>

              <div className="flex items-center gap-1.5 text-cyan-400 font-semibold">
                <span className="material-symbols-outlined text-lg">shopping_bag</span>
                <span>{seller.completedSales || 0} Completed Sales</span>
              </div>

              <div className="flex items-center gap-1.5 text-purple-400 font-semibold">
                <span className="material-symbols-outlined text-lg">storefront</span>
                <span>{seller.totalListings || 0} Total Listings</span>
              </div>

              <div className="flex items-center gap-1.5 text-white/50">
                <span className="material-symbols-outlined text-lg">calendar_month</span>
                <span>Member since {memberDate}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Active Listings Section */}
        <section className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-bold tracking-tight">
              Active Listings ({seller.activeListings?.length || 0})
            </h2>
          </div>

          {!seller.activeListings || seller.activeListings.length === 0 ? (
            <div className="glass-card p-16 rounded-3xl border border-white/10 text-center max-w-xl mx-auto">
              <span className="material-symbols-outlined text-5xl text-white/30 mb-3">inventory_2</span>
              <h3 className="text-lg font-bold mb-1">No Active Listings</h3>
              <p className="text-xs text-white/50">This seller currently has no available marketplace items.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {seller.activeListings.map((listing) => (
                <ListingCard
                  key={listing.id}
                  listing={{
                    ...listing,
                    seller_name: seller.name,
                    seller_photo: seller.profile_photo,
                    seller_is_verified: seller.is_verified,
                    seller_rating: seller.rating,
                  }}
                />
              ))}
            </div>
          )}
        </section>

        {/* Reviews Section */}
        {seller.reviews && seller.reviews.length > 0 && (
          <section className="space-y-6">
            <h2 className="text-2xl font-bold tracking-tight">Student Reviews</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {seller.reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="glass-card p-5 rounded-2xl border border-white/10 bg-white/5 space-y-2"
                >
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <img
                        src={rev.buyer_photo || "/default-avatar.png"}
                        alt=""
                        className="w-8 h-8 rounded-full object-cover"
                      />
                      <span className="font-bold text-xs text-white">{rev.buyer_name}</span>
                    </div>
                    <div className="flex items-center text-yellow-400 text-xs font-bold">
                      <span>★ {rev.rating}</span>
                    </div>
                  </div>
                  {rev.review && <p className="text-xs text-white/70 italic">"{rev.review}"</p>}
                  <span className="text-[10px] text-white/40 block">
                    {new Date(rev.created_at).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

      </div>
    </div>
  );
};

export default SellerProfile;
