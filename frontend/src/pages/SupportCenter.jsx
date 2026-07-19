import React, { useEffect, useState, useRef } from "react";
import useAuthStore from "../store/authStore";
import useSocketStore from "../store/socketStore";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const SupportCenter = () => {
  const { token, user } = useAuthStore();
  const { socket } = useSocketStore();

  const [tickets, setTickets] = useState([]);
  const [activeTicketId, setActiveTicketId] = useState(null);
  const [ticketDetails, setTicketDetails] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState("");

  // Create Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [subject, setSubject] = useState("");
  const [desc, setDesc] = useState("");
  const [priority, setPriority] = useState("medium");
  const [category, setCategory] = useState("general");
  const [submitLoading, setSubmitLoading] = useState(false);

  const messagesEndRef = useRef(null);

  const fetchTickets = () => {
    axios
      .get(`${API_URL}/api/support`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setTickets(res.data || []);
        if (res.data && res.data.length > 0 && !activeTicketId) {
          setActiveTicketId(res.data[0].id);
        }
      })
      .catch((err) => console.error("Fetch tickets error:", err));
  };

  useEffect(() => {
    if (token) {
      fetchTickets();
    }
  }, [token]);

  // Fetch ticket details & messages
  const fetchTicketMessages = (ticketId) => {
    axios
      .get(`${API_URL}/api/support/${ticketId}/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setTicketDetails(res.data.ticket);
        setMessages(res.data.messages || []);

        if (socket) {
          socket.emit("join_support", ticketId);
        }

        setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }, 100);
      })
      .catch((err) => console.error("Fetch ticket messages error:", err));
  };

  useEffect(() => {
    if (activeTicketId) {
      fetchTicketMessages(activeTicketId);
    }
  }, [activeTicketId]);

  useEffect(() => {
    if (socket) {
      socket.on("receive_support_message", (msg) => {
        if (msg.ticket_id === parseInt(activeTicketId)) {
          setMessages((prev) => [...prev, msg]);
          setTimeout(() => {
            messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
          }, 100);
        }
        fetchTickets();
      });

      return () => socket.off("receive_support_message");
    }
  }, [socket, activeTicketId]);

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    if (!subject || !desc) return;

    setSubmitLoading(true);
    try {
      const res = await axios.post(
        `${API_URL}/api/support`,
        {
          subject: `[${category.toUpperCase()}] ${subject}`,
          message: desc,
          priority,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      alert("Support ticket created successfully!");
      setShowCreateModal(false);
      setSubject("");
      setDesc("");
      setPriority("medium");
      setCategory("general");
      fetchTickets();
      if (res.data?.ticketId) {
        setActiveTicketId(res.data.ticketId);
      }
    } catch (err) {
      console.error(err);
      alert("Failed to submit support ticket.");
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim()) return;

    const msgToSend = messageText;
    setMessageText("");

    try {
      const res = await axios.post(
        `${API_URL}/api/support/${activeTicketId}/messages`,
        { message: msgToSend },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (socket) {
        socket.emit("send_support_message", {
          ticketId: activeTicketId,
          message: res.data,
        });
      }

      setMessages((prev) => [...prev, res.data]);
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } catch (err) {
      console.error(err);
      alert("Failed to send message reply.");
    }
  };

  const handleResolveTicket = async () => {
    try {
      await axios.post(
        `${API_URL}/api/support/${activeTicketId}/close`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert("Ticket marked as resolved.");
      fetchTicketMessages(activeTicketId);
      fetchTickets();
    } catch (err) {
      console.error(err);
      alert("Failed to resolve ticket.");
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0d0d14] text-white">
        <p className="text-white/60 font-semibold">
          Please sign in to access CampusTrade Support.
        </p>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#0d0d14] text-white pt-24 pb-16 px-4 md:px-8">
      {/* Background Blobs */}
      <div className="blob top-10 left-0 opacity-20"></div>
      <div className="blob bottom-0 right-0 opacity-20"></div>

      <div className="max-w-[1600px] mx-auto relative z-10 space-y-10">
        {/* Top Hero Banner */}
        <div className="glass-card p-8 md:p-12 rounded-3xl border border-white/10 bg-gradient-to-r from-purple-950/40 via-purple-900/20 to-black/60 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-4 max-w-2xl">
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight leading-tight">
              Support Center & Helpdesk
            </h1>
            <p className="text-sm md:text-base text-white/70 leading-relaxed">
              File technical queries, scam reports, or verification issues directly with campus administrators.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={() => setShowCreateModal(true)}
                className="bg-primary hover:bg-primary-container text-white font-bold text-xs px-8 py-4 rounded-2xl neon-glow transition-all flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-sm">add</span>
                Open New Support Ticket
              </button>
            </div>
          </div>

          <div className="w-32 h-32 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-purple-400 text-[56px]">support_agent</span>
          </div>
        </div>

        {/* Main Content Layout: Ticket Queue vs Real Message Thread */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Tickets Queue */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold tracking-tight">
                {user.role === "admin" ? "Admin Support Queue" : "My Support Tickets"} ({tickets.length})
              </h2>
            </div>

            {tickets.length === 0 ? (
              <div className="glass-card p-12 rounded-3xl border border-white/10 text-center text-white/50">
                <span className="material-symbols-outlined text-5xl mb-2 text-white/20">confirmation_number</span>
                <p>No support tickets filed.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {tickets.map((t) => {
                  const isSelected = activeTicketId === t.id;
                  const priorityColor =
                    t.priority === "critical" || t.priority === "high"
                      ? "bg-red-500/20 text-red-400"
                      : t.priority === "medium"
                      ? "bg-yellow-500/20 text-yellow-400"
                      : "bg-cyan-500/20 text-cyan-400";

                  return (
                    <div
                      key={t.id}
                      onClick={() => setActiveTicketId(t.id)}
                      className={`glass-card p-6 rounded-3xl border cursor-pointer transition-all flex items-center justify-between gap-4 ${
                        isSelected
                          ? "border-primary bg-primary/10"
                          : "border-white/10 bg-white/5 hover:bg-white/10"
                      }`}
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl shrink-0 ${priorityColor}`}>
                          <span className="material-symbols-outlined">
                            {t.priority === "critical" ? "error" : "support_agent"}
                          </span>
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-3 mb-1">
                            <h3 className="font-bold text-sm truncate">{t.subject}</h3>
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${priorityColor}`}>
                              {t.priority}
                            </span>
                          </div>
                          <p className="text-xs text-white/50">
                            Ticket #CT-{t.id} • {t.user_name ? `From: ${t.user_name}` : ""} • {new Date(t.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <span
                          className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase ${
                            t.status === "open"
                              ? "bg-yellow-500/20 text-yellow-400"
                              : t.status === "in_progress"
                              ? "bg-cyan-500/20 text-cyan-400"
                              : "bg-green-500/20 text-green-400"
                          }`}
                        >
                          {t.status === "in_progress" ? "In Review" : t.status}
                        </span>
                        <span className="material-symbols-outlined text-white/40">chevron_right</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: Ticket Message Drawer */}
          <div className="glass-card rounded-3xl border border-white/10 bg-[#12111a] flex flex-col h-[600px] overflow-hidden">
            {/* Drawer Header */}
            <div className="p-4 border-b border-white/10 bg-black/40 flex items-center justify-between">
              <div>
                <h4 className="font-bold text-xs truncate max-w-[200px]">
                  {ticketDetails ? ticketDetails.subject : "Select Ticket"}
                </h4>
                <p className="text-[10px] text-white/50">
                  {ticketDetails ? `Status: ${ticketDetails.status.toUpperCase()}` : "No ticket active"}
                </p>
              </div>

              {ticketDetails && ticketDetails.status !== "resolved" && (
                <button
                  onClick={handleResolveTicket}
                  className="text-[10px] bg-green-500/20 border border-green-500/40 text-green-400 px-3 py-1.5 rounded-xl font-bold"
                >
                  Resolve Ticket
                </button>
              )}
            </div>

            {/* Chat Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {!activeTicketId ? (
                <div className="text-center py-20 text-xs text-white/40">
                  Select a support ticket to view conversation.
                </div>
              ) : messages.length === 0 ? (
                <div className="text-center py-20 text-xs text-white/40">
                  No messages in this ticket yet.
                </div>
              ) : (
                messages.map((m) => {
                  const isMine = m.sender_id === user.id;
                  return (
                    <div key={m.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[85%] p-3.5 rounded-2xl text-xs ${
                          isMine
                            ? "bg-purple-900/60 text-white border border-purple-500/30 rounded-br-none"
                            : "bg-white/10 text-white rounded-bl-none"
                        }`}
                      >
                        <span className="block text-[10px] font-bold opacity-70 mb-1">
                          {m.sender_name || (isMine ? "You" : "Support Representative")}
                          {m.sender_role === "admin" && " (Admin)"}
                        </span>
                        <p className="leading-relaxed">{m.message}</p>
                        <span className="block text-[9px] opacity-40 text-right mt-1">
                          {new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Form */}
            {activeTicketId && ticketDetails?.status !== "resolved" && (
              <form onSubmit={handleSendMessage} className="p-3 border-t border-white/10 bg-black/40 flex gap-2">
                <input
                  type="text"
                  placeholder="Type a message reply..."
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white outline-none focus:border-primary"
                />
                <button type="submit" className="bg-primary p-2.5 rounded-xl text-white flex items-center justify-center">
                  <span className="material-symbols-outlined text-sm">send</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Support Ticket Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-6 z-50">
          <div className="glass-card max-w-md w-full p-8 rounded-3xl border border-white/10 bg-[#12111a]">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-bold text-base">Open Support Ticket</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-white/60 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleCreateTicket} className="space-y-4 text-xs">
              <div>
                <label className="block uppercase text-white/50 font-bold mb-1">Subject *</label>
                <input
                  type="text"
                  placeholder="Summary of issue..."
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white outline-none focus:border-primary"
                  required
                />
              </div>

              <div>
                <label className="block uppercase text-white/50 font-bold mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white outline-none focus:border-primary"
                >
                  <option value="refund">Refund Request</option>
                  <option value="scam">Scam / Fraud Report</option>
                  <option value="harassment">Harassment Report</option>
                  <option value="tech">Technical Support</option>
                  <option value="account">Account Support</option>
                  <option value="general">General Enquiry</option>
                </select>
              </div>

              <div>
                <label className="block uppercase text-white/50 font-bold mb-1">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white outline-none focus:border-primary"
                >
                  <option value="low">Low Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="high">High Priority</option>
                  <option value="critical">Critical (Urgent)</option>
                </select>
              </div>

              <div>
                <label className="block uppercase text-white/50 font-bold mb-1">Description *</label>
                <textarea
                  placeholder="Provide detailed explanation..."
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  rows={4}
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white outline-none focus:border-primary resize-none"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submitLoading}
                className="w-full bg-primary py-3.5 rounded-xl font-bold text-white hover:bg-primary-container"
              >
                {submitLoading ? "Submitting..." : "Submit Support Ticket"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SupportCenter;
