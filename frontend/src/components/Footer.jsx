import React from "react";
import { Link } from "react-router-dom";

const Footer = () => {
  return (
    <footer className="relative w-full mt-auto bg-[#0b0814] border-t border-white/10 overflow-hidden">
      {/* Glow background */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-20">
        <div className="absolute w-96 h-96 bg-primary blur-[140px] top-0 -left-20"></div>
        <div className="absolute w-96 h-96 bg-tertiary blur-[140px] bottom-0 right-0"></div>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-12 py-16">
        {/* TOP GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 border-b border-white/10 pb-14">

          {/* BRAND */}
          <div className="lg:col-span-2">
            <h2 className="text-3xl font-bold bg-gradient-to-r from-primary to-tertiary bg-clip-text text-transparent mb-5">
              CampusTrade
            </h2>

            <p className="text-sm text-on-surface-variant leading-relaxed max-w-md mb-6">
              Building the most trusted student-only marketplace ecosystem.
              Buy, sell, rent, and connect inside your verified university
              community. Safe, academic-first, and built for scale.
            </p>

            {/* Connect Admin */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
              <h4 className="font-semibold mb-2 text-white">
                Connect with Admin
              </h4>

              <p className="text-xs text-on-surface-variant mb-3 leading-relaxed">
                Need direct help, partnership, bug reporting, or campus onboarding?
                Reach out to the CampusTrade admin directly.
              </p>

              <button className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-container transition-all text-sm font-semibold">
                Contact Admin
              </button>
            </div>
          </div>

          {/* MARKETPLACE */}
          <div>
            <h4 className="text-xs uppercase tracking-widest text-tertiary mb-5 font-bold">
              Marketplace
            </h4>

            <ul className="space-y-3 text-sm">
              <li>
                <Link
                  to="/explore"
                  className="text-on-surface-variant hover:text-primary transition-colors"
                >
                  Browse Listings
                </Link>
              </li>

              <li>
                <Link
                  to="/explore?type=sell"
                  className="text-on-surface-variant hover:text-primary transition-colors"
                >
                  Buy Products
                </Link>
              </li>

              <li>
                <Link
                  to="/explore?type=rent"
                  className="text-on-surface-variant hover:text-primary transition-colors"
                >
                  Rent Products
                </Link>
              </li>

              <li>
                <Link
                  to="/seller-dashboard"
                  className="text-on-surface-variant hover:text-primary transition-colors"
                >
                  Sell Item
                </Link>
              </li>

              <li>
                <Link
                  to="/wishlist"
                  className="text-on-surface-variant hover:text-primary transition-colors"
                >
                  Wishlist
                </Link>
              </li>
            </ul>
          </div>

          {/* QUICK LINKS */}
          <div>
            <h4 className="text-xs uppercase tracking-widest text-tertiary mb-5 font-bold">
              Quick Links
            </h4>

            <ul className="space-y-3 text-sm">
              <li>
                <Link
                  to="/profile"
                  className="text-on-surface-variant hover:text-primary transition-colors"
                >
                  Profile
                </Link>
              </li>

              <li>
                <Link
                  to="/support"
                  className="text-on-surface-variant hover:text-primary transition-colors"
                >
                  Help Center
                </Link>
              </li>

              <li>
                <Link
                  to="/chats"
                  className="text-on-surface-variant hover:text-primary transition-colors"
                >
                  Messages
                </Link>
              </li>

              <li>
                <Link
                  to="/support"
                  className="text-on-surface-variant hover:text-primary transition-colors"
                >
                  Report Scam
                </Link>
              </li>

              <li>
                <Link
                  to="/profile"
                  className="text-on-surface-variant hover:text-primary transition-colors"
                >
                  Verification
                </Link>
              </li>
            </ul>
          </div>

          {/* SOCIAL */}
          <div>
            <h4 className="text-xs uppercase tracking-widest text-tertiary mb-5 font-bold">
              Connect
            </h4>

            <div className="space-y-4 text-sm">

              <a
                href="https://www.linkedin.com/in/hussain04/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 text-on-surface-variant hover:text-primary transition-colors"
              >
                <span className="material-symbols-outlined">
                  business_center
                </span>
                LinkedIn
              </a>

              <a
                href="#"
                className="flex items-center gap-3 text-on-surface-variant hover:text-primary transition-colors"
              >
                <span className="material-symbols-outlined">
                  photo_camera
                </span>
                Instagram
              </a>

              <a
                href="#"
                className="flex items-center gap-3 text-on-surface-variant hover:text-primary transition-colors"
              >
                <span className="material-symbols-outlined">
                  code
                </span>
                GitHub
              </a>

              <a
                href="mailto:admin@campustrade.com"
                className="flex items-center gap-3 text-on-surface-variant hover:text-primary transition-colors"
              >
                <span className="material-symbols-outlined">
                  mail
                </span>
                Email Admin
              </a>
            </div>
          </div>
        </div>

        {/* NEWSLETTER */}
        <div className="py-10 border-b border-white/10 flex flex-col lg:flex-row justify-between items-center gap-6">
          <div>
            <h3 className="font-bold text-lg mb-2">
              Stay updated
            </h3>

            <p className="text-sm text-on-surface-variant">
              Get marketplace updates, new features, and campus announcements.
            </p>
          </div>

          <div className="flex w-full lg:w-auto gap-3">
            <input
              type="email"
              placeholder="Enter your email"
              className="flex-1 lg:w-80 px-4 py-3 rounded-xl bg-white/5 border border-white/10 outline-none"
            />

            <button className="px-6 py-3 rounded-xl bg-primary font-semibold hover:bg-primary-container transition-all">
              Join
            </button>
          </div>
        </div>

        {/* BOTTOM */}
        <div className="pt-8 flex flex-col md:flex-row justify-between items-center gap-5">
          <p className="text-xs text-on-surface-variant text-center md:text-left">
            © 2026 CampusTrade. Built for students. Powered by trust.
          </p>

          <div className="flex flex-wrap justify-center gap-5 text-xs text-on-surface-variant">
            <Link to="/terms" className="hover:text-primary transition-colors">
              Terms
            </Link>

            <Link
              to="/privacy"
              className="hover:text-primary transition-colors"
            >
              Privacy
            </Link>

            <Link
              to="/support"
              className="hover:text-primary transition-colors"
            >
              Support
            </Link>

            <Link
              to="/about"
              className="hover:text-primary transition-colors"
            >
              About
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;