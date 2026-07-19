import React, { useEffect, useState } from "react";
import useAuthStore from "../store/authStore";
import VerificationPending from "../components/VerificationPending";
import ProfileSidebar from "../components/ProfileSidebar";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL;

const Profile = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isProfileIncomplete =
    !user?.university_id || !user?.roll_number || !user?.student_id_card;

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem("token");

        const res = await axios.get(`${API_URL}/api/users/stats`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setStats(res.data);
      } catch (error) {
        console.error(error);
      }

      setLoading(false);
    };

    fetchStats();
  }, []);

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Please sign in.
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-white pt-24 overflow-x-hidden lg:pl-[250px]">
      <ProfileSidebar
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      {/* Mobile Hamburger */}
      <button
        onClick={() => setSidebarOpen(true)}
        className="lg:hidden fixed top-24 left-4 z-[60] bg-primary p-3 rounded-xl shadow-lg"
      >
        ☰
      </button>

      <div className="px-4 md:px-8 py-8 w-full max-w-[1400px] mx-auto space-y-8">
        {/* Top Profile Card */}
        <div className="grid xl:grid-cols-[1fr_220px] gap-6 rounded-3xl border border-white/10 bg-white/5 p-8">
          <div className="flex flex-col md:flex-row items-start gap-6">
            <img
              src={user.profile_photo || "/default-avatar.png"}
              alt=""
              className="w-32 h-32 rounded-3xl object-cover shrink-0"
            />

            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <h1 className="text-4xl font-bold">{user.name}</h1>

                {user.is_verified && (
                  <span className="px-4 py-2 rounded-full bg-primary/20 text-primary text-sm">
                    Verified Student
                  </span>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-y-3 gap-x-8 text-white/70">
                <p>{user.university_name}</p>
                <p>ID: {user.roll_number}</p>
                <p>{user.email}</p>
                <p>{user.phone || "No phone"}</p>
              </div>

              <div className="flex gap-4 mt-6">
                <button
                  onClick={() =>
                    navigate("/profile-completion", {
                      state: { editMode: true },
                    })
                  }
                  className="px-6 py-3 rounded-xl bg-primary"
                >
                  Edit Profile
                </button>

                <button onClick={() => navigate("/update-student-id")}>
                  Update ID
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-center items-center xl:border-l border-white/10 xl:pl-6">
            <p className="text-xs uppercase text-white/60 mb-2">
              Reputation Score
            </p>

            <h2 className="text-6xl font-bold text-primary">
              {parseFloat(user.rating || 5).toFixed(1)}
            </h2>
          </div>
        </div>
        {(isProfileIncomplete || !user.is_verified) && (
          <VerificationPending isProfileIncomplete={isProfileIncomplete} />
        )}

        {/* Real Stats */}
        {!loading && stats && (
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-6 my-8">
            <StatCard title="Active Listings" value={stats.activeListings} />
            <StatCard title="Total Sold" value={stats.soldListings} />
            <StatCard title="Rented Listings" value={stats.rentedListings} />
            <StatCard title="Hidden Listings" value={stats.hiddenListings} />
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left */}
          <div className="lg:col-span-2 space-y-6">
            <InfoCard user={user} />

            {user.student_id_card && (
              <div className="p-6 rounded-3xl bg-white/5 border border-white/10">
                <h2 className="text-xl font-bold mb-4">Student ID Card</h2>

                <img
                  src={user.student_id_card}
                  alt=""
                  className="rounded-2xl max-w-md w-full"
                />
              </div>
            )}

            {/* Real Reviews */}
            <div className="p-6 rounded-3xl bg-white/5 border border-white/10">
              <h2 className="text-xl font-bold mb-5">Recent Feedback</h2>

              <div className="space-y-4">
                {stats?.reviews?.length > 0 ? (
                  stats.reviews.map((review) => (
                    <div key={review.id} className="p-4 rounded-2xl bg-white/5">
                      <p className="font-semibold">{review.buyer_name}</p>

                      <p className="text-sm text-white/70 mt-2">
                        {review.review}
                      </p>
                    </div>
                  ))
                ) : (
                  <p>No reviews yet</p>
                )}
              </div>
            </div>
          </div>

          {/* Right */}
          <div className="space-y-6">
            <TrustPanel />

            <div className="p-6 rounded-3xl bg-primary/10 border border-primary/20">
              <h2 className="font-bold mb-3">Seller Level</h2>

              <p className="text-white/70 text-sm">
                More completed trades unlock better visibility.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, value }) => (
  <div className="p-6 rounded-3xl bg-white/5 border border-white/10 min-h-[140px] flex flex-col justify-between">
    <p className="text-xs uppercase text-white/60 mb-2">{title}</p>
    <h3 className="text-2xl font-bold">{value}</h3>
  </div>
);

const InfoCard = ({ user }) => (
  <div className="p-6 rounded-3xl bg-white/5 border border-white/10">
    <h2 className="text-xl font-bold mb-6">Academic Information</h2>

    <div className="grid md:grid-cols-2 gap-6">
      <Info title="University" value={user.university_name} />
      <Info title="Roll Number" value={user.roll_number} />
      <Info title="Phone" value={user.phone} />
      <Info title="Address" value={user.address} />
    </div>
  </div>
);

const Info = ({ title, value }) => (
  <div>
    <p className="text-xs uppercase text-white/60 mb-1">{title}</p>
    <p>{value || "Not Provided"}</p>
  </div>
);

const TrustPanel = () => (
  <div className="p-6 rounded-3xl bg-white/5 border border-white/10">
    <h2 className="font-bold mb-5">Trust Matrix</h2>

    <div className="h-full bg-primary w-[90%]" />
<Trust label="Accuracy" value={95} />
<Trust label="Reliability" value={100} />
  </div>
);

const Trust = ({ label, value }) => (
  <div className="mb-4">
    <div className="flex justify-between mb-2">
      <span>{label}</span>
      <span>{value}%</span>
    </div>

    <div className="h-2 bg-white/10 rounded-full overflow-hidden">
      <div
        className="h-full bg-primary transition-all duration-500"
        style={{ width: `${value}%` }}
      />
    </div>
  </div>
);

export default Profile;
