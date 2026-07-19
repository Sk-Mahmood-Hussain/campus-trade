import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuthStore from "../store/authStore";
import ListingCard from "../components/ListingCard";
import BillboardCard from "../components/BillboardCard";
import VerificationPending from "../components/VerificationPending";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const StudentDashboard = () => {
  const { token, user } = useAuthStore();
  const navigate = useNavigate();

  const [banners, setBanners] = useState([]);
  const [featuredListings, setFeaturedListings] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [trending, setTrending] = useState([]);
  const [topSellers, setTopSellers] = useState([]);
  const [myListings, setMyListings] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);

  const isProfileIncomplete =
    !user?.university_id || !user?.roll_number || !user?.student_id_card;

  useEffect(() => {
    if (!token) return;

    const fetchStudentData = async () => {
      try {
        setLoading(true);
        const headers = { Authorization: `Bearer ${token}` };

        const [banRes, featRes, recRes, trendRes, sellerRes, myRes, wishRes, chatRes] =
          await Promise.all([
            axios.get(`${API_URL}/api/banners`).catch(() => ({ data: [] })),
            axios.get(`${API_URL}/api/listings?featured=true`).catch(() => ({ data: [] })),
            axios.get(`${API_URL}/api/listings/recommendations`).catch(() => ({ data: [] })),
            axios.get(`${API_URL}/api/listings?sort=popular&limit=4`).catch(() => ({ data: [] })),
            axios.get(`${API_URL}/api/users/top-sellers`).catch(() => ({ data: [] })),
            axios.get(`${API_URL}/api/users/my-listings`, { headers }).catch(() => ({ data: [] })),
            axios.get(`${API_URL}/api/wishlist`, { headers }).catch(() => ({ data: [] })),
            axios.get(`${API_URL}/api/chats`, { headers }).catch(() => ({ data: [] })),
          ]);

        setBanners(banRes.data || []);
        setFeaturedListings(featRes.data || []);
        setRecommendations(recRes.data || []);
        setTrending(trendRes.data || []);
        setTopSellers(sellerRes.data || []);
        setMyListings(myRes.data || []);
        setWishlist(wishRes.data || []);
        setChats(chatRes.data || []);
      } catch (err) {
        console.error("Student dashboard fetch error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchStudentData();
  }, [token]);

  if (isProfileIncomplete || !user?.is_verified) {
    return (
      <div className="min-h-screen bg-[#0d0d14] text-white pt-24 px-6 flex justify-center">
        <VerificationPending isProfileIncomplete={isProfileIncomplete} />
      </div>
    );
  }

  const activeBanner = banners[0];

  return (
    <div className="relative min-h-screen bg-[#0d0d14] text-white pt-20 pb-16 px-4 md:px-8">
      {/* Background Blobs */}
      <div className="blob top-10 left-0 opacity-20"></div>
      <div className="blob bottom-0 right-0 opacity-20"></div>

      <div className="max-w-[1600px] mx-auto relative z-10 space-y-10">
        {/* Welcome Header Banner */}
        <div className="glass-card p-8 rounded-3xl border border-white/10 bg-gradient-to-r from-purple-950/40 via-purple-900/20 to-black/60 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="px-3 py-1 rounded-full bg-primary/20 text-primary text-xs font-bold uppercase tracking-wider">
              {user.university_name || "Campus Member"}
            </span>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
              Welcome back, {user.name}!
            </h1>
            <p className="text-xs text-white/60">
              Manage your campus trades, active messages, and saved listings.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/create-listing")}
              className="bg-primary hover:bg-primary-container text-white font-bold text-xs px-6 py-3.5 rounded-xl neon-glow transition-all flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-sm">add</span>
              Post New Listing
            </button>
            <button
              onClick={() => navigate("/seller-dashboard")}
              className="glass-card bg-white/5 hover:bg-white/10 text-white font-bold text-xs px-6 py-3.5 rounded-xl border border-white/10 transition-all"
            >
              Seller Inventory
            </button>
          </div>
        </div>

        {/* Floating Glass Billboard Card for Featured Approved Listing */}
        {featuredListings.length > 0 ? (
          <BillboardCard listing={featuredListings[0]} />
        ) : activeBanner ? (
          <div className="glass-card rounded-3xl border border-white/10 bg-gradient-to-r from-cyan-950/40 via-purple-950/30 to-black/80 relative overflow-hidden flex flex-col md:flex-row items-center justify-between p-6 md:p-8 gap-6">
            <div className="space-y-3 max-w-2xl relative z-10">
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-500/40 text-cyan-400 text-[10px] font-bold uppercase tracking-wider">
                Campus Announcement
              </span>
              <h2 className="text-2xl md:text-3xl font-bold text-white leading-tight">
                {activeBanner.title}
              </h2>
              {activeBanner.subtitle && (
                <p className="text-xs md:text-sm text-white/70">
                  {activeBanner.subtitle}
                </p>
              )}
              <Link
                to={activeBanner.cta_link || "/explore"}
                className="inline-block bg-white text-black font-bold text-xs px-6 py-2.5 rounded-xl hover:bg-white/90 transition-all"
              >
                {activeBanner.cta_text || "Explore Now"}
              </Link>
            </div>
            {activeBanner.image_url && (
              <img
                src={activeBanner.image_url}
                alt=""
                className="w-full md:w-64 h-36 rounded-2xl object-cover border border-white/10 shrink-0"
              />
            )}
          </div>
        ) : null}

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          <div className="glass-card p-6 rounded-3xl border border-white/10 bg-white/5">
            <span className="text-xs uppercase text-white/50 font-bold block mb-1">My Active Listings</span>
            <h3 className="text-3xl font-bold text-primary">{myListings.length}</h3>
          </div>
          <div className="glass-card p-6 rounded-3xl border border-white/10 bg-white/5">
            <span className="text-xs uppercase text-white/50 font-bold block mb-1">Saved Wishlist</span>
            <h3 className="text-3xl font-bold text-cyan-400">{wishlist.length}</h3>
          </div>
          <div className="glass-card p-6 rounded-3xl border border-white/10 bg-white/5">
            <span className="text-xs uppercase text-white/50 font-bold block mb-1">Active Chats</span>
            <h3 className="text-3xl font-bold text-purple-400">{chats.length}</h3>
          </div>
          <div className="glass-card p-6 rounded-3xl border border-white/10 bg-white/5">
            <span className="text-xs uppercase text-white/50 font-bold block mb-1">Student Rating</span>
            <h3 className="text-3xl font-bold text-yellow-400">{parseFloat(user.rating || 5).toFixed(1)} ★</h3>
          </div>
        </div>

        {/* Trending on Campus Section */}
        <section className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-bold tracking-tight">Trending Items on Campus</h2>
            <Link to="/explore?sort=popular" className="text-xs text-primary font-bold hover:underline">
              View All
            </Link>
          </div>

          {trending.length === 0 ? (
            <div className="glass-card p-8 rounded-3xl border border-white/10 text-center text-white/40 text-xs">
              No trending listings found.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {trending.map((item) => (
                <ListingCard key={item.id} listing={item} />
              ))}
            </div>
          )}
        </section>

        {/* Top Verified Sellers Section */}
        {topSellers.length > 0 && (
          <section className="space-y-6">
            <h2 className="text-2xl font-bold tracking-tight">Top Campus Sellers</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {topSellers.slice(0, 3).map((seller) => (
                <div
                  key={seller.id}
                  className="glass-card p-5 rounded-3xl border border-white/10 bg-white/5 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={seller.profile_photo || "/default-avatar.png"}
                      alt=""
                      className="w-12 h-12 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <h4 className="font-bold text-sm truncate flex items-center gap-1">
                        {seller.name}
                        {seller.is_verified && (
                          <span className="material-symbols-outlined text-cyan-400 text-sm">verified</span>
                        )}
                      </h4>
                      <p className="text-xs text-white/50 truncate">
                        {seller.university_name || "Campus Member"} • {seller.total_listings} Items
                      </p>
                      <span className="text-[11px] text-yellow-400 font-bold">
                        ★ {parseFloat(seller.rating || 5).toFixed(1)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Content Layout: Recommendations & Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main: Recommendations */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold tracking-tight">Recommended For You</h2>
              <Link to="/explore" className="text-xs text-primary font-bold hover:underline">
                Explore All
              </Link>
            </div>

            {loading ? (
              <div className="grid sm:grid-cols-2 gap-6">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="glass-card p-4 rounded-3xl border border-white/10 h-72 animate-pulse" />
                ))}
              </div>
            ) : recommendations.length === 0 ? (
              <div className="glass-card p-12 rounded-3xl border border-white/10 text-center text-white/40 text-xs">
                No active recommended listings found right now.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-6">
                {recommendations.slice(0, 4).map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>
            )}
          </div>

          {/* Sidebar: Messages & Wishlist Quick Access */}
          <div className="space-y-8">
            <div className="glass-card p-6 rounded-3xl border border-white/10 bg-white/5 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-base flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-base">chat</span>
                  Recent Inbox
                </h3>
                <Link to="/chats" className="text-xs text-primary font-bold hover:underline">
                  Open Chat
                </Link>
              </div>

              {chats.length === 0 ? (
                <p className="text-xs text-white/40 py-4 text-center">No active chats.</p>
              ) : (
                <div className="space-y-3">
                  {chats.slice(0, 3).map((chat) => (
                    <div
                      key={chat.id}
                      onClick={() => navigate(`/chats?chatId=${chat.id}`)}
                      className="p-3 rounded-2xl bg-white/5 hover:bg-white/10 cursor-pointer transition-all flex items-center gap-3"
                    >
                      <img
                        src={chat.other_user_photo || "/default-avatar.png"}
                        alt=""
                        className="w-10 h-10 rounded-full object-cover shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <h4 className="font-bold text-xs truncate">{chat.other_user_name}</h4>
                        <p className="text-[11px] text-white/50 truncate">
                          {chat.last_message || "No messages"}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="glass-card p-6 rounded-3xl border border-white/10 bg-white/5 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-base flex items-center gap-2">
                  <span className="material-symbols-outlined text-cyan-400 text-base">favorite</span>
                  Wishlist ({wishlist.length})
                </h3>
                <Link to="/wishlist" className="text-xs text-primary font-bold hover:underline">
                  View All
                </Link>
              </div>

              {wishlist.length === 0 ? (
                <p className="text-xs text-white/40 py-4 text-center">Your wishlist is empty.</p>
              ) : (
                <div className="space-y-3">
                  {wishlist.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      onClick={() => navigate(`/listings/${item.id}`)}
                      className="p-3 rounded-2xl bg-white/5 hover:bg-white/10 cursor-pointer transition-all flex items-center justify-between gap-3"
                    >
                      <span className="font-semibold text-xs truncate max-w-[160px]">{item.title}</span>
                      <span className="text-xs font-bold text-cyan-400">₹{item.price}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default StudentDashboard;
