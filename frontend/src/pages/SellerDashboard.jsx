import React, { useEffect, useState } from "react";
import useAuthStore from "../store/authStore";
import SellerListingCard from "../components/SellerListingCard";
import VerificationPending from "../components/VerificationPending";
import axios from "axios";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  Tooltip,
} from "recharts";
import { useNavigate } from "react-router-dom";

const SellerDashboard = () => {
  const { token, user } = useAuthStore();
  const navigate = useNavigate();

  const [listings, setListings] = useState([]);
  const [stats, setStats] = useState({});
  const [chats, setChats] = useState([]);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      const [listingRes, statsRes, chatRes] = await Promise.all([
        axios.get(`${import.meta.env.VITE_API_URL}/api/users/my-listings`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get(`${import.meta.env.VITE_API_URL}/api/users/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get(`${import.meta.env.VITE_API_URL}/api/chats`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      setListings(listingRes.data);
      setStats(statsRes.data);
      setChats(chatRes.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchDashboardData();
  }, [token]);

  const isProfileIncomplete =
    !user?.university_id || !user?.roll_number || !user?.student_id_card;

  if (isProfileIncomplete || !user?.is_verified) {
    return <VerificationPending isProfileIncomplete={isProfileIncomplete} />;
  }

  const soldListings = listings.filter((x) => x.status === "sold");
  const rentedListings = listings.filter((x) => x.status === "rented");
  const activeListings = listings.filter((x) => x.status === "available");

  const totalRevenue =
    Number(stats.totalEarnings || 0) + Number(stats.totalRentIncome || 0);

  const analyticsData = [
    { name: "Views", value: stats.totalViews || 0 },
    { name: "Chats", value: stats.totalChats || 0 },
    { name: "Wishlist", value: stats.totalWishlist || 0 },
    { name: "Sold", value: soldListings.length },
    { name: "Rented", value: rentedListings.length },
  ];

  return (
    <div className="min-h-screen bg-background text-white pt-24 px-8 pb-16">
      <div className="max-w-[1600px] mx-auto flex gap-8">

        {/* Sidebar */}
        <div className="w-72 glass-card rounded-3xl p-6 border border-white/10 sticky top-24 h-fit">
          <div className="text-center border-b border-white/10 pb-6">
            <img
              src={user?.profile_photo || "/default-avatar.png"}
              className="w-24 h-24 rounded-full mx-auto object-cover"
            />
            <h2 className="font-bold text-xl mt-4">{user?.name}</h2>

            <button
              onClick={() =>
                navigate("/profile-completion", {
                  state: { editMode: true },
                })
              }
              className="mt-4 w-full bg-white/10 py-3 rounded-xl"
            >
              Edit Profile
            </button>
          </div>

          <div className="mt-6 space-y-3">
            {["dashboard", "inventory", "analytics"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`w-full py-3 rounded-xl capitalize ${
                  activeTab === tab
                    ? "bg-primary"
                    : "bg-white/5 hover:bg-white/10"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <button
            onClick={() => navigate("/create-listing")}
            className="w-full mt-6 bg-primary py-4 rounded-xl font-bold"
          >
            + Post Listing
          </button>
        </div>

        {/* Main */}
        <div className="flex-1">
          <h1 className="text-5xl font-bold mb-2">Performance Hub</h1>
          <p className="text-white/50 mb-8">
            Track your marketplace growth.
          </p>

          {loading ? (
            <div>Loading...</div>
          ) : (
            <>
              {/* KPI */}
              <div className="grid grid-cols-4 gap-5 mb-8">
                <StatCard title="Total Earnings" value={`₹${stats.totalEarnings || 0}`} />
                <StatCard title="Active Listings" value={activeListings.length} />
                <StatCard title="Profile Views" value={stats.totalViews || 0} />
                <StatCard title="Conversion" value={`${stats.conversionRate || 0}%`} />
              </div>

              {activeTab === "dashboard" && (
                <div className="grid lg:grid-cols-3 gap-6">

                  {/* Chart */}
                  <div className="lg:col-span-2 glass-card rounded-3xl p-6 border border-white/10">
                    <h2 className="text-2xl font-bold mb-6">
                      Engagement Trends
                    </h2>

                    <div className="h-[350px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analyticsData}>
                          <XAxis dataKey="name" />
                          <Tooltip />
                          <Bar dataKey="value" radius={[8, 8, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Inbox */}
                  <div className="glass-card rounded-3xl p-6 border border-white/10">
                    <h2 className="text-xl font-bold mb-5">Recent Inbox</h2>

                    <div className="space-y-4">
                      {chats.slice(0, 3).map((chat) => (
                        <div key={chat.id} className="p-4 bg-white/5 rounded-xl">
                          <p className="font-semibold">{chat.sender_name}</p>
                          <p className="text-sm text-white/60 truncate">
                            {chat.last_message}
                          </p>
                        </div>
                      ))}
                    </div>

                    <button
                      onClick={() => navigate("/chats")}
                      className="w-full mt-5 bg-primary py-3 rounded-xl"
                    >
                      Open Messenger
                    </button>
                  </div>

                  {/* Inventory */}
                  <div className="lg:col-span-2 glass-card rounded-3xl p-6 border border-white/10">
                    <div className="flex justify-between mb-6">
                      <h2 className="text-2xl font-bold">Manage Inventory</h2>
                      <button
                        onClick={() => setActiveTab("inventory")}
                        className="text-primary"
                      >
                        View All
                      </button>
                    </div>

                    <div className="grid md:grid-cols-2 gap-5">
                      {listings.slice(0, 4).map((listing) => (
                        <SellerListingCard
                          key={listing.id}
                          listing={listing}
                          token={token}
                          fetchMyListings={fetchDashboardData}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Insight */}
                  <div className="glass-card rounded-3xl p-6 border border-white/10">
                    <h2 className="text-xl font-bold mb-4">Pro Insight</h2>
                    <p className="text-white/60 mb-6">
                      Listings with 4+ images get more engagement.
                    </p>

                    <button
                      onClick={() => navigate("/create-listing")}
                      className="w-full bg-primary py-3 rounded-xl"
                    >
                      Improve Listings
                    </button>
                  </div>
                </div>
              )}

              {activeTab === "inventory" && (
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {listings.map((listing) => (
                    <SellerListingCard
                      key={listing.id}
                      listing={listing}
                      token={token}
                      fetchMyListings={fetchDashboardData}
                    />
                  ))}
                </div>
              )}

              {activeTab === "analytics" && (
                <div className="glass-card rounded-3xl p-6 border border-white/10">
                  <h2 className="text-2xl font-bold mb-6">Marketplace Analytics</h2>

                  <div className="h-[400px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analyticsData}>
                        <XAxis dataKey="name" />
                        <Tooltip />
                        <Bar dataKey="value" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, value }) => (
  <div className="glass-card rounded-3xl p-6 border border-white/10">
    <p className="text-white/50 text-sm">{title}</p>
    <h2 className="text-3xl font-bold mt-2">{value}</h2>
  </div>
);

export default SellerDashboard;