import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

const BillboardCard = ({ listings = [], listing, className = "" }) => {
  const navigate = useNavigate();

  // Normalize single listing vs list of listings
  let activeListings = Array.isArray(listings) && listings.length > 0
    ? listings
    : listing ? [listing] : [];

  // Auto-expire filter
  const now = new Date();
  activeListings = activeListings.filter((item) => {
    if (!item) return false;
    if (item.boost_end_date) {
      return new Date(item.boost_end_date) > now;
    }
    return true;
  });

  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (currentIndex >= activeListings.length && activeListings.length > 0) {
      setCurrentIndex(0);
    }
  }, [activeListings.length, currentIndex]);

  useEffect(() => {
    if (activeListings.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % activeListings.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [activeListings.length]);

  if (activeListings.length === 0) return null;

  const currentListing = activeListings[currentIndex] || activeListings[0];

  let images = [];
  try {
    if (typeof currentListing.images === "string") {
      images = currentListing.images.startsWith("[")
        ? JSON.parse(currentListing.images)
        : [currentListing.images];
    } else if (Array.isArray(currentListing.images)) {
      images = currentListing.images;
    }
  } catch (err) {
    images = [];
  }

  const mainImage =
    images[0] ||
    "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?q=80&w=600";

  return (
    <div
      onClick={() => navigate(`/listings/${currentListing.id}`)}
      className={`glass-card w-full h-full p-6 md:p-8 rounded-[32px] border border-primary/30 bg-gradient-to-br from-purple-950/60 via-black/80 to-purple-900/40 relative overflow-hidden shadow-[0_16px_48px_rgba(124,58,237,0.25)] hover:scale-[1.01] transition-all duration-500 cursor-pointer group flex flex-col justify-between ${className}`}
    >
      {/* Subtle background animated glow */}
      <div className="absolute -right-20 -top-20 w-64 h-64 bg-primary/20 rounded-full blur-3xl group-hover:bg-primary/30 transition-all duration-500"></div>

      <div className="flex items-center justify-between mb-4 relative z-10">
        <span className="px-3 py-1 rounded-full bg-primary/90 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-md">
          <span className="material-symbols-outlined text-xs">rocket_launch</span>
          Featured Billboard
        </span>

        {activeListings.length > 1 && (
          <div className="flex items-center gap-1.5">
            {activeListings.map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === currentIndex ? "w-6 bg-cyan-400" : "w-1.5 bg-white/30"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      <div className="relative z-10 flex flex-col sm:flex-row gap-6 items-center flex-1">
        {/* Listing Image */}
        <div className="w-full sm:w-44 h-44 rounded-2xl overflow-hidden shrink-0 relative border border-white/10 shadow-lg">
          <img
            src={mainImage}
            alt={currentListing.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </div>

        {/* Content */}
        <div className="flex-1 space-y-3 min-w-0 flex flex-col justify-between h-full">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 bg-cyan-400/10 px-2.5 py-0.5 rounded-full border border-cyan-400/20">
                {currentListing.category_name || "Campus Deal"}
              </span>
              <span className="text-[10px] text-white/50 font-semibold truncate">
                {currentListing.university_name || "Campus Marketplace"}
              </span>
            </div>

            <h3 className="font-bold text-xl md:text-2xl text-white truncate leading-tight group-hover:text-primary transition-colors">
              {currentListing.title}
            </h3>

            <p className="text-xs text-white/70 line-clamp-2 leading-relaxed mt-2">
              {currentListing.description}
            </p>
          </div>

          <div className="pt-2 flex items-center justify-between mt-auto">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-cyan-400">
                ₹{currentListing.price || currentListing.daily_rate || 0}
              </span>
              {currentListing.type === "rent" && (
                <span className="text-xs text-white/50">/day</span>
              )}
            </div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/listings/${currentListing.id}`);
              }}
              className="bg-primary hover:bg-primary-container text-white font-bold text-xs px-5 py-2.5 rounded-xl neon-glow transition-all flex items-center gap-1.5"
            >
              View Detail
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BillboardCard;
