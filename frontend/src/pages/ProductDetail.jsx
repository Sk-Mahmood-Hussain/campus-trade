import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import useAuthStore from "../store/authStore";
import ListingCard from "../components/ListingCard";
import WishlistButton from "../components/WishlistButton";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

const titleCase = (value = "") =>
  value
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

const formatCondition = (condition) =>
  titleCase((condition || "").replace(/_/g, " "));

const parseImages = (images) => {
  if (!images) return [];
  if (Array.isArray(images)) return images;
  if (typeof images !== "string") return [];

  try {
    if (images.startsWith("[")) {
      return JSON.parse(images);
    }
    return [images];
  } catch {
    return [images];
  }
};

const rentPriceString = (listing) => {
  const rates = [
    { label: "/day", value: listing.daily_rate },
    { label: "/hour", value: listing.hourly_rate },
    { label: "/week", value: listing.weekly_rate },
  ];
  const active = rates.find((rate) => rate.value != null && rate.value !== "");
  return active ? `₹${active.value}${active.label}` : null;
};

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token, user } = useAuthStore();

  const [listing, setListing] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [images, setImages] = useState([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [chatLoading, setChatLoading] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportComment, setReportComment] = useState("");
  const [reportSuccess, setReportSuccess] = useState("");
  const [alreadyReported, setAlreadyReported] = useState(false);
  const [reportCheckLoading, setReportCheckLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("specifications");
  const [zoomOpen, setZoomOpen] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);

  const isOwner = listing && String(listing.seller_id) === String(user?.id);
  const selectedImage = images[selectedImageIndex] || images[0];

  const trackInteraction = async (action) => {
    if (!token || !listing?.id) return;
    try {
      await axios.post(
        `${API_URL}/api/analytics/interaction`,
        { listing_id: listing.id, action },
        { headers: { Authorization: `Bearer ${token}` } },
      );
    } catch (err) {
      console.error("Analytics error:", err);
    }
  };

  const fetchReportStatus = async (listingId) => {
    if (!token) {
      setAlreadyReported(false);
      setReportCheckLoading(false);
      return;
    }
    setReportCheckLoading(true);
    try {
      const res = await axios.get(
        `${API_URL}/api/admin/reports/check/${listingId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      setAlreadyReported(
        Boolean(res.data?.reported || res.data?.already_reported),
      );
    } catch (err) {
      console.error("Report status fetch failed:", err);
      setAlreadyReported(false);
    } finally {
      setReportCheckLoading(false);
    }
  };

  const fetchDetails = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_URL}/api/listings/${id}`);
      const item = res.data;
      setListing(item);
      setWishlisted(Boolean(item.is_wishlisted));
      const parsed = parseImages(item.images);
      setImages(
        parsed.length
          ? parsed
          : [
              "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?q=80&w=600",
            ],
      );
      setSelectedImageIndex(0);

      const recRes = await axios.get(
        `${API_URL}/api/listings/recommendations?category_id=${item.category_id}&listing_id=${id}`,
      );
      let filtered = (recRes.data || []).filter((rec) => rec.id !== item.id);
      if (!filtered.length) {
        try {
          const fallback = await axios.get(
            `${API_URL}/api/listings?category_id=${item.category_id}&limit=4`,
          );
          filtered = (fallback.data || []).filter((rec) => rec.id !== item.id);
        } catch (fallbackError) {
          console.error("Recommendations fallback failed:", fallbackError);
        }
      }
      setRecommendations(filtered);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [id]);

  useEffect(() => {
    if (listing?.id) {
      fetchReportStatus(listing.id);
    }
  }, [listing?.id, token]);

  useEffect(() => {
    setWishlisted(Boolean(listing?.is_wishlisted));
  }, [listing]);

  const cycleImage = (direction) => {
    if (!images.length) return;
    const nextIndex =
      direction === "next"
        ? (selectedImageIndex + 1) % images.length
        : (selectedImageIndex - 1 + images.length) % images.length;
    setSelectedImageIndex(nextIndex);
  };

  const handleStartChat = async () => {
    if (!token) return alert("Please login first.");
    if (!user?.is_verified)
      return alert("Your account must be verified first.");
    if (isOwner) return;
    try {
      setChatLoading(true);
      await trackInteraction("chat");
      const res = await axios.post(
        `${API_URL}/api/chats`,
        { listing_id: listing.id },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      navigate(`/chats?chatId=${res.data.id}`);
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || "Failed to start chat.");
    } finally {
      setChatLoading(false);
    }
  };

  const handleWishlistToggle = async () => {
    if (!token) return alert("Please sign in to wishlist products.");
    if (user && !user.is_verified) {
      return alert(
        "Marketplace actions are locked until your account is verified by an admin.",
      );
    }
    if (!listing) return;
    try {
      await trackInteraction("wishlist");
      if (wishlisted) {
        await axios.delete(`${API_URL}/api/wishlist/${listing.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setWishlisted(false);
      } else {
        await axios.post(
          `${API_URL}/api/wishlist`,
          { listing_id: listing.id },
          { headers: { Authorization: `Bearer ${token}` } },
        );
        setWishlisted(true);
      }
    } catch (error) {
      console.error("Wishlist toggle failed:", error);
    }
  };

  const handleShare = async () => {
    if (!listing) return;
    await trackInteraction("share");
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: listing.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        alert("Link copied to clipboard.");
      }
    } catch (err) {
      console.error("Share failed:", err);
      alert("Unable to share listing.");
    }
  };

  const handleImageZoom = () => {
    setZoomOpen(true);
    trackInteraction("zoom");
  };

  const handleReport = async (e) => {
    e.preventDefault();
    if (!token) return alert("Please login first to report.");
    if (!listing || isOwner) return;
    try {
      await axios.post(
        `${API_URL}/api/admin/reports`,
        {
          listing_id: listing.id,
          reason: reportReason,
          comment: reportComment,
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setAlreadyReported(true);
      setReportSuccess("Report submitted successfully.");
      await trackInteraction("report");
      setTimeout(() => {
        setReportOpen(false);
        setReportReason("");
        setReportComment("");
        setReportSuccess("");
      }, 2000);
    } catch (error) {
      console.error(error);
      alert(
        error.response?.data?.message ||
          "Failed to submit report. Please try again later.",
      );
    }
  };

  const currentPrice =
    listing?.type === "rent"
      ? rentPriceString(listing)
      : listing?.price
        ? `₹${listing.price}`
        : null;
  const showOriginalPrice =
    listing?.type !== "rent" &&
    listing?.original_price != null &&
    listing?.price != null &&
    Number(listing.original_price) > Number(listing.price);
  const discountPercent = showOriginalPrice
    ? Math.round(
        ((listing.original_price - listing.price) / listing.original_price) *
          100,
      )
    : 0;

  if (loading) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-background">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-white">
        Listing not found
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-24 pb-16 bg-background text-white px-4 md:px-8 lg:px-12">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-wrap items-center gap-2 text-sm text-on-surface-variant mb-6">
          <Link to="/marketplace" className="hover:text-white transition">
            Marketplace
          </Link>
          <span className="opacity-50">/</span>
          <Link
            to={`/categories/${encodeURIComponent(listing.category_name || "")}`}
            className="hover:text-white transition"
          >
            {listing.category_name}
          </Link>
          <span className="opacity-50">/</span>
          <span className="text-white/80 truncate max-w-[280px]">
            {listing.title}
          </span>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[55%_45%] gap-8">
          <div className="space-y-6">
            <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-white/[0.04] backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.35)]">
              <img
                src={selectedImage}
                alt={listing.title}
                className="w-full h-[420px] object-cover bg-black"
              />              <button
                onClick={() => setZoomModalOpen(true)}
                className="absolute top-4 right-4 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 border border-white/10 text-on-background shadow-lg"
                aria-label="Zoom photo"
              >
                <span className="material-symbols-outlined text-lg">
                  zoom_in
                </span>
              </button>

              {!isOwner && (
                <WishlistButton
                  listing={listing}
                  className="absolute top-4 right-16 z-20"
                />
              )}

              {images.length > 1 && (
                <>
                  <button
                    onClick={() => cycleImage("prev")}
                    className="absolute top-1/2 left-4 z-20 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-black/50 border border-white/10 text-white hover:bg-black/70 transition"
                    aria-label="Previous image"
                  >
                    ‹
                  </button>
                  <button
                    onClick={() => cycleImage("next")}
                    className="absolute top-1/2 right-4 z-20 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-black/50 border border-white/10 text-white hover:bg-black/70 transition"
                    aria-label="Next image"
                  >
                    ›
                  </button>
                </>
              )}
            </div>

            <div className="flex gap-3 overflow-x-auto pb-2">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`w-20 h-20 rounded-2xl overflow-hidden border transition ${
                    selectedImageIndex === idx
                      ? "border-primary"
                      : "border-white/10"
                  }`}
                >
                  <img
                    src={img}
                    alt={`Thumbnail ${idx + 1}`}
                    className="w-full h-full object-contain bg-black"
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="p-6 rounded-3xl border border-white/10 bg-white/[0.04] backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.35)]">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="space-y-3">
                  <div className="text-sm text-primary uppercase tracking-[0.24em]">
                    {listing.type === "rent" ? "Rent" : "Buy"}
                  </div>
                  <h1 className="text-3xl font-bold leading-tight">
                    {listing.title}
                  </h1>
                  <p className="text-sm opacity-70">{listing.category_name}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <p className="text-xs uppercase opacity-60">Condition</p>
                  <p className="font-semibold">
                    {formatCondition(listing.condition_status)}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase opacity-60">University</p>
                  <p className="font-semibold">{listing.university_name}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-end gap-4 mb-6">
                <div>
                  <p className="text-xs uppercase opacity-60">Price</p>
                  <div className="flex items-baseline gap-3">
                    <span className="text-4xl font-bold text-primary">
                      {currentPrice || "Price unavailable"}
                    </span>
                    {showOriginalPrice && (
                      <span className="text-sm line-through opacity-60">
                        ₹{listing.original_price}
                      </span>
                    )}
                  </div>
                </div>
                {showOriginalPrice && (
                  <div className="rounded-2xl bg-primary/10 px-3 py-2 text-xs font-semibold text-primary">
                    Save {discountPercent}%
                  </div>
                )}
              </div>

              <p className="text-sm opacity-80 leading-relaxed mb-6">
                {listing.description}
              </p>

              <button
                onClick={() => {
                  if (isOwner) {
                    navigate("/seller-dashboard");
                    return;
                  }
                  handleStartChat();
                }}
                disabled={chatLoading}
                className={`w-full py-4 rounded-xl font-bold transition ${
                  chatLoading
                    ? "bg-white/10 text-on-surface-variant cursor-not-allowed"
                    : "bg-primary text-on-background hover:bg-primary-container"
                }`}
              >
                {isOwner
                  ? "Go to Seller Dashboard"
                  : chatLoading
                    ? "Starting..."
                    : "Chat with Seller"}
              </button>

              <div className="grid grid-cols-2 gap-3 mt-4">
                <button
                  onClick={handleShare}
                  className="border border-white/10 py-3 rounded-xl text-sm text-white/90"
                >
                  Share
                </button>

                {!isOwner && (
                  <button
                    onClick={() => {
                      trackInteraction("report");
                      setReportOpen(true);
                    }}
                    disabled={reportCheckLoading || alreadyReported}
                    className="border border-red-500 py-3 rounded-xl text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50 text-red-400"
                  >
                    {reportCheckLoading
                      ? "Checking..."
                      : alreadyReported
                        ? "Already Reported"
                        : "Report"}
                  </button>
                )}
              </div>
            </div>

            <div className="p-6 rounded-3xl border border-white/10 bg-white/[0.04] backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.35)]">
              <div className="flex items-center justify-between gap-4 mb-5">
                <div
                  onClick={() => listing.seller_id && navigate(`/seller/${listing.seller_id}`)}
                  className="flex items-center gap-4 cursor-pointer group"
                >
                  <img
                    src={listing.seller_photo || "/default-avatar.png"}
                    alt={listing.seller_name}
                    className="w-14 h-14 rounded-full object-cover group-hover:ring-2 ring-primary transition"
                  />
                  <div>
                    <p className="text-sm uppercase opacity-60">Seller</p>
                    <h3 className="text-xl font-bold group-hover:text-primary transition">{listing.seller_name}</h3>
                    <p className="text-xs opacity-70">
                      {listing.university_name}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-primary">
                    {parseFloat(listing.seller_rating || 5).toFixed(1)}
                  </p>
                  <p className="text-xs opacity-60">42 Sold</p>
                </div>
              </div>
              <div className="text-sm opacity-75">
                <p>
                  {listing.seller_bio ||
                    "Trusted seller with campus pickup available."}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-16">
          <div className="flex gap-6 border-b border-white/10 overflow-x-auto">
            {["specifications", "shipping", "reviews"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`pb-4 capitalize ${
                  activeTab === tab
                    ? "text-primary border-b-2 border-primary"
                    : "opacity-70"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="py-8">
            {activeTab === "specifications" && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 text-sm opacity-90">
                  <h3 className="font-bold mb-4">Tech Specs</h3>
                  <div className="space-y-3">
                    <p>
                      Condition: {formatCondition(listing.condition_status)}
                    </p>
                    <p>Category: {listing.category_name}</p>
                    <p>Type: {listing.type === "rent" ? "Rent" : "Buy"}</p>
                    {listing.type === "rent" && (
                      <p>
                        Rate:{" "}
                        <span className="font-semibold">
                          {rentPriceString(listing)}
                        </span>
                      </p>
                    )}
                    {listing.type !== "rent" && listing.original_price && (
                      <p>
                        Original Price:{" "}
                        <span className="font-semibold">
                          ₹{listing.original_price}
                        </span>
                      </p>
                    )}
                  </div>
                </div>
                <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 text-sm opacity-90">
                  <h3 className="font-bold mb-4">In the Box</h3>
                  <div className="space-y-3">
                    <p>• Product Unit</p>
                    <p>• Original Accessories</p>
                    <p>• Safe Campus Deal</p>
                  </div>
                </div>
                <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 text-sm opacity-90">
                  <h3 className="font-bold mb-4">Meet on Campus</h3>
                  <p className="mb-4 opacity-80">
                    Arrange a safe pickup close to campus facilities.
                  </p>
                  <div className="space-y-3">
                    <p>
                      <span className="font-semibold">Pickup Address:</span>{" "}
                      {listing.pickup_address || "Campus Main Gate"}
                    </p>
                    <p>• Public place only</p>
                    <p>• Inspect before payment</p>
                    <p>• Avoid advance scams</p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "shipping" && (
              <div className="text-sm opacity-80">
                Seller prefers on-campus safe exchange.
              </div>
            )}

            {activeTab === "reviews" && (
              <div>
                {reviews.length ? (
                  reviews.map((review) => (
                    <div key={review.id}>{review.review}</div>
                  ))
                ) : (
                  <p>No reviews yet.</p>
                )}
              </div>
            )}
          </div>
        </div>

        {recommendations.length > 0 && (
          <section className="mt-16">
            <h2 className="text-3xl font-bold mb-8">More for you</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {recommendations.map((rec) => (
                <ListingCard key={rec.id} listing={rec} />
              ))}
            </div>
          </section>
        )}
      </div>

      {zoomOpen && (
        <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-6">
          <div className="relative w-full max-w-5xl h-full max-h-[90vh]">
            <button
              onClick={() => setZoomOpen(false)}
              className="absolute top-4 right-4 z-20 inline-flex items-center justify-center rounded-full bg-white/10 p-3 text-white hover:bg-white/20"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
            <img
              src={selectedImage}
              alt={listing.title}
              className="w-full h-full object-contain bg-black"
            />
          </div>
        </div>
      )}

      {reportOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-6">
          <div className="w-full max-w-md p-6 rounded-3xl border border-white/10 bg-white/[0.04] backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.35)]">
            <div className="flex items-center justify-between mb-6">
              <button
                onClick={() => navigate(-1)}
                className="inline-flex items-center gap-2 text-sm text-on-surface-variant hover:text-white"
              >
                <span className="material-symbols-outlined">arrow_back</span>
                Back
              </button>
              <button
                onClick={() => setReportOpen(false)}
                className="text-sm opacity-70"
              >
                Close
              </button>
            </div>
            <h2 className="font-bold text-xl mb-6">Report Listing</h2>
            {reportSuccess ? (
              <p className="text-sm text-primary">{reportSuccess}</p>
            ) : (
              <form onSubmit={handleReport} className="space-y-4">
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full p-3 rounded-xl bg-black border border-white/10 text-white"
                  required
                >
                  <option value="">Choose reason</option>
                  <option value="scam">Scam</option>
                  <option value="fake">Fake Product</option>
                  <option value="spam">Spam</option>
                </select>
                <textarea
                  rows="4"
                  value={reportComment}
                  onChange={(e) => setReportComment(e.target.value)}
                  className="w-full p-3 rounded-xl bg-black border border-white/10 text-white"
                  placeholder="Write details..."
                />
                <button
                  type="submit"
                  disabled={alreadyReported}
                  className="w-full bg-red-500 py-3 rounded-xl font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {alreadyReported ? "Already Reported" : "Submit Report"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductDetail;
