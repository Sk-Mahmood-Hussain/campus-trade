import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuthStore from "../store/authStore";
import ListingCard from "../components/ListingCard";
import BillboardCard from "../components/BillboardCard";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const Landing = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const [banners, setBanners] = useState([]);
  const [currentBannerIdx, setCurrentBannerIdx] = useState(0);
  const [featuredListings, setFeaturedListings] = useState([]);
  const [categories, setCategories] = useState([]);
  const [topSellers, setTopSellers] = useState([]);
  const [trending, setTrending] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch active banners, categories, featured, top sellers, and trending listings from MySQL
    const fetchLandingData = async () => {
      try {
        setLoading(true);
        const [bannerRes, catRes, featRes, sellerRes, trendRes] = await Promise.all([
          axios.get(`${API_URL}/api/banners`).catch(() => ({ data: [] })),
          axios.get(`${API_URL}/api/categories`).catch(() => ({ data: [] })),
          axios.get(`${API_URL}/api/listings?featured=true`).catch(() => ({ data: [] })),
          axios.get(`${API_URL}/api/users/top-sellers`).catch(() => ({ data: [] })),
          axios.get(`${API_URL}/api/listings?sort=popular&limit=4`).catch(() => ({ data: [] })),
        ]);

        setBanners(bannerRes.data || []);
        setCategories(catRes.data || []);
        setFeaturedListings(featRes.data || []);
        setTopSellers(sellerRes.data || []);
        setTrending(trendRes.data || []);
      } catch (err) {
        console.error("Landing data fetch error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchLandingData();
  }, []);

  // Banner carousel auto rotate
  useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentBannerIdx((prev) => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [banners]);

  const handleGetStarted = () => {
    if (user) {
      if (user.role === "admin") {
        navigate("/admin-dashboard");
      } else if (!user.university_id) {
        navigate("/profile-completion");
      } else {
        navigate("/dashboard");
      }
    } else {
      window.location.href = `${API_URL}/api/auth/google`;
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/explore?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate("/explore");
    }
  };

  const activeBanner = banners[currentBannerIdx];

  return (
    <div className="relative min-h-screen bg-[#0d0d14] text-white pt-24 pb-16">
      {/* Background decoration */}
      <div className="blob top-10 left-0 opacity-20"></div>
      <div className="blob top-[800px] right-0 opacity-20"></div>

      <div className="max-w-[1400px] mx-auto px-4 md:px-8 space-y-16 relative z-10">
        
        {/* Hero Section with Left Aligned Animated Billboard Card */}
        <section className="grid lg:grid-cols-12 gap-8 items-center pt-4">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 text-primary px-4 py-1.5 rounded-full text-xs font-semibold">
              <span className="material-symbols-outlined text-[16px]">verified_user</span>
              Verified Student Peer-to-Peer Marketplace
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight tracking-tight">
              Buy, Sell & Rent <br />
              <span className="bg-gradient-to-r from-primary via-cyan-400 to-primary bg-clip-text text-transparent">
                On Your Campus
              </span>
            </h1>

            <p className="text-sm md:text-base text-white/70 max-w-xl leading-relaxed">
              Connect directly with verified students at your university to exchange textbooks, electronics, dorm furniture, and course materials safely.
            </p>

            {/* Public Search Bar */}
            <form onSubmit={handleSearchSubmit} className="max-w-xl flex gap-2 p-2 rounded-2xl bg-black/40 border border-white/10 shadow-lg">
              <input
                type="text"
                placeholder="Search textbooks, laptops, dorm gear..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 bg-transparent px-4 py-3 text-sm outline-none text-white placeholder:text-white/40"
              />
              <button type="submit" className="bg-primary hover:bg-primary-container px-6 py-3 rounded-xl font-bold text-sm text-white transition-all">
                Search
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={handleGetStarted}
                className="bg-primary text-white font-bold text-sm px-8 py-3.5 rounded-xl neon-glow transition-all active:scale-95 flex items-center gap-2"
              >
                Join Your Campus
                <span className="material-symbols-outlined">arrow_forward</span>
              </button>
              <Link
                to="/explore"
                className="glass-card text-white font-bold text-sm px-8 py-3.5 rounded-xl hover:bg-white/10 transition-all flex items-center gap-2"
              >
                <span className="material-symbols-outlined">explore</span>
                Browse All Items
              </Link>
            </div>
          </div>

          {/* Left Aligned Floating Glass Billboard Card */}
          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            {featuredListings.length > 0 ? (
              <BillboardCard listing={featuredListings[0]} />
            ) : activeBanner ? (
              <div className="glass-card max-w-xl w-full p-8 rounded-[32px] border border-white/10 bg-gradient-to-br from-purple-950/50 via-purple-900/30 to-black/80 relative overflow-hidden shadow-2xl space-y-4">
                <span className="px-3 py-1 rounded-full bg-primary/30 border border-primary/40 text-primary text-xs font-bold uppercase tracking-wider inline-block">
                  Featured Announcement
                </span>
                <h2 className="text-2xl md:text-3xl font-bold text-white leading-tight">
                  {activeBanner.title}
                </h2>
                {activeBanner.subtitle && (
                  <p className="text-xs md:text-sm text-white/80 leading-relaxed">
                    {activeBanner.subtitle}
                  </p>
                )}
                <Link
                  to={activeBanner.cta_link || "/explore"}
                  className="inline-block bg-primary text-white font-bold text-xs px-6 py-3 rounded-xl neon-glow transition-all"
                >
                  {activeBanner.cta_text || "Explore Now"}
                </Link>
              </div>
            ) : null}
          </div>
        </section>

        {/* Popular Categories Section */}
        <section>
          <div className="flex justify-between items-center mb-8">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Popular Categories</h2>
              <p className="text-xs text-white/50 mt-1">Browse campus marketplace listings by category.</p>
            </div>
            <Link to="/explore" className="text-xs text-primary font-bold hover:underline">
              View All
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="glass-card p-6 rounded-2xl border border-white/10 h-24 animate-pulse" />
              ))}
            </div>
          ) : categories.length === 0 ? (
            <div className="glass-card p-8 rounded-2xl border border-white/10 text-center text-white/40 text-xs">
              No categories configured yet.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  onClick={() => navigate(`/explore?category_id=${cat.id}`)}
                  className="glass-card p-5 rounded-2xl border border-white/10 bg-white/5 hover:bg-white/10 cursor-pointer transition-all flex items-center gap-4 group"
                >
                  <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center text-primary group-hover:scale-110 transition-transform shrink-0">
                    <span className="material-symbols-outlined">{cat.icon || "category"}</span>
                  </div>
                  <div>
                    <h4 className="font-bold text-sm truncate text-white">{cat.name}</h4>
                    <p className="text-[11px] text-white/50">Marketplace</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Top Sellers Section (Smooth Horizontal Scrolling, Ranked by Sales & Rating) */}
        {topSellers.length > 0 && (
          <section>
            <div className="flex justify-between items-end mb-8">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Top Campus Sellers</h2>
                <p className="text-xs text-white/50 mt-1">Top rated student sellers based on verified sales & ratings.</p>
              </div>
            </div>

            <div className="flex gap-5 overflow-x-auto pb-4 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
              {topSellers.map((seller) => (
                <div
                  key={seller.id}
                  onClick={() => navigate(`/seller/${seller.id}`)}
                  className="glass-card min-w-[240px] p-5 rounded-3xl border border-white/10 bg-white/5 hover:bg-white/10 transition-all cursor-pointer flex flex-col items-center text-center group shrink-0"
                >
                  <div className="relative mb-3">
                    <img
                      src={seller.profile_photo || "/default-avatar.png"}
                      alt={seller.name}
                      className="w-16 h-16 rounded-full object-cover border-2 border-primary/40 group-hover:border-primary transition-colors"
                    />
                    {seller.is_verified ? (
                      <span className="material-symbols-outlined absolute -bottom-1 -right-1 text-cyan-400 bg-black rounded-full text-base p-0.5">
                        verified
                      </span>
                    ) : null}
                  </div>

                  <h4 className="font-bold text-sm text-white truncate max-w-[200px]">
                    {seller.name}
                  </h4>
                  <p className="text-[11px] text-white/50 truncate max-w-[200px] mb-3">
                    {seller.university_name || "Campus Student"}
                  </p>

                  <div className="flex items-center gap-3 text-xs border-t border-white/10 pt-3 w-full justify-center text-white/70">
                    <div className="flex items-center gap-1 text-yellow-400 font-bold">
                      <span>★</span>
                      <span className="text-white">{parseFloat(seller.rating || 5).toFixed(1)}</span>
                    </div>
                    <span>•</span>
                    <span className="text-cyan-400 font-semibold">{seller.sales_count || 0} Sold</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Featured Listings Section */}
        <section>
          <div className="flex justify-between items-end mb-8">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Featured Listings</h2>
              <p className="text-xs text-white/50 mt-1">Spotlighted campus listings backed by verified boost requests.</p>
            </div>
            <Link to="/explore?featured=true" className="text-xs text-primary font-bold hover:underline">
              View All Featured
            </Link>
          </div>

          {featuredListings.length === 0 ? (
            <div className="glass-card p-12 rounded-3xl border border-white/10 text-center text-white/40 text-sm">
              No featured listings currently active.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredListings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}
        </section>

        {/* Trending & Recommended Listings Section */}
        {trending.length > 0 && (
          <section>
            <div className="flex justify-between items-end mb-8">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Trending Items</h2>
                <p className="text-xs text-white/50 mt-1">Most viewed and active listings on campus today.</p>
              </div>
              <Link to="/explore?sort=popular" className="text-xs text-primary font-bold hover:underline">
                View All Trending
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {trending.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          </section>
        )}

        {/* Why CampusTrade (Security & Trust) */}
        <section className="space-y-6">
          <div className="text-center max-w-xl mx-auto">
            <h2 className="text-3xl font-bold">Why CampusTrade?</h2>
            <p className="text-xs text-white/60 mt-2">Built specifically for safer, verified campus transactions.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="glass-card p-8 rounded-3xl border border-white/10 bg-white/5 space-y-4 text-center flex flex-col items-center">
              <div className="w-14 h-14 rounded-2xl bg-primary/20 flex items-center justify-center text-primary">
                <span className="material-symbols-outlined text-3xl">lock_person</span>
              </div>
              <h3 className="text-lg font-bold">Institutional Auth</h3>
              <p className="text-xs text-white/70 leading-relaxed">
                Sign in with verified institutional credentials to eliminate fake profiles and anonymous buyers.
              </p>
            </div>

            <div className="glass-card p-8 rounded-3xl border border-white/10 bg-white/5 space-y-4 text-center flex flex-col items-center">
              <div className="w-14 h-14 rounded-2xl bg-cyan-500/20 flex items-center justify-center text-cyan-400">
                <span className="material-symbols-outlined text-3xl">badge</span>
              </div>
              <h3 className="text-lg font-bold">Student ID Verification</h3>
              <p className="text-xs text-white/70 leading-relaxed">
                Physical Student ID review unlocks full marketplace messaging and listing permissions.
              </p>
            </div>

            <div className="glass-card p-8 rounded-3xl border border-white/10 bg-white/5 space-y-4 text-center flex flex-col items-center">
              <div className="w-14 h-14 rounded-2xl bg-purple-500/20 flex items-center justify-center text-purple-400">
                <span className="material-symbols-outlined text-3xl">forum</span>
              </div>
              <h3 className="text-lg font-bold">In-App Chat & Safety</h3>
              <p className="text-xs text-white/70 leading-relaxed">
                Chat securely in real-time without disclosing private phone numbers or personal addresses.
              </p>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="glass-card p-12 rounded-3xl border border-primary/30 bg-gradient-to-r from-primary/30 via-purple-900/30 to-black/60 text-center space-y-6">
          <h2 className="text-3xl font-bold">Ready to Trade on Campus?</h2>
          <p className="text-xs text-white/70 max-w-lg mx-auto leading-relaxed">
            Join CampusTrade today to find budget textbook deals and sell your old dorm equipment safely.
          </p>
          <button
            onClick={handleGetStarted}
            className="bg-white text-black font-bold text-sm px-10 py-4 rounded-xl hover:bg-white/90 transition-all inline-flex items-center gap-2 shadow-lg hover:scale-105"
          >
            Get Started Now
            <span className="material-symbols-outlined">rocket_launch</span>
          </button>
        </section>

      </div>
    </div>
  );
};

export default Landing;
