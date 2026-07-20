import React from "react";
import { Link } from "react-router-dom";

const AdminBroadcastCard = ({ banner }) => {
  if (banner) {
    return (
      <div className="glass-card h-full p-6 md:p-8 rounded-3xl border border-cyan-500/30 bg-gradient-to-br from-cyan-950/60 via-purple-950/40 to-black/90 relative overflow-hidden flex flex-col justify-between shadow-2xl group">
        <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 rounded-full blur-2xl pointer-events-none"></div>

        <div className="space-y-4 relative z-10">
          <div className="flex items-center justify-between">
            <span className="px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-500/40 text-cyan-400 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
              Admin Broadcast
            </span>
            <span className="text-[10px] text-white/40 uppercase font-semibold">Official Announcement</span>
          </div>

          <h3 className="text-xl md:text-2xl font-bold text-white leading-snug group-hover:text-cyan-300 transition-colors">
            {banner.title}
          </h3>

          {banner.subtitle && (
            <p className="text-xs md:text-sm text-white/70 leading-relaxed line-clamp-3">
              {banner.subtitle}
            </p>
          )}
        </div>

        <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between relative z-10 gap-4">
          <Link
            to={banner.cta_link || "/explore"}
            className="bg-white hover:bg-white/90 text-black font-bold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md inline-flex items-center gap-1.5"
          >
            {banner.cta_text || "Explore Now"}
            <span className="material-symbols-outlined text-sm">arrow_forward</span>
          </Link>

          {banner.image_url && (
            <img
              src={banner.image_url}
              alt=""
              className="w-16 h-16 rounded-xl object-cover border border-white/20 shrink-0 shadow-md"
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card h-full p-6 md:p-8 rounded-3xl border border-primary/30 bg-gradient-to-br from-purple-950/60 via-purple-900/30 to-black/90 relative overflow-hidden flex flex-col justify-between shadow-2xl">
      <div className="space-y-4 relative z-10">
        <div className="flex items-center justify-between">
          <span className="px-3 py-1 rounded-full bg-primary/20 border border-primary/40 text-primary text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
            Campus Safety Hub
          </span>
          <span className="text-[10px] text-white/40 uppercase font-semibold">Verification Active</span>
        </div>

        <h3 className="text-xl md:text-2xl font-bold text-white leading-snug">
          Trade Safely with Verified Campus Members
        </h3>

        <p className="text-xs md:text-sm text-white/70 leading-relaxed">
          Always inspect items in public campus zones like libraries or student centers before completing payment.
        </p>
      </div>

      <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between relative z-10">
        <Link
          to="/support"
          className="bg-primary/20 hover:bg-primary text-white font-bold text-xs px-5 py-2.5 rounded-xl border border-primary/40 transition-all inline-flex items-center gap-1.5"
        >
          <span className="material-symbols-outlined text-sm">shield</span>
          Safety Guidelines
        </Link>
      </div>
    </div>
  );
};

export default AdminBroadcastCard;
