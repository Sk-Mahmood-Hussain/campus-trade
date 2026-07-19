import React, { useState } from "react";
import axios from "axios";

const CreateListingModal = ({
  open,
  onClose,
  onSuccess,
  categories,
  token,
}) => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [type, setType] = useState("sell");
  const [condition, setCondition] = useState("good");
  const [price, setPrice] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");
  const [hourlyRate, setHourlyRate] = useState("");
  const [dailyRate, setDailyRate] = useState("");
  const [weeklyRate, setWeeklyRate] = useState("");
  const [securityDeposit, setSecurityDeposit] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");
  const [images, setImages] = useState([]);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  if (!open) return null;

  const handleFileChange = (e) => {
    setImages(Array.from(e.target.files));
  };

  const handleGenerateAiDescription = async () => {
    if (!title) return alert("Please enter a product title first.");

    const categoryName =
      categories.find((c) => c.id === parseInt(category))?.name || "";

    setAiLoading(true);
    try {
      const res = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/listings/generate-description`,
        {
          title,
          category: categoryName,
          condition,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      setDescription(res.data.description);
    } catch (err) {
      console.error(err);
      alert(
        err.response?.data?.message || "Failed to generate AI description.",
      );
    } finally {
      setAiLoading(false);
    }
  };

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setCategory("");
    setType("sell");
    setCondition("good");
    setPrice("");
    setOriginalPrice("");
    setHourlyRate("");
    setDailyRate("");
    setWeeklyRate("");
    setSecurityDeposit("");
    setPickupAddress("");
    setImages([]);
  };

  const handleCreateListing = async (e) => {
    e.preventDefault();

    if (images.length === 0) {
      return alert("Please upload at least one image of your item.");
    }

    setSubmitLoading(true);
    const formData = new FormData();
    formData.append("title", title);
    formData.append("description", description);
    formData.append("category_id", category);
    formData.append("type", type);
    formData.append("condition_status", condition);

    if (type === "sell") {
      formData.append("price", price);
      formData.append("original_price", originalPrice);
    } else {
      formData.append("hourly_rate", hourlyRate);
      formData.append("daily_rate", dailyRate);
      formData.append("weekly_rate", weeklyRate);
      formData.append("security_deposit", securityDeposit);
    }

    formData.append("pickup_address", pickupAddress);
    images.forEach((img) => formData.append("images", img));

    try {
      await axios.post(
        `${import.meta.env.VITE_API_URL}/api/listings`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        },
      );

      alert("Listing created successfully!");
      resetForm();
      onClose();
      onSuccess();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Failed to create listing.");
    } finally {
      setSubmitLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-background/85 backdrop-blur-md flex items-center justify-center p-6 z-50 overflow-y-auto">
      <div className="glass-card max-w-2xl w-full p-8 rounded-[32px] border border-white/10 my-8">
        <div className="flex justify-between items-center mb-6">
          <span className="font-bold text-lg flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-xl">
              add_circle
            </span>
            Post New Listing
          </span>
          <button
            onClick={() => {
              resetForm();
              onClose();
            }}
            className="material-symbols-outlined text-on-surface-variant hover:text-on-background"
          >
            close
          </button>
        </div>

        <form onSubmit={handleCreateListing} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-tertiary uppercase tracking-wider mb-2">
                Item Title
              </label>
              <input
                type="text"
                placeholder="e.g. engineering chemistry book..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-surface-container border border-white/10 text-on-background rounded-xl p-3 focus:border-primary text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-tertiary uppercase tracking-wider mb-2">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-surface-container border border-white/10 text-on-background rounded-xl p-3 focus:border-primary text-xs"
                required
              >
                <option value="">-- Choose Category --</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-tertiary uppercase tracking-wider mb-2">
                Listing Type
              </label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="radio"
                    checked={type === "sell"}
                    onChange={() => setType("sell")}
                    className="text-primary focus:ring-0"
                  />
                  Buy / Sell
                </label>
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="radio"
                    checked={type === "rent"}
                    onChange={() => setType("rent")}
                    className="text-primary focus:ring-0"
                  />
                  Rent / Share
                </label>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-tertiary uppercase tracking-wider mb-2">
                Condition
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="w-full bg-surface-container border border-white/10 text-on-background rounded-xl p-3 focus:border-primary text-xs"
              >
                <option value="new">New</option>
                <option value="like_new">Like New</option>
                <option value="good">Good</option>
                <option value="fair">Fair</option>
                <option value="poor">Poor</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex justify-between items-baseline mb-2">
              <label className="block text-xs font-bold text-tertiary uppercase tracking-wider">
                Item Description
              </label>
              <button
                type="button"
                onClick={handleGenerateAiDescription}
                disabled={aiLoading}
                className="text-xs text-primary font-bold hover:underline flex items-center gap-1 disabled:opacity-50"
              >
                {aiLoading ? (
                  <div className="w-3 h-3 border border-primary border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-sm">
                      auto_awesome
                    </span>
                    Generate with AI
                  </>
                )}
              </button>
            </div>
            <textarea
              placeholder="Describe your item's utility, semester code, details..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="w-full bg-surface-container border border-white/10 text-on-background rounded-xl p-3.5 focus:border-primary text-xs resize-none"
              required
            />
          </div>

          {type === "sell" ? (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-tertiary uppercase tracking-wider mb-2">
                  Original Price (₹)
                </label>
                <input
                  type="number"
                  placeholder="₹700"
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
                  className="w-full bg-surface-container border border-white/10 text-on-background rounded-xl p-3 focus:border-primary text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-tertiary uppercase tracking-wider mb-2">
                  Selling Price (₹)
                </label>
                <input
                  type="number"
                  placeholder="₹500"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full bg-surface-container border border-white/10 text-on-background rounded-xl p-3 focus:border-primary text-xs"
                  required
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold text-tertiary uppercase tracking-wider mb-2">
                  Rental Daily Rate (₹)
                </label>
                <input
                  type="number"
                  placeholder="₹50/day"
                  value={dailyRate}
                  onChange={(e) => setDailyRate(e.target.value)}
                  className="w-full bg-surface-container border border-white/10 text-on-background rounded-xl p-3 focus:border-primary text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-tertiary uppercase tracking-wider mb-2">
                  Refundable Security Deposit (₹)
                </label>
                <input
                  type="number"
                  placeholder="₹1000"
                  value={securityDeposit}
                  onChange={(e) => setSecurityDeposit(e.target.value)}
                  className="w-full bg-surface-container border border-white/10 text-on-background rounded-xl p-3 focus:border-primary text-xs"
                  required
                />
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-tertiary uppercase tracking-wider mb-2">
                Pickup Address
              </label>
              <input
                type="text"
                value={pickupAddress}
                onChange={(e) => setPickupAddress(e.target.value)}
                placeholder="e.g. Campus North Gate, Library Block"
                className="w-full bg-surface-container border border-white/10 text-on-background rounded-xl p-3 focus:border-primary text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-tertiary uppercase tracking-wider mb-2">
                Upload Item Images (Max 5)
              </label>
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleFileChange}
                className="w-full text-xs text-on-surface-variant file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-primary file:text-on-background hover:file:bg-primary/80"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitLoading}
            className="w-full bg-primary text-on-background font-bold text-sm py-4 rounded-xl neon-glow transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {submitLoading ? (
              <div className="w-5 h-5 border-2 border-on-background border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <span className="material-symbols-outlined">publish</span>
                Publish Listing
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateListingModal;
