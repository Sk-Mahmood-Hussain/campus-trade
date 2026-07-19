import React from "react";
import { useNavigate } from "react-router-dom";

const BillboardCard = ({ listing, className = "" }) => {
  const navigate = useNavigate();

  if (!listing) return null;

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
  } catch (err) {
    images = [];
  }

  const mainImage =
    images[0] ||
    "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?q=80&w=600";

  return (
    <div
      onClick={() => navigate(`/listings/${listing.id}`)}
      className={`glass-card max-w-xl w-full p-6 md:p-8 rounded-[32px] border border-primary/30 bg-gradient-to-br from-purple-950/60 via-black/80 to-purple-900/40 relative overflow-hidden shadow-[0_16px_48px_rgba(124,58,237,0.25)] hover:scale-[1.01] transition-all duration-300 cursor-pointer group ${className}`}
    >
      {/* Subtle background animated glow */}
      <div className="absolute -right-20 -top-20 w-64 h-64 bg-primary/20 rounded-full blur-3xl group-hover:bg-primary/30 transition-all duration-500"></div>

      <div className="relative z-10 flex flex-col md:flex-row gap-6 items-center">
        {/* Listing Image */}
        <div className="w-full md:w-48 h-48 md:h-44 rounded-2xl overflow-hidden shrink-0 relative border border-white/10 shadow-lg">
          <img
            src={mainImage}
            alt={listing.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-primary/90 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-wider">
            ★ Featured Listing
          </span>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-3 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 bg-cyan-400/10 px-2.5 py-0.5 rounded-full border border-cyan-400/20">
              {listing.category_name || "Campus Deal"}
            </span>
            <span className="text-[10px] text-white/50 font-semibold truncate">
              {listing.university_name || "Campus Marketplace"}
            </span>
          </div>

          <h3 className="font-bold text-xl md:text-2xl text-white truncate leading-tight group-hover:text-primary transition-colors">
            {listing.title}
          </h3>

          <p className="text-xs text-white/70 line-clamp-2 leading-relaxed">
            {listing.description}
          </p>

          <div className="pt-2 flex items-center justify-between">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-cyan-400">
                ₹{listing.price || listing.daily_rate || 0}
              </span>
              {listing.type === "rent" && (
                <span className="text-xs text-white/50">/day</span>
              )}
            </div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/listings/${listing.id}`);
              }}
              className="bg-primary hover:bg-primary-container text-white font-bold text-xs px-5 py-2.5 rounded-xl neon-glow transition-all flex items-center gap-1.5"
            >
              View Listing
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BillboardCard;
