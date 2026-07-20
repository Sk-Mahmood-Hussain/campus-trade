import React, { useEffect, useState } from "react";
import useAuthStore from "../store/authStore";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { ResponsiveContainer, BarChart, Bar, XAxis, Tooltip } from "recharts";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const AdminDashboard = () => {
  const { token, user } = useAuthStore();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("overview");

  // Real DB States
  const [pendingVerifications, setPendingVerifications] = useState([]);
  const [featuredRequests, setFeaturedRequests] = useState([]);
  const [reports, setReports] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [banners, setBanners] = useState([]);
  const [supportTickets, setSupportTickets] = useState([]);
  const [moderationLogs, setModerationLogs] = useState([]);

  // Active Ticket Reply Modal State
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [ticketReplyText, setTicketReplyText] = useState("");
  const [ticketMessages, setTicketMessages] = useState([]);

  // Banner Form State
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerSubtitle, setBannerSubtitle] = useState("");
  const [bannerCtaText, setBannerCtaText] = useState("Explore");
  const [bannerCtaLink, setBannerCtaLink] = useState("/explore");
  const [bannerPriority, setBannerPriority] = useState(0);
  const [bannerIsPinned, setBannerIsPinned] = useState(false);
  const [bannerImage, setBannerImage] = useState(null);
  const [bannerImagePreview, setBannerImagePreview] = useState("");
  const [bannerCreateLoading, setBannerCreateLoading] = useState(false);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token || user?.role !== "admin") {
      navigate("/");
    }
  }, [token, user, navigate]);

  const loadAllData = async () => {
    if (!token) return;
    setLoading(true);
    const headers = { Authorization: `Bearer ${token}` };

    try {
      const [verifRes, featRes, repRes, analRes, bannerRes, ticketRes, logsRes] =
        await Promise.all([
          axios.get(`${API_URL}/api/admin/verifications`, { headers }).catch(() => ({ data: [] })),
          axios.get(`${API_URL}/api/admin/featured-requests`, { headers }).catch(() => ({ data: [] })),
          axios.get(`${API_URL}/api/admin/reports`, { headers }).catch(() => ({ data: [] })),
          axios.get(`${API_URL}/api/admin/analytics`, { headers }).catch(() => ({ data: null })),
          axios.get(`${API_URL}/api/banners/all`, { headers }).catch(() => ({ data: [] })),
          axios.get(`${API_URL}/api/support`, { headers }).catch(() => ({ data: [] })),
          axios.get(`${API_URL}/api/admin/moderation-logs`, { headers }).catch(() => ({ data: [] })),
        ]);

      setPendingVerifications(verifRes.data || []);
      setFeaturedRequests(featRes.data || []);
      setReports(repRes.data || []);
      setAnalytics(analRes.data);
      setBanners(bannerRes.data || []);
      setSupportTickets(ticketRes.data || []);
      setModerationLogs(logsRes.data || []);
    } catch (err) {
      console.error("Failed to load admin data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token && user?.role === "admin") {
      loadAllData();
    }
  }, [token, user]);

  // Identity verification actions
  const handleApproveVerification = async (userId) => {
    try {
      await axios.post(
        `${API_URL}/api/admin/verifications/${userId}/approve`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert("Student ID verified successfully.");
      loadAllData();
    } catch (err) {
      console.error(err);
      alert("Verification approval failed.");
    }
  };

  const handleRejectVerification = async (userId) => {
    const reason = prompt("Enter rejection reason for student notification:");
    try {
      await axios.post(
        `${API_URL}/api/admin/verifications/${userId}/reject`,
        { reason },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert("Verification rejected.");
      loadAllData();
    } catch (err) {
      console.error(err);
      alert("Verification rejection failed.");
    }
  };

  const handleRequestReupload = async (userId) => {
    const note = prompt("Note for student (e.g. ID photo blurry):");
    try {
      await axios.post(
        `${API_URL}/api/admin/verifications/${userId}/request-reupload`,
        { note },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert("Re-upload request sent to student.");
      loadAllData();
    } catch (err) {
      console.error(err);
      alert("Failed to send re-upload request.");
    }
  };

  // Featured Boost actions
  const handleFeaturedAction = async (requestId, action, extraPayload = {}) => {
    try {
      await axios.post(
        `${API_URL}/api/admin/featured-requests/${requestId}/handle`,
        { action, ...extraPayload },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert(`Boost action "${action}" completed successfully.`);
      loadAllData();
    } catch (err) {
      console.error(err);
      alert("Failed to process boost request action.");
    }
  };

  // Report actions
  const handleReportAction = async (reportId, action) => {
    try {
      await axios.post(
        `${API_URL}/api/admin/reports/${reportId}/resolve`,
        { action },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert(`Report action (${action}) completed.`);
      loadAllData();
    } catch (err) {
      console.error(err);
      alert("Failed to update report status.");
    }
  };

  // Create Billboard Banner Broadcast
  const handleCreateBanner = async (e) => {
    e.preventDefault();
    if (!bannerTitle || (!bannerImage && !bannerCtaLink)) {
      return alert("Please provide banner title and select image file.");
    }

    setBannerCreateLoading(true);
    try {
      const formData = new FormData();
      formData.append("title", bannerTitle);
      formData.append("subtitle", bannerSubtitle);
      formData.append("cta_text", bannerCtaText);
      formData.append("cta_link", bannerCtaLink);
      formData.append("priority", bannerPriority);
      formData.append("is_pinned", bannerIsPinned ? "true" : "false");
      if (bannerImage) {
        formData.append("image", bannerImage);
      }

      await axios.post(`${API_URL}/api/banners`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });

      alert("Homepage banner published successfully!");
      setBannerTitle("");
      setBannerSubtitle("");
      setBannerCtaText("Explore");
      setBannerCtaLink("/explore");
      setBannerPriority(0);
      setBannerIsPinned(false);
      setBannerImage(null);
      setBannerImagePreview("");
      loadAllData();
    } catch (err) {
      console.error(err);
      alert("Failed to publish banner.");
    } finally {
      setBannerCreateLoading(false);
    }
  };

  // Support Ticket actions
  const handleOpenTicketMessages = async (ticket) => {
    setSelectedTicket(ticket);
    try {
      const res = await axios.get(`${API_URL}/api/support/${ticket.id}/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTicketMessages(res.data.messages || []);
    } catch (err) {
      console.error("Failed to load ticket messages", err);
    }
  };

  const handleSendTicketReply = async (e) => {
    e.preventDefault();
    if (!ticketReplyText.trim() || !selectedTicket) return;

    try {
      await axios.post(
        `${API_URL}/api/support/${selectedTicket.id}/messages`,
        { message: ticketReplyText },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setTicketReplyText("");
      handleOpenTicketMessages(selectedTicket);
      loadAllData();
    } catch (err) {
      console.error(err);
      alert("Failed to send reply.");
    }
  };

  const handleCloseTicket = async (ticketId) => {
    try {
      await axios.post(
        `${API_URL}/api/support/${ticketId}/close`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert("Support ticket resolved.");
      if (selectedTicket?.id === ticketId) {
        setSelectedTicket(null);
      }
      loadAllData();
    } catch (err) {
      console.error(err);
      alert("Failed to resolve ticket.");
    }
  };

  const weeklyAnalyticsData = [
    { day: "MON", active: 140 },
    { day: "TUE", active: 210 },
    { day: "WED", active: 180 },
    { day: "THU", active: 290 },
    { day: "FRI", active: 380 },
    { day: "SAT", active: 430 },
    { day: "SUN", active: 510 },
  ];

  return (
    <div className="relative min-h-screen bg-[#0d0d14] text-white pt-20 pb-16 px-4 md:px-8">
      {/* Background Blobs */}
      <div className="blob top-10 left-0 opacity-20"></div>
      <div className="blob bottom-0 right-0 opacity-20"></div>

      <div className="max-w-[1600px] mx-auto relative z-10 space-y-8">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Admin Command Center</h1>
            <p className="text-sm text-white/50 mt-1">Real-time marketplace control and operational moderation dashboard.</p>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
              Live Database Connected
            </span>
          </div>
        </div>

        {/* 4 Key Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="glass-card p-6 rounded-3xl border border-white/10 bg-white/5 relative overflow-hidden">
            <div className="flex justify-between items-start mb-4">
              <span className="text-xs uppercase tracking-wider text-white/50 font-bold">Total Students</span>
              <span className="px-2 py-0.5 rounded-full bg-green-500/20 text-green-400 text-[10px] font-bold">Verified Database</span>
            </div>
            <h2 className="text-4xl font-bold">{analytics?.totalUsers ?? 0}</h2>
            <p className="text-[11px] text-white/40 mt-3 font-semibold">
              {analytics?.verifiedUsers ?? 0} VERIFIED • {analytics?.pendingVerifications ?? 0} PENDING
            </p>
          </div>

          <div className="glass-card p-6 rounded-3xl border border-white/10 bg-white/5 relative overflow-hidden">
            <div className="flex justify-between items-start mb-4">
              <span className="text-xs uppercase tracking-wider text-white/50 font-bold">Active Listings</span>
              <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-400 text-[10px] font-bold">{analytics?.soldItems ?? 0} Sold</span>
            </div>
            <h2 className="text-4xl font-bold">{analytics?.activeListings ?? 0}</h2>
            <p className="text-[11px] text-white/40 mt-3 font-semibold">
              ₹{analytics?.totalRevenue ?? 0} VOLUME • {analytics?.activeBoosts ?? 0} BOOSTED
            </p>
          </div>

          <div className="glass-card p-6 rounded-3xl border border-white/10 bg-white/5 relative overflow-hidden">
            <div className="flex justify-between items-start mb-4">
              <span className="text-xs uppercase tracking-wider text-white/50 font-bold">Active Reports</span>
              <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 text-[10px] font-bold">
                {reports.filter(r => r.status === 'pending').length} Pending
              </span>
            </div>
            <h2 className="text-4xl font-bold text-red-400">{reports.length}</h2>
            <div className="w-full bg-white/10 h-1.5 rounded-full mt-3 overflow-hidden">
              <div className="bg-red-500 h-full w-[65%]"></div>
            </div>
          </div>

          <div className="glass-card p-6 rounded-3xl border border-white/10 bg-white/5 relative overflow-hidden">
            <div className="flex justify-between items-start mb-4">
              <span className="text-xs uppercase tracking-wider text-white/50 font-bold">Support Queue</span>
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 text-[10px] font-bold">Helpdesk</span>
            </div>
            <h2 className="text-4xl font-bold text-cyan-400">{analytics?.openTickets ?? 0}</h2>
            <p className="text-[11px] text-cyan-400 mt-3 font-semibold flex items-center gap-1">
              <span className="material-symbols-outlined text-sm">support_agent</span> Tickets Managed
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-3 border-b border-white/10 pb-3 overflow-x-auto">
          {[
            { id: "overview", label: "Command Overview" },
            { id: "verifications", label: `Identity Queue (${pendingVerifications.length})` },
            { id: "featured", label: `Billboard Boosts (${featuredRequests.length})` },
            { id: "reports", label: `Reports (${reports.length})` },
            { id: "banners", label: `Billboard Banners (${banners.length})` },
            { id: "support", label: `Support Helpdesk (${supportTickets.length})` },
            { id: "logs", label: `Moderation Logs (${moderationLogs.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all border whitespace-nowrap ${
                activeTab === tab.id
                  ? "bg-primary text-white border-primary"
                  : "bg-white/5 text-white/60 border-white/5 hover:bg-white/10"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content Tabs */}
        {loading ? (
          <div className="text-center py-20 glass-card rounded-3xl border border-white/10">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-sm text-white/50 mt-4">Loading Admin Command Center...</p>
          </div>
        ) : (
          <>
            {/* OVERVIEW TAB */}
            {activeTab === "overview" && (
              <div className="space-y-8">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Identity Verification Queue */}
                  <div className="lg:col-span-2 glass-card p-6 rounded-3xl border border-white/10 bg-white/5 space-y-6">
                    <div className="flex justify-between items-center">
                      <h3 className="font-bold text-lg flex items-center gap-2">
                        <span className="material-symbols-outlined text-primary">badge</span>
                        Identity Verification Queue
                      </h3>
                      <button onClick={() => setActiveTab("verifications")} className="text-xs text-primary font-bold hover:underline">
                        View All ({pendingVerifications.length})
                      </button>
                    </div>

                    {pendingVerifications.length === 0 ? (
                      <p className="text-xs text-white/40 py-6 text-center">No pending student ID verifications found.</p>
                    ) : (
                      <div className="space-y-4">
                        {pendingVerifications.slice(0, 3).map((student) => (
                          <div key={student.id} className="p-4 rounded-2xl bg-white/5 border border-white/5 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                              <img src={student.profile_photo || "/default-avatar.png"} alt="" className="w-10 h-10 rounded-full object-cover" />
                              <div>
                                <h4 className="font-bold text-sm">{student.name}</h4>
                                <p className="text-xs text-white/50">{student.university_name || "Campus Student"} • Roll: {student.roll_number || "N/A"}</p>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <button onClick={() => handleRejectVerification(student.id)} className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold">Reject</button>
                              <button onClick={() => handleApproveVerification(student.id)} className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-container text-xs font-bold">Verify</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Reports Right Box */}
                  <div className="glass-card p-6 rounded-3xl border border-white/10 bg-white/5 space-y-6">
                    <div className="flex justify-between items-center">
                      <h3 className="font-bold text-lg flex items-center gap-2">
                        <span className="material-symbols-outlined text-red-400">report</span>
                        Reports Queue
                      </h3>
                      <button onClick={() => setActiveTab("reports")} className="text-xs text-primary font-bold hover:underline">View All</button>
                    </div>

                    <div className="space-y-4">
                      {reports.slice(0, 2).map((rep) => (
                        <div key={rep.id} className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-2">
                          <div className="flex justify-between items-start">
                            <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-400 text-[9px] font-bold uppercase">{rep.reason}</span>
                            <span className="text-[10px] text-white/40">{new Date(rep.created_at).toLocaleDateString()}</span>
                          </div>
                          <h4 className="font-bold text-sm truncate">{rep.listing_title}</h4>
                          <p className="text-xs text-white/60">Reported by: {rep.reporter_name}</p>
                          <div className="flex gap-2 pt-2">
                            <button onClick={() => handleReportAction(rep.id, "dismiss")} className="flex-1 py-1.5 rounded-xl bg-white/10 text-xs font-semibold">Dismiss</button>
                            <button onClick={() => handleReportAction(rep.id, "delete_listing")} className="flex-1 py-1.5 rounded-xl bg-red-500 text-xs font-bold">Remove Item</button>
                          </div>
                        </div>
                      ))}
                      {reports.length === 0 && <p className="text-xs text-white/40 py-4 text-center">No open reports.</p>}
                    </div>
                  </div>
                </div>

                {/* Moderation & Analytics */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 space-y-8">
                    <div className="glass-card p-6 rounded-3xl border border-white/10 bg-white/5 space-y-4">
                      <h3 className="font-bold text-lg flex items-center gap-2">
                        <span className="material-symbols-outlined text-yellow-400">gavel</span>
                        Recent Audit & Moderation Logs
                      </h3>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-white/10 text-white/50 uppercase font-bold">
                              <th className="pb-3">Admin</th>
                              <th className="pb-3">Action</th>
                              <th className="pb-3">Target</th>
                              <th className="pb-3 text-right">Reason</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {analytics?.recentLogs && analytics.recentLogs.length > 0 ? (
                              analytics.recentLogs.map((log) => (
                                <tr key={log.id}>
                                  <td className="py-3 font-bold">{log.admin_name}</td>
                                  <td className="py-3">
                                    <span className="px-2 py-0.5 rounded bg-primary/20 text-primary font-bold uppercase text-[9px]">
                                      {log.action}
                                    </span>
                                  </td>
                                  <td className="py-3 text-white/70">{log.target_type} #{log.target_id || "-"}</td>
                                  <td className="py-3 text-right text-white/50">{log.reason || "Executed"}</td>
                                </tr>
                              ))
                            ) : (
                              <tr>
                                <td colSpan="4" className="py-4 text-center text-white/40">No audit logs recorded yet.</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="glass-card p-6 rounded-3xl border border-white/10 bg-white/5 space-y-4">
                      <h3 className="font-bold text-lg">Platform Analytics</h3>
                      <div className="h-[220px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={weeklyAnalyticsData}>
                            <XAxis dataKey="day" stroke="#666" />
                            <Tooltip />
                            <Bar dataKey="active" fill="#7C3AED" radius={[8, 8, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-8">
                    <div className="glass-card p-6 rounded-3xl border border-white/10 bg-white/5 space-y-4">
                      <h3 className="font-bold text-lg">Top Campus Universities</h3>
                      <div className="space-y-3 text-xs">
                        {analytics?.topUniversities && analytics.topUniversities.length > 0 ? (
                          analytics.topUniversities.map((u, i) => (
                            <div key={i} className="flex justify-between items-center p-3 rounded-xl bg-white/5">
                              <span className="font-semibold truncate max-w-[180px]">{u.name}</span>
                              <span className="text-primary font-bold">{u.listing_count} listings</span>
                            </div>
                          ))
                        ) : (
                          <div className="p-4 text-center text-white/40 text-xs">No university data available.</div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* VERIFICATIONS TAB */}
            {activeTab === "verifications" && (
              <div className="glass-card p-6 rounded-3xl border border-white/10 bg-white/5 space-y-6">
                <h2 className="text-xl font-bold">Pending Student ID Verifications</h2>
                {pendingVerifications.length === 0 ? (
                  <p className="text-xs text-white/50 py-12 text-center">No pending student ID verifications found.</p>
                ) : (
                  <div className="space-y-6">
                    {pendingVerifications.map((student) => (
                      <div key={student.id} className="p-6 bg-white/5 border border-white/5 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                        <div className="space-y-2">
                          <span
                            onClick={() => navigate(`/seller/${student.id}`)}
                            className="block font-bold text-base text-white hover:underline cursor-pointer"
                          >
                            {student.name}
                          </span>
                          <p className="text-xs text-white/60">Email: {student.email} • Roll: {student.roll_number || "N/A"}</p>
                          <p className="text-xs text-primary font-semibold">Campus: {student.university_name || "Campus Member"}</p>
                          <a href={student.student_id_card} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-cyan-400 hover:underline font-bold mt-2">
                            <span className="material-symbols-outlined text-sm">visibility</span> View ID Document Card
                          </a>
                        </div>
                        <div className="flex flex-wrap gap-2 w-full md:w-auto">
                          <button
                            onClick={() => handleApproveVerification(student.id)}
                            className="bg-primary text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-all active:scale-95"
                          >
                            Approve Verification
                          </button>
                          <button
                            onClick={() => handleRequestReupload(student.id)}
                            className="bg-white/10 hover:bg-white/20 text-xs font-bold px-4 py-2.5 rounded-xl transition-all"
                          >
                            Request Re-upload
                          </button>
                          <button
                            onClick={() => handleRejectVerification(student.id)}
                            className="bg-red-500/20 border border-red-500/40 text-red-400 hover:bg-red-500/40 text-xs font-bold px-5 py-2.5 rounded-xl transition-all"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* FEATURED REQUESTS & BOOSTS TAB */}
            {activeTab === "featured" && (
              <div className="glass-card p-6 rounded-3xl border border-white/10 bg-white/5 space-y-6">
                <h2 className="text-xl font-bold">Featured Listing Boost Requests Management</h2>
                {featuredRequests.length === 0 ? (
                  <p className="text-xs text-white/50 py-12 text-center">No pending featured boost requests found.</p>
                ) : (
                  <div className="space-y-6">
                    {featuredRequests.map((req) => {
                      let images = [];
                      try {
                        images = typeof req.listing_images === "string" ? JSON.parse(req.listing_images) : req.listing_images || [];
                      } catch {
                        images = [];
                      }
                      const mainImg = images[0] || "/default-item.png";

                      return (
                        <div key={req.id} className="p-6 bg-white/5 border border-white/10 rounded-2xl flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
                          <div className="flex gap-4 items-start min-w-0">
                            <img src={mainImg} alt="" className="w-20 h-20 rounded-2xl object-cover shrink-0 border border-white/10" />
                            <div className="space-y-2 min-w-0 text-xs">
                              <h3
                                onClick={() => navigate(`/listings/${req.listing_id}`)}
                                className="font-bold text-sm text-white hover:underline cursor-pointer truncate"
                              >
                                {req.listing_title} (#{req.listing_id}) — ₹{req.listing_price}
                              </h3>
                              <p className="text-white/70">
                                Seller:{" "}
                                <span onClick={() => navigate(`/seller/${req.seller_id}`)} className="text-cyan-400 hover:underline cursor-pointer font-bold">
                                  {req.seller_name}
                                </span>{" "}
                                ({req.seller_university || "Campus Member"})
                              </p>
                              <div className="flex flex-wrap gap-4 text-white/60 pt-1">
                                <span>Duration: <strong className="text-primary">{req.duration || 7} Days</strong></span>
                                <span>Amount: <strong className="text-green-400">₹{req.amount || 50}</strong></span>
                                <span>Requested: {new Date(req.created_at).toLocaleDateString()}</span>
                              </div>
                              <p className="text-white/80 italic bg-black/40 p-2.5 rounded-xl mt-2">"{req.message || req.note || "No note provided."}"</p>
                              
                              <div className="flex items-center gap-2 pt-1">
                                <span className={`px-2 py-0.5 rounded font-bold uppercase text-[9px] ${req.status === "approved" ? "bg-green-500/20 text-green-400" : req.status === "rejected" ? "bg-red-500/20 text-red-400" : "bg-yellow-500/20 text-yellow-400"}`}>
                                  Status: {req.status}
                                </span>
                                <span className={`px-2 py-0.5 rounded font-bold uppercase text-[9px] ${req.payment_status === "verified" ? "bg-green-500/20 text-green-400" : "bg-white/10 text-white/50"}`}>
                                  Payment: {req.payment_status || "pending"}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-2 w-full lg:w-auto shrink-0 border-t lg:border-t-0 pt-4 lg:pt-0 border-white/10">
                            <button onClick={() => navigate(`/listings/${req.listing_id}`)} className="px-3.5 py-2 rounded-xl bg-white/10 text-xs font-bold hover:bg-white/20">Open Item</button>
                            <button onClick={() => navigate(`/seller/${req.seller_id}`)} className="px-3.5 py-2 rounded-xl bg-white/10 text-xs font-bold hover:bg-white/20">Seller Profile</button>
                            <button onClick={() => navigate("/chats")} className="px-3.5 py-2 rounded-xl bg-purple-500/20 text-purple-300 border border-purple-500/40 text-xs font-bold">Open Chat</button>

                            {req.payment_status !== "verified" && (
                              <button onClick={() => handleFeaturedAction(req.id, "verify_payment")} className="px-3.5 py-2 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 text-xs font-bold">Verify Payment</button>
                            )}

                            {req.status === "pending" && (
                              <>
                                <button onClick={() => handleFeaturedAction(req.id, "approved")} className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold">Approve Boost</button>
                                <button onClick={() => handleFeaturedAction(req.id, "rejected")} className="px-4 py-2 rounded-xl bg-red-500/20 text-red-400 border border-red-500/40 text-xs font-bold">Reject</button>
                              </>
                            )}

                            {req.status === "approved" && (
                              <>
                                <button onClick={() => handleFeaturedAction(req.id, "extend", { daysToAdd: 7 })} className="px-3.5 py-2 rounded-xl bg-green-500/20 text-green-400 text-xs font-bold">+7 Days</button>
                                <button onClick={() => handleFeaturedAction(req.id, "remove_boost")} className="px-3.5 py-2 rounded-xl bg-red-500/20 text-red-400 text-xs font-bold">Remove Boost</button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* REPORTS TAB */}
            {activeTab === "reports" && (
              <div className="glass-card p-6 rounded-3xl border border-white/10 bg-white/5 space-y-6">
                <h2 className="text-xl font-bold">Listing Reports Moderation Panel</h2>
                {reports.length === 0 ? (
                  <p className="text-xs text-white/50 py-12 text-center">No listing reports filed.</p>
                ) : (
                  <div className="space-y-6">
                    {reports.map((rep) => (
                      <div key={rep.id} className="p-6 bg-white/5 border border-white/5 rounded-2xl flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
                        <div className="space-y-2">
                          <span
                            onClick={() => navigate(`/listings/${rep.listing_id}`)}
                            className="block font-bold text-sm text-cyan-400 hover:underline cursor-pointer"
                          >
                            Listing: {rep.listing_title} (#{rep.listing_id})
                          </span>
                          <p className="text-xs text-white/60">
                            Reporter:{" "}
                            <span onClick={() => navigate(`/seller/${rep.reporter_id}`)} className="text-white hover:underline cursor-pointer font-semibold">
                              {rep.reporter_name || "Student"}
                            </span>{" "}
                            • Seller:{" "}
                            <span onClick={() => rep.seller_id && navigate(`/seller/${rep.seller_id}`)} className="text-white hover:underline cursor-pointer font-semibold">
                              {rep.seller_name || "Seller"}
                            </span>
                          </p>
                          <p className="text-xs font-bold text-red-400">
                            Reason: {rep.reason?.replace("_", " ")?.toUpperCase()}
                          </p>
                          {rep.comment && <p className="text-xs text-white/80">Comment: "{rep.comment}"</p>}
                          <span
                            className={`inline-block text-[9px] px-2 py-0.5 rounded font-bold uppercase ${
                              rep.status === "pending"
                                ? "bg-red-500/20 text-red-400 border border-red-500/30"
                                : rep.status === "dismissed"
                                ? "bg-white/10 text-white/60 border border-white/10"
                                : rep.status === "actioned"
                                ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                                : "bg-green-500/20 text-green-400 border border-green-500/30"
                            }`}
                          >
                            {rep.status} {rep.action_taken ? `(${rep.action_taken})` : ""}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-2 w-full lg:w-auto">
                          <button onClick={() => navigate(`/listings/${rep.listing_id}`)} className="px-4 py-2 rounded-xl bg-white/10 text-xs font-bold">Open Listing</button>
                          <button onClick={() => rep.seller_id && navigate(`/seller/${rep.seller_id}`)} className="px-4 py-2 rounded-xl bg-white/10 text-xs font-bold">Open Seller</button>
                          
                          {rep.status === "pending" && (
                            <>
                              <button onClick={() => handleReportAction(rep.id, "delete_listing")} className="bg-red-500 hover:bg-red-600 text-white text-xs font-bold px-4 py-2 rounded-xl">Remove Item</button>
                              <button onClick={() => handleReportAction(rep.id, "warn_seller")} className="bg-yellow-500/20 text-yellow-400 border border-yellow-500/40 text-xs font-bold px-4 py-2 rounded-xl">Warn Seller</button>
                              <button onClick={() => handleReportAction(rep.id, "suspend_seller")} className="bg-red-900/40 text-red-300 border border-red-500/40 text-xs font-bold px-4 py-2 rounded-xl">Suspend Seller</button>
                              <button onClick={() => handleReportAction(rep.id, "dismiss")} className="bg-white/10 hover:bg-white/20 text-xs font-bold px-4 py-2 rounded-xl">Dismiss</button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* BANNERS TAB */}
            {activeTab === "banners" && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="glass-card p-6 rounded-3xl border border-white/10 bg-white/5 space-y-6">
                  <h3 className="text-lg font-bold">Publish Homepage Billboard Banner</h3>
                  <form onSubmit={handleCreateBanner} className="space-y-4 text-xs">
                    <div>
                      <label className="block uppercase text-white/50 font-bold mb-1">Banner Title *</label>
                      <input
                        type="text"
                        placeholder="e.g. Campus Spring Textbook Exchange"
                        value={bannerTitle}
                        onChange={(e) => setBannerTitle(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white outline-none focus:border-primary"
                        required
                      />
                    </div>

                    <div>
                      <label className="block uppercase text-white/50 font-bold mb-1">Subtitle</label>
                      <input
                        type="text"
                        placeholder="e.g. Save up to 70% on verified coursebooks."
                        value={bannerSubtitle}
                        onChange={(e) => setBannerSubtitle(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white outline-none focus:border-primary"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block uppercase text-white/50 font-bold mb-1">CTA Text</label>
                        <input
                          type="text"
                          value={bannerCtaText}
                          onChange={(e) => setBannerCtaText(e.target.value)}
                          className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label className="block uppercase text-white/50 font-bold mb-1">CTA Path</label>
                        <input
                          type="text"
                          value={bannerCtaLink}
                          onChange={(e) => setBannerCtaLink(e.target.value)}
                          className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white outline-none focus:border-primary"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <label className="block uppercase text-white/50 font-bold">Priority Level</label>
                      <input
                        type="number"
                        value={bannerPriority}
                        onChange={(e) => setBannerPriority(e.target.value)}
                        className="w-24 bg-white/5 border border-white/10 rounded-xl p-2.5 text-white outline-none focus:border-primary"
                      />
                    </div>

                    <div>
                      <label className="block uppercase text-white/50 font-bold mb-1">Banner Graphic Image *</label>
                      <label className="w-full min-h-[140px] border border-dashed border-white/20 rounded-2xl flex flex-col items-center justify-center cursor-pointer p-4 overflow-hidden">
                        {bannerImagePreview ? (
                          <img src={bannerImagePreview} alt="" className="max-h-32 rounded-xl object-cover" />
                        ) : (
                          <span className="text-white/50">Click to upload banner image</span>
                        )}
                        <input type="file" accept="image/*" hidden onChange={(e) => {
                          const file = e.target.files[0];
                          if (!file) return;
                          setBannerImage(file);
                          setBannerImagePreview(URL.createObjectURL(file));
                        }} />
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={bannerCreateLoading}
                      className="w-full bg-primary py-3.5 rounded-xl font-bold text-white hover:bg-primary-container"
                    >
                      {bannerCreateLoading ? "Publishing..." : "Publish Banner to Homepage"}
                    </button>
                  </form>
                </div>

                <div className="lg:col-span-2 space-y-6">
                  <h3 className="text-lg font-bold">Active & Scheduled Banners ({banners.length})</h3>
                  {banners.length === 0 ? (
                    <div className="glass-card p-12 rounded-3xl border border-white/10 text-center text-white/40 text-xs">
                      No homepage banners created yet. Create one using the form on the left.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {banners.map((b) => (
                        <div key={b.id} className="glass-card p-6 rounded-3xl border border-white/10 bg-white/5 flex flex-col md:flex-row gap-6 items-center">
                          <img src={b.image_url} alt={b.title} className="w-full md:w-48 h-28 rounded-2xl object-cover shrink-0" />
                          <div className="flex-1 space-y-2 text-xs">
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-sm text-white">{b.title}</h4>
                              <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${b.is_active ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}`}>
                                {b.is_active ? "Active" : "Disabled"}
                              </span>
                            </div>
                            <p className="text-white/60">{b.subtitle || "No subtitle"}</p>
                            <p className="text-[10px] text-white/40">
                              Priority: {b.priority} • Clicks: {b.clicks || 0} • Impressions: {b.impressions || 0}
                            </p>
                          </div>
                          <div className="flex flex-col gap-2 w-full md:w-auto">
                            <button
                              onClick={() => {
                                axios.put(`${API_URL}/api/banners/${b.id}`, { is_active: !b.is_active }, { headers: { Authorization: `Bearer ${token}` } })
                                  .then(() => loadAllData());
                              }}
                              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold"
                            >
                              {b.is_active ? "Disable" : "Enable"}
                            </button>
                            <button
                              onClick={() => {
                                if (window.confirm("Delete banner?")) {
                                  axios.delete(`${API_URL}/api/banners/${b.id}`, { headers: { Authorization: `Bearer ${token}` } })
                                    .then(() => loadAllData());
                                }
                              }}
                              className="px-4 py-2 rounded-xl bg-red-500/20 text-red-400 hover:bg-red-500/40 text-xs font-bold"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SUPPORT HELPDESK TAB */}
            {activeTab === "support" && (
              <div className="glass-card p-6 rounded-3xl border border-white/10 bg-white/5 space-y-6">
                <h2 className="text-xl font-bold">Campus Support Tickets Queue</h2>
                {supportTickets.length === 0 ? (
                  <p className="text-xs text-white/50 py-12 text-center">No support tickets found.</p>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-1 space-y-3">
                      {supportTickets.map((t) => (
                        <div
                          key={t.id}
                          onClick={() => handleOpenTicketMessages(t)}
                          className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                            selectedTicket?.id === t.id
                              ? "border-primary bg-primary/10"
                              : "border-white/10 bg-white/5 hover:bg-white/10"
                          }`}
                        >
                          <div className="flex justify-between items-start mb-1">
                            <h4 className="font-bold text-xs truncate max-w-[180px]">{t.subject}</h4>
                            <span className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase ${t.status === "open" ? "bg-green-500/20 text-green-400" : "bg-white/10 text-white/50"}`}>{t.status}</span>
                          </div>
                          <p className="text-[11px] text-white/60 truncate">User: {t.user_name}</p>
                        </div>
                      ))}
                    </div>

                    <div className="lg:col-span-2 glass-card p-6 rounded-2xl border border-white/10 bg-white/5 space-y-4">
                      {selectedTicket ? (
                        <>
                          <div className="flex justify-between items-center border-b border-white/10 pb-4">
                            <div>
                              <h3 className="font-bold text-base">{selectedTicket.subject}</h3>
                              <p className="text-xs text-white/50">Submitted by: {selectedTicket.user_name} ({selectedTicket.user_email})</p>
                            </div>
                            <button onClick={() => handleCloseTicket(selectedTicket.id)} className="px-4 py-2 rounded-xl bg-green-500/20 text-green-400 border border-green-500/40 text-xs font-bold">
                              Mark Resolved
                            </button>
                          </div>

                          <div className="space-y-3 max-h-[300px] overflow-y-auto p-2">
                            {ticketMessages.map((m) => (
                              <div key={m.id} className={`p-3 rounded-2xl max-w-[85%] text-xs ${m.sender_role === "admin" ? "bg-primary/20 border border-primary/40 ml-auto" : "bg-white/10"}`}>
                                <div className="font-bold text-[10px] text-white/60 mb-1">{m.sender_name} ({m.sender_role})</div>
                                <p className="text-white/90">{m.message}</p>
                              </div>
                            ))}
                          </div>

                          <form onSubmit={handleSendTicketReply} className="flex gap-2 pt-2">
                            <input
                              type="text"
                              placeholder="Type admin response..."
                              value={ticketReplyText}
                              onChange={(e) => setTicketReplyText(e.target.value)}
                              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white outline-none focus:border-primary"
                            />
                            <button type="submit" className="bg-primary text-white font-bold text-xs px-5 py-2.5 rounded-xl">Send</button>
                          </form>
                        </>
                      ) : (
                        <p className="text-xs text-white/40 py-16 text-center">Select a ticket from the left panel to review and reply.</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* MODERATION LOGS TAB */}
            {activeTab === "logs" && (
              <div className="glass-card p-6 rounded-3xl border border-white/10 bg-white/5 space-y-6">
                <h2 className="text-xl font-bold">Admin Moderation Audit Logs</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/10 text-white/50 uppercase font-bold">
                        <th className="pb-3">Log ID</th>
                        <th className="pb-3">Admin</th>
                        <th className="pb-3">Action</th>
                        <th className="pb-3">Target</th>
                        <th className="pb-3">Reason / Details</th>
                        <th className="pb-3 text-right">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {moderationLogs.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="py-8 text-center text-white/40">No admin moderation logs recorded.</td>
                        </tr>
                      ) : (
                        moderationLogs.map((log) => (
                          <tr key={log.id}>
                            <td className="py-3 font-mono text-white/40">#{log.id}</td>
                            <td className="py-3 font-bold">{log.admin_name}</td>
                            <td className="py-3">
                              <span className="px-2.5 py-1 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[9px] font-bold uppercase">
                                {log.action}
                              </span>
                            </td>
                            <td className="py-3 text-cyan-400 font-semibold">{log.target_type} #{log.target_id || "-"}</td>
                            <td className="py-3 text-white/80">{log.reason || "Executed"}</td>
                            <td className="py-3 text-right text-white/50">{new Date(log.created_at).toLocaleString()}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
