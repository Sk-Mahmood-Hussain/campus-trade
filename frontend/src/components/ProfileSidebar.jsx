import React from "react";
import { Link } from "react-router-dom";

const ProfileSidebar = ({ sidebarOpen, setSidebarOpen }) => {
  const links = [
    ["Seller Dashboard", "/seller-dashboard"],
    ["Student Hub", "/dashboard"],
    ["My Wishlist", "/wishlist"],
    ["Messages", "/chats"],
    ["Support Center", "/support"],
    ["Edit Profile", "/profile"],
  ];

  return (
    <>
      {/* Overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed top-0 left-0 h-screen w-[250px]
          bg-black border-r border-white/10
          z-50 transition-transform duration-300
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0
        `}
      >
        {/* Header */}
        <div className="p-6 flex justify-between items-center border-b border-white/10">
          <div>
            <h2 className="text-lg font-bold text-white">Student Hub</h2>
            <p className="text-xs text-white/50 mt-1">
              Verified Member
            </p>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-white text-xl"
          >
            ✕
          </button>
        </div>

        {/* Links */}
        <div className="p-4 space-y-3">
          {links.map((link, index) => (
            <Link
              key={index}
              to={link[1]}
              onClick={() => setSidebarOpen(false)}
              className="block px-4 py-3 rounded-xl bg-white/5 hover:bg-primary/20 transition"
            >
              {link[0]}
            </Link>
          ))}

          <Link
            to="/create-listing"
            className="block mt-6 text-center px-4 py-3 rounded-xl bg-primary font-semibold"
          >
            + Post Listing
          </Link>
        </div>
      </aside>
    </>
  );
};

export default ProfileSidebar;