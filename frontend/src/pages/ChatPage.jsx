import React, { useEffect, useState, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import axios from "axios";
import useAuthStore from "../store/authStore";
import useSocketStore from "../store/socketStore";

const API_URL = import.meta.env.VITE_API_URL;

const ChatPage = () => {
  const { token, user } = useAuthStore();
  const { socket, onlineUsers } = useSocketStore();

  const [searchParams, setSearchParams] = useSearchParams();

  const [chats, setChats] = useState([]);
  const [messages, setMessages] = useState([]);
  const [contact, setContact] = useState(null);

  const [messageText, setMessageText] = useState("");
  const [attachment, setAttachment] = useState(null);

  const [activeChatId, setActiveChatId] = useState(
    searchParams.get("chatId") || null,
  );

  const [otherUserTyping, setOtherUserTyping] = useState(false);

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const activeChat = chats.find(
    (chat) => String(chat.id) === String(activeChatId),
  );

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  };

  const fetchChats = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/chats`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setChats(res.data);

      if (!activeChatId && res.data.length > 0) {
        setActiveChatId(res.data[0].id.toString());
      }
    } catch (error) {
      console.error(error);
    }
  };

  const fetchMessages = async (chatId) => {
    try {
      const res = await axios.get(`${API_URL}/api/chats/${chatId}/messages`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setMessages(res.data);
      scrollToBottom();
    } catch (error) {
      console.error(error);
    }
  };

  const fetchContact = async (chatId) => {
    try {
      const res = await axios.get(`${API_URL}/api/chats/${chatId}/contact`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setContact(res.data);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    if (token) fetchChats();
  }, [token]);

  useEffect(() => {
    if (!activeChatId || !socket) return;

    socket.emit("join_chat", activeChatId);

    fetchMessages(activeChatId);
    fetchContact(activeChatId);

    return () => {
      socket.emit("leave_chat", activeChatId);
    };
  }, [activeChatId, socket]);

  useEffect(() => {
    if (!socket) return;

    const handleReceiveMessage = ({ chatId, message }) => {
      if (String(chatId) === String(activeChatId)) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === message.id)) return prev;
          return [...prev, message];
        });
        scrollToBottom();
      }
      fetchChats();
    };

    const handleChatTyping = ({ chatId }) => {
      if (String(chatId) === String(activeChatId)) {
        setOtherUserTyping(true);
      }
    };

    const handleChatStopTyping = ({ chatId }) => {
      if (String(chatId) === String(activeChatId)) {
        setOtherUserTyping(false);
      }
    };

    const handleMessagesSeen = ({ chatId }) => {
      if (String(chatId) === String(activeChatId)) {
        setMessages((prev) =>
          prev.map((msg) => ({
            ...msg,
            seen: 1,
          }))
        );
      }
    };

    socket.on("receive_message", handleReceiveMessage);
    socket.on("chat_typing", handleChatTyping);
    socket.on("chat_stop_typing", handleChatStopTyping);
    socket.on("messages_seen", handleMessagesSeen);

    return () => {
      socket.off("receive_message", handleReceiveMessage);
      socket.off("chat_typing", handleChatTyping);
      socket.off("chat_stop_typing", handleChatStopTyping);
      socket.off("messages_seen", handleMessagesSeen);
    };
  }, [socket, activeChatId]);

  const handleTyping = () => {
    if (!socket || !activeChatId) return;

    socket.emit("chat_typing", {
      chatId: activeChatId,
    });

    clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("chat_stop_typing", {
        chatId: activeChatId,
      });
    }, 1500);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!messageText.trim() && !attachment) return;

    try {
      const formData = new FormData();

      if (messageText.trim()) {
        formData.append("message", messageText);
      }

      if (attachment) {
        formData.append("attachment", attachment);
      }

      const res = await axios.post(
        `${API_URL}/api/chats/${activeChatId}/messages`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      socket.emit("send_message", {
        chatId: activeChatId,
        message: res.data,
      });

      setMessageText("");
      setAttachment(null);

      fetchChats();
      scrollToBottom();
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="min-h-screen pt-20 bg-background text-white px-6">
      <div className="h-[calc(100vh-90px)] flex rounded-2xl md:rounded-3xl overflow-hidden border border-white/10 bg-[#0b0814]">
        {/* LEFT CHAT LIST */}
        <div
          className={`
    ${activeChatId ? "hidden md:flex" : "flex"}
    w-full md:w-[340px] md:min-w-[340px]
    border-r border-white/10
    bg-black/30
    flex-col
  `}
        >
          <div className="p-5 border-b border-white/10">
            <h2 className="font-bold text-xl">Messages</h2>
          </div>

          <div className="overflow-y-auto h-full p-3 space-y-2">
            {chats.map((chat) => (
              <div
                key={chat.id}
                onClick={() => {
                  setActiveChatId(chat.id.toString());
                  setSearchParams({ chatId: chat.id.toString() });
                }}
                className={`p-3 rounded-2xl cursor-pointer ${
                  String(chat.id) === String(activeChatId)
                    ? "bg-primary/20"
                    : "hover:bg-white/5"
                }`}
              >
                <div className="flex gap-3">
                  <img
                    src={chat.other_user_photo || "/default-avatar.png"}
                    className="w-12 h-12 rounded-full object-cover"
                  />

                  <div className="flex-1">
                    <h4 className="font-semibold">{chat.other_user_name}</h4>
                    <p className="text-xs opacity-70 truncate">
                      {chat.last_message || "No messages"}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* CENTER CHAT */}
        <div
          className={`
    ${!activeChatId ? "hidden md:flex" : "flex"}
    flex-1 min-w-0 flex-col
  `}
        >
          {/* TOP */}
          {activeChat && (
            <div className="h-20 border-b border-white/10 px-6 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    setActiveChatId(null);
                    window.history.back();
                  }}
                  className="md:hidden mr-2"
                  aria-label="Back"
                >
                  ←
                </button>
                <img
                  src={activeChat.other_user_photo}
                  className="w-12 h-12 rounded-full"
                />

                <div>
                  <h3>{activeChat.other_user_name}</h3>
                  <p className="text-xs opacity-60">
                    {onlineUsers[activeChat.other_user_id]
                      ? "Online"
                      : "Offline"}
                  </p>
                </div>
              </div>

              {contact?.phone && (
                <a
                  href={`tel:${contact.phone}`}
                  className="px-4 py-2 bg-primary rounded-xl"
                >
                  Call Seller
                </a>
              )}
            </div>
          )}

          {/* MESSAGES */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-thin">
            {messages.map((msg) => {
              const mine = msg.sender_id === user.id;

              return (
                <div
                  key={msg.id}
                  className={`flex ${mine ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] md:max-w-[420px] min-w-[120px] p-4 rounded-2xl ${
                      mine ? "bg-primary" : "bg-white/5 border border-white/10"
                    }`}
                  >
                    {msg.message && <p>{msg.message}</p>}

                    {msg.attachment && (
                      <a
                        href={msg.attachment}
                        target="_blank"
                        rel="noreferrer"
                        className="underline text-xs mt-2 block"
                      >
                        View attachment
                      </a>
                    )}

                    <div className="text-[10px] mt-2 opacity-70">
                      {new Date(msg.created_at).toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              );
            })}

            {otherUserTyping && <p className="text-xs opacity-60">typing...</p>}

            <div ref={messagesEndRef}></div>
          </div>

          {/* INPUT */}
          <form
            onSubmit={handleSendMessage}
            className="p-3 md:p-4 border-t border-white/10 flex items-center gap-2 md:gap-3 bg-black/20 sticky bottom-0 z-20"
            style={{ backdropFilter: "blur(6px)" }}
          >
            <label className="cursor-pointer px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-sm">
              Attach
              <input
                type="file"
                onChange={(e) => setAttachment(e.target.files[0])}
                className="hidden"
              />
            </label>

            <input
              type="text"
              value={messageText}
              onChange={(e) => {
                setMessageText(e.target.value);
                handleTyping();
              }}
              className="flex-1 min-w-0 px-3 md:px-4 py-3 rounded-xl bg-white/5 text-sm"
              placeholder="Type your message..."
            />

            <button className="px-5 py-3 bg-primary rounded-xl flex-shrink-0">
              Send
            </button>
          </form>
        </div>

        {/* RIGHT PANEL */}
        {activeChat && (
          <div className="hidden xl:block w-[320px] min-w-[320px] border-l border-white/10 p-5 bg-black/30 overflow-y-auto">
            <h3 className="font-bold mb-4">Item Details</h3>

            <div className="rounded-2xl overflow-hidden mb-4">
              <img
                src={(() => {
                  try {
                    if (!activeChat?.listing_images) return "";

                    if (typeof activeChat.listing_images === "string") {
                      if (activeChat.listing_images.startsWith("[")) {
                        return JSON.parse(activeChat.listing_images)[0];
                      }

                      return activeChat.listing_images;
                    }

                    if (Array.isArray(activeChat.listing_images)) {
                      return activeChat.listing_images[0];
                    }

                    return "";
                  } catch {
                    return "";
                  }
                })()}
                className="w-full h-48 object-cover"
              />
            </div>

            <h4 className="font-semibold">{activeChat.listing_title}</h4>
            <p className="text-primary font-bold mt-2">
              ₹{activeChat.listing_price}
            </p>

            <Link
              to={`/listings/${activeChat.listing_id}`}
              className="block mt-4 text-center bg-white/10 py-3 rounded-xl"
            >
              View Listing
            </Link>

            <div className="mt-8 space-y-3 text-sm opacity-70">
              <p>• Meet in public campus areas</p>
              <p>• Inspect before payment</p>
              <p>• Avoid advance scams</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatPage;
