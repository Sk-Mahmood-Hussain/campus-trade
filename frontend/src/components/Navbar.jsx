import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import useAuthStore from "../store/authStore";
import useSocketStore from "../store/socketStore";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const Navbar = () => {
  const { user, token, logout } = useAuthStore();
  const {
    socket,
    notifications,
    setNotifications,
    addNotification,
  } = useSocketStore();

  const navigate = useNavigate();
  const location = useLocation();

  const [searchVal, setSearchVal] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const profileRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    if (!token) return;

    axios
      .get(`${API_URL}/api/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setNotifications(res.data || []);
      })
      .catch(console.error);
  }, [token]);

  useEffect(() => {
    if (!socket) return;

    socket.on("notification", (newNotif) => {
      addNotification(newNotif);
    });

    return () => {
      socket.off("notification");
    };
  }, [socket]);

  useEffect(() => {
    const closeMenus = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };

    document.addEventListener("mousedown", closeMenus);
    return () => {
      document.removeEventListener("mousedown", closeMenus);
    };
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchVal.trim()) return;
    navigate(`/explore?search=${encodeURIComponent(searchVal)}`);
    setMobileDrawerOpen(false);
  };

  const handleMarkAllRead = async () => {
    try {
      await axios.put(
        `${API_URL}/api/notifications/read-all`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setNotifications(
        notifications.map((n) => ({ ...n, is_read: 1 }))
      );
    } catch (error) {
      console.error(error);
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const navLink = (path, label, onClick) => (
    <Link
      to={path}
      onClick={onClick}
      className={`relative text-xs font-semibold tracking-wide transition-all ${
        location.pathname === path
          ? "text-white font-bold drop-shadow-sm"
          : "text-white/70 hover:text-white"
      }`}
    >
      {label}
      {location.pathname === path && (
        <span className="absolute left-0 -bottom-1 h-[2px] w-full bg-cyan-400 rounded-full shadow-[0_0_8px_#22d3ee]"></span>
      )}
    </Link>
  );

  return (
    <>
      {/* Compact Navbar: Height h-16 (64px) */}
      <nav className="fixed top-0 left-0 w-full z-40 h-16 border-b border-white/10 bg-black/40 backdrop-blur-xl">
        <div className="max-w-[1600px] mx-auto h-full px-4 md:px-8 flex items-center justify-between">
          
          {/* LEFT: Compact Logo & Links */}
          <div className="flex items-center gap-6 md:gap-8">
            <Link
              to={token ? (user?.role === "admin" ? "/admin-dashboard" : "/dashboard") : "/"}
              className="text-xl md:text-2xl font-bold bg-gradient-to-r from-primary via-cyan-400 to-tertiary bg-clip-text text-transparent tracking-tight"
            >
              CampusTrade
            </Link>

            <div className="hidden lg:flex items-center gap-5">
              {!token && (
                <>
                  {navLink("/", "Home")}
                  {navLink("/explore", "Explore")}
                </>
              )}

              {token && user?.role === "admin" && (
                <>
                  {navLink("/admin-dashboard", "Command Center")}
                  {navLink("/explore", "Explore Marketplace")}
                  {navLink("/support", "Support Queue")}
                </>
              )}

              {token && user?.role !== "admin" && (
                <>
                  {navLink("/dashboard", "Dashboard")}
                  {navLink("/explore", "Explore Marketplace")}
                  {user?.is_verified && navLink("/seller-dashboard", "Seller Inventory")}
                  {user?.is_verified && navLink("/chats", "Messages")}
                  {navLink("/wishlist", "Wishlist")}
                  {navLink("/support", "Support")}
                </>
              )}
            </div>
          </div>

          {/* CENTER: Compact Search Input */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:flex w-[280px] lg:w-[320px] bg-white/5 border border-white/10 rounded-full px-3.5 py-1.5 items-center gap-2 focus-within:border-primary transition-all"
          >
            <span className="material-symbols-outlined text-sm text-white/40">search</span>
            <input
              type="text"
              value={searchVal}
              onChange={(e) => setSearchVal(e.target.value)}
              placeholder="Search textbooks, tech..."
              className="bg-transparent outline-none w-full text-xs text-white placeholder:text-white/40"
            />
          </form>

          {/* RIGHT: Notifications & Profile Avatar */}
          <div className="flex items-center gap-2.5">
            {/* Campus Badge */}
            {user?.university_name && (
              <div className="hidden xl:flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-[11px] font-semibold">
                <span className="material-symbols-outlined text-xs">school</span>
                <span className="truncate max-w-[140px]">{user.university_name}</span>
              </div>
            )}

            {/* Notifications Dropdown */}
            {token && (
              <div className="relative" ref={notifRef}>
                <button
                  onClick={() => {
                    setNotifOpen(!notifOpen);
                    setDropdownOpen(false);
                  }}
                  className="relative p-1.5 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-all flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-xl">notifications</span>
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 text-[9px] rounded-full bg-red-500 font-bold text-white flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-3 w-80 rounded-2xl bg-[#14101f] border border-white/10 shadow-2xl overflow-hidden z-50">
                    <div className="flex justify-between p-4 border-b border-white/10 items-center">
                      <h4 className="font-bold text-xs">Notifications</h4>
                      <button onClick={handleMarkAllRead} className="text-[11px] text-primary font-bold hover:underline">
                        Mark all read
                      </button>
                    </div>

                    <div className="max-h-[300px] overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="p-6 text-center text-xs text-white/40">
                          No notifications yet.
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`p-3.5 border-b border-white/5 text-xs ${
                              !n.is_read ? "bg-primary/10" : ""
                            }`}
                          >
                            <p className="text-white/80 leading-relaxed">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* User Profile Avatar Dropdown */}
            {token && user ? (
              <div className="relative" ref={profileRef}>
                <button
                  onClick={() => {
                    setDropdownOpen(!dropdownOpen);
                    setNotifOpen(false);
                  }}
                  className="w-9 h-9 rounded-full overflow-hidden border-2 border-primary focus:outline-none flex items-center justify-center"
                >
                  {user.profile_photo ? (
                    <img src={user.profile_photo} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-white/10 text-white flex items-center justify-center">
                      <span className="material-symbols-outlined text-xs">person</span>
                    </div>
                  )}
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 mt-3 w-56 rounded-2xl bg-[#14101f] border border-white/10 shadow-2xl overflow-hidden z-50">
                    <div className="p-4 border-b border-white/10">
                      <h4 className="font-bold text-xs truncate">{user.name}</h4>
                      <p className="text-[11px] text-white/50 truncate">{user.email}</p>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded text-[9px] font-bold uppercase bg-primary/20 text-primary">
                        {user.role}
                      </span>
                    </div>

                    <Link to="/profile" onClick={() => setDropdownOpen(false)} className="block px-4 py-2.5 text-xs font-semibold text-white/80 hover:bg-white/5">
                      My Profile
                    </Link>

                    {user.role === "admin" ? (
                      <Link to="/admin-dashboard" onClick={() => setDropdownOpen(false)} className="block px-4 py-2.5 text-xs font-semibold text-primary hover:bg-white/5">
                        Admin Command Center
                      </Link>
                    ) : (
                      <>
                        <Link to="/dashboard" onClick={() => setDropdownOpen(false)} className="block px-4 py-2.5 text-xs font-semibold text-white/80 hover:bg-white/5">
                          Student Dashboard
                        </Link>
                        <Link to="/seller-dashboard" onClick={() => setDropdownOpen(false)} className="block px-4 py-2.5 text-xs font-semibold text-white/80 hover:bg-white/5">
                          Seller Inventory
                        </Link>
                      </>
                    )}

                    <Link to="/support" onClick={() => setDropdownOpen(false)} className="block px-4 py-2.5 text-xs font-semibold text-white/80 hover:bg-white/5">
                      Support Center
                    </Link>

                    <button
                      onClick={() => {
                        logout();
                        navigate("/");
                      }}
                      className="w-full text-left px-4 py-2.5 text-xs font-semibold border-t border-white/10 text-red-400 hover:bg-white/5"
                    >
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <a
                href={`${API_URL}/api/auth/google`}
                className="bg-primary hover:bg-primary-container text-white px-4 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm"
              >
                Sign In
              </a>
            )}

            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden p-1.5 rounded-lg hover:bg-white/10 text-white/80 transition-all"
            >
              <span className="material-symbols-outlined text-xl">menu</span>
            </button>
          </div>
        </div>
      </nav>

      {/* ANIMATED TABLET/MOBILE SLIDE-OVER DRAWER */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          {/* Backdrop Blur Overlay */}
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-300"
            onClick={() => setMobileDrawerOpen(false)}
          />

          {/* Drawer Panel */}
          <div className="relative w-80 max-w-[85vw] bg-[#12101d] border-l border-white/10 h-full p-6 flex flex-col justify-between z-10 shadow-2xl animate-in slide-in-from-right duration-300">
            <div className="space-y-6">
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <span className="font-bold text-lg text-white">Navigation Menu</span>
                <button
                  onClick={() => setMobileDrawerOpen(false)}
                  className="p-1 rounded-lg text-white/60 hover:text-white hover:bg-white/10"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              {/* Mobile Search */}
              <form onSubmit={handleSearchSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={searchVal}
                  onChange={(e) => setSearchVal(e.target.value)}
                  placeholder="Search marketplace..."
                  className="w-full bg-white/5 border border-white/10 p-3 rounded-xl text-xs text-white outline-none focus:border-primary"
                />
              </form>

              {/* Mobile Nav Links */}
              <div className="flex flex-col gap-4 text-sm font-semibold">
                {!token && (
                  <>
                    {navLink("/", "Landing", () => setMobileDrawerOpen(false))}
                    {navLink("/explore", "Explore Marketplace", () => setMobileDrawerOpen(false))}
                  </>
                )}

                {token && user?.role === "admin" && (
                  <>
                    {navLink("/admin-dashboard", "Admin Command Center", () => setMobileDrawerOpen(false))}
                    {navLink("/explore", "Explore Marketplace", () => setMobileDrawerOpen(false))}
                    {navLink("/support", "Support Queue", () => setMobileDrawerOpen(false))}
                  </>
                )}

                {token && user?.role !== "admin" && (
                  <>
                    {navLink("/dashboard", "Student Dashboard", () => setMobileDrawerOpen(false))}
                    {navLink("/explore", "Explore Marketplace", () => setMobileDrawerOpen(false))}
                    {user?.is_verified && navLink("/seller-dashboard", "Seller Inventory", () => setMobileDrawerOpen(false))}
                    {user?.is_verified && navLink("/chats", "Messages Inbox", () => setMobileDrawerOpen(false))}
                    {navLink("/wishlist", "Wishlist", () => setMobileDrawerOpen(false))}
                    {navLink("/support", "Support Center", () => setMobileDrawerOpen(false))}
                    {navLink("/profile", "My Profile", () => setMobileDrawerOpen(false))}
                  </>
                )}
              </div>
            </div>

            {/* Drawer Footer */}
            {token ? (
              <button
                onClick={() => {
                  setMobileDrawerOpen(false);
                  logout();
                  navigate("/");
                }}
                className="w-full py-3 rounded-xl bg-red-500/20 text-red-400 border border-red-500/30 text-xs font-bold"
              >
                Sign Out
              </button>
            ) : (
              <a
                href={`${API_URL}/api/auth/google`}
                className="w-full py-3 text-center rounded-xl bg-primary text-white text-xs font-bold shadow-md"
              >
                Sign In with Google
              </a>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;