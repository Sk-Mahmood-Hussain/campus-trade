import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import useAuthStore from "../store/authStore";

const CreateListing = () => {
  const { token } = useAuthStore();
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = Boolean(id);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [type, setType] = useState("sell");
  const [condition, setCondition] = useState("good");
  const [price, setPrice] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");
  const [hourlyRate, setHourlyRate] = useState("");
  const [dailyRate, setDailyRate] = useState("");
  const [weeklyRate, setWeeklyRate] = useState("");
  const [securityDeposit, setSecurityDeposit] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");
  const [campusPickup, setCampusPickup] = useState(false);
  const [localDelivery, setLocalDelivery] = useState(false);
  const [existingImages, setExistingImages] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(null);

  useEffect(() => {
    if (!token) return;

    const fetchCategories = async () => {
      try {
        const res = await axios.get(
          `${import.meta.env.VITE_API_URL}/api/categories`,
        );
        setCategories(res.data);
      } catch (err) {
        console.error("Failed to load categories", err);
      } finally {
        setLoadingCategories(false);
      }
    };

    fetchCategories();
  }, [token]);

  useEffect(() => {
    if (!isEditMode) return;

    const fetchListing = async () => {
      try {
        const res = await axios.get(
          `${import.meta.env.VITE_API_URL}/api/listings/${id}`,
        );

        const listing = res.data;

        setTitle(listing.title || "");
        setDescription(listing.description || "");
        setCategory(listing.category_id || "");
        setType(listing.type || "sell");
        setCondition(listing.condition_status || "good");
        setPrice(listing.price || "");
        setOriginalPrice(listing.original_price || "");
        setHourlyRate(listing.hourly_rate || "");
        setDailyRate(listing.daily_rate || "");
        setWeeklyRate(listing.weekly_rate || "");
        setSecurityDeposit(listing.security_deposit || "");
        setPickupAddress(listing.pickup_address || "");
        setCampusPickup(Boolean(listing.campus_pickup));
        setLocalDelivery(Boolean(listing.local_delivery));
        setUpdatedAt(listing.updated_at || listing.created_at);

        let parsed = [];
        try {
          if (typeof listing.images === "string") {
            parsed = JSON.parse(listing.images);
          } else if (Array.isArray(listing.images)) {
            parsed = listing.images;
          }
        } catch {
          parsed = [];
        }
        setExistingImages(parsed);
      } catch (err) {
        console.error("Failed to fetch listing for edit", err);
      }
    };

    fetchListing();
  }, [id, isEditMode]);

  const newFilePreviews = useMemo(
    () => newFiles.map((file) => URL.createObjectURL(file)),
    [newFiles]
  );

  useEffect(() => {
    return () => {
      newFilePreviews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [newFilePreviews]);

  const allPreviews = useMemo(() => {
    return [
      ...existingImages.map((url, index) => ({ type: "existing", src: url, originalIndex: index })),
      ...newFilePreviews.map((url, index) => ({ type: "new", src: url, originalIndex: index })),
    ];
  }, [existingImages, newFilePreviews]);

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
    setCampusPickup(false);
    setLocalDelivery(false);
    setSelectedImageIndex(0);
    setExistingImages([]);
    setNewFiles([]);
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (existingImages.length + newFiles.length + files.length > 6) {
      return alert("You can upload up to 6 photos in total.");
    }
    setNewFiles((current) => [...current, ...files]);
  };

  const handleSelectMainImage = (index) => {
    setSelectedImageIndex(index);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const dropped = Array.from(e.dataTransfer.files || []);
    const imageFiles = dropped.filter((file) => file.type.startsWith("image/"));
    if (existingImages.length + newFiles.length + imageFiles.length > 6) {
      return alert("You can upload up to 6 photos in total.");
    }
    setNewFiles((current) => [...current, ...imageFiles]);
  };

  const removeImage = (previewItem) => {
    if (previewItem.type === "existing") {
      setExistingImages((current) => current.filter((_, idx) => idx !== previewItem.originalIndex));
    } else {
      setNewFiles((current) => current.filter((_, idx) => idx !== previewItem.originalIndex));
    }
    if (selectedImageIndex >= allPreviews.length - 1) {
      setSelectedImageIndex(Math.max(0, allPreviews.length - 2));
    }
  };

  const handleGenerateAiDescription = async () => {
    if (!title) {
      return alert("Please enter a product title first.");
    }

    const catName =
      categories.find((c) => c.id === parseInt(category))?.name || "";
    setAiLoading(true);

    try {
      const res = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/listings/generate-description`,
        { title, category: catName, condition },
        { headers: { Authorization: `Bearer ${token}` } },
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

  const handleCreateListing = async (e) => {
    e.preventDefault();

    if (existingImages.length === 0 && newFiles.length === 0) {
      return alert("Please upload at least one image of your item.");
    }

    if (type === "sell" && !originalPrice) {
      return alert("Original Price is required for sell listings.");
    }

    if (!pickupAddress) {
      return alert("Pickup Address is required.");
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
    formData.append("campus_pickup", campusPickup ? "true" : "false");
    formData.append("local_delivery", localDelivery ? "true" : "false");
    formData.append("existing_images", JSON.stringify(existingImages));

    newFiles.forEach((img) => formData.append("images", img));

    try {
      if (isEditMode) {
        // UPDATE EXISTING LISTING
        await axios.put(
          `${import.meta.env.VITE_API_URL}/api/listings/${id}`,
          formData,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "multipart/form-data",
            },
          }
        );
        alert("Listing updated successfully!");
      } else {
        // CREATE NEW LISTING
        await axios.post(
          `${import.meta.env.VITE_API_URL}/api/listings`,
          formData,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "multipart/form-data",
            },
          }
        );
        alert("Listing created successfully!");
      }

      resetForm();
      navigate("/seller-dashboard");
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Failed to save listing.");
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleSaveDraft = () => {
    const draft = {
      title,
      description,
      category,
      type,
      condition,
      price,
      originalPrice,
      hourlyRate,
      dailyRate,
      weeklyRate,
      securityDeposit,
      pickupAddress,
      campusPickup,
      localDelivery,
    };
    localStorage.setItem("createListingDraft", JSON.stringify(draft));
    alert("Draft saved locally.");
  };

  const handleCancel = () => {
    if (existingImages.length > 0 || newFiles.length > 0 || title.trim() || description.trim()) {
      if (
        !window.confirm(
          "Are you sure you want to cancel? Any unsaved images or form details will be discarded."
        )
      ) {
        return;
      }
    }
    navigate(-1);
  };

  return (
    <div className="min-h-screen bg-background text-on-background pt-24 pb-12 px-6 md:px-12">
      <div className="max-w-7xl mx-auto">
        <div className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold mb-3">
              {isEditMode ? "Edit Campus Listing" : "Create a Premium Listing"}
            </h1>
            <p className="text-sm text-on-surface-variant max-w-2xl">
              Upload your item, set pricing, and publish your listing to the
              CampusTrade marketplace.
            </p>
          </div>
          {isEditMode && updatedAt && (
            <div className="px-4 py-2 rounded-2xl bg-white/5 border border-white/10 text-xs text-white/70 self-start md:self-auto">
              <span className="text-primary font-bold">Last Updated:</span>{" "}
              {new Date(updatedAt).toLocaleDateString(undefined, {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </div>
          )}
        </div>

        <form
          onSubmit={handleCreateListing}
          className="grid gap-6 lg:grid-cols-[1.1fr_1.6fr]"
        >
          <div className="glass-card rounded-3xl border border-white/10 bg-white/5 p-6 shadow-xl">
            <div
              className="relative rounded-3xl border-2 border-dashed border-white/10 bg-white/5 p-6 text-center transition hover:border-primary/50"
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
            >
              <div className="mb-4 text-on-surface-variant">
                Drag & drop photos here or browse to upload.
              </div>
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleFileChange}
                className="mx-auto mb-4 block w-full cursor-pointer rounded-2xl border border-white/10 bg-surface-container/80 py-4 text-xs text-on-background file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-primary file:text-on-background hover:file:bg-primary/90"
              />
              <p className="text-xs text-on-surface-variant">
                Add up to 6 photos. High-quality photos help your listing stand out.
              </p>
            </div>

            {allPreviews.length > 0 && (
              <div className="mt-6 space-y-4">
                <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-surface-container">
                  <img
                    src={allPreviews[selectedImageIndex]?.src || allPreviews[0]?.src}
                    alt="Selected preview"
                    className="w-full h-72 object-cover"
                  />
                  <div className="absolute left-4 top-4 rounded-full bg-black/60 px-3 py-1 text-xs uppercase tracking-[0.18em] text-white">
                    MAIN
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs text-on-surface-variant">
                  <span>
                    {allPreviews.length} photo{allPreviews.length === 1 ? "" : "s"}
                  </span>
                  <span>
                    {selectedImageIndex + 1} of {allPreviews.length}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {allPreviews.map((item, index) => (
                    <div
                      key={`${item.type}-${item.originalIndex}`}
                      onClick={() => handleSelectMainImage(index)}
                      className={`relative overflow-hidden rounded-3xl border cursor-pointer ${
                        selectedImageIndex === index
                          ? "border-primary ring-2 ring-primary/40"
                          : "border-white/10 hover:border-white/30"
                      }`}
                    >
                      <img
                        src={item.src}
                        alt={`Preview ${index + 1}`}
                        className="h-24 w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeImage(item);
                        }}
                        className="absolute right-2 top-2 rounded-full bg-black/70 hover:bg-black p-1 text-white transition-colors"
                      >
                        <span className="material-symbols-outlined text-sm">
                          close
                        </span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-8 rounded-3xl border border-white/10 bg-white/5 p-6">
              <h2 className="text-lg font-semibold mb-4">Trust & Safety</h2>
              <p className="text-sm text-on-surface-variant mb-4">
                CampusTrade protects buyers and sellers with verified student
                IDs and secure messaging.
              </p>
              <ul className="space-y-3 text-sm">
                <li className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-primary">
                    verified
                  </span>
                  Verified campus listings only.
                </li>
                <li className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-primary">
                    payments
                  </span>
                  Secure transaction guidance for buyers and sellers.
                </li>
                <li className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-primary">
                    support
                  </span>
                  In-app support for listing questions.
                </li>
              </ul>
            </div>
          </div>

          <div className="space-y-6">
            <div className="glass-card rounded-3xl border border-white/10 bg-white/5 p-6 shadow-xl">
              <div className="grid gap-6">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-tertiary mb-2">
                    Listing Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Physics textbook, like-new condition"
                    className="w-full rounded-3xl border border-white/10 bg-surface-container px-4 py-4 text-sm text-on-background focus:border-primary focus:outline-none"
                    required
                  />
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-tertiary mb-2">
                      Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full rounded-3xl border border-white/10 bg-surface-container px-4 py-4 text-sm text-on-background focus:border-primary focus:outline-none"
                      required
                    >
                      <option value="">Select category</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-tertiary mb-2">
                      Condition
                    </label>
                    <select
                      value={condition}
                      onChange={(e) => setCondition(e.target.value)}
                      className="w-full rounded-3xl border border-white/10 bg-surface-container px-4 py-4 text-sm text-on-background focus:border-primary focus:outline-none"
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
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold uppercase tracking-wider text-tertiary mb-2">
                      Description
                    </label>
                    <button
                      type="button"
                      onClick={handleGenerateAiDescription}
                      disabled={aiLoading}
                      className="text-xs font-bold text-primary hover:underline disabled:opacity-50"
                    >
                      {aiLoading ? "Generating..." : "Generate with AI"}
                    </button>
                  </div>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={8}
                    placeholder="Describe your item, condition, and use case for buyers."
                    className="w-full rounded-3xl border border-white/10 bg-surface-container px-4 py-4 text-sm text-on-background focus:border-primary focus:outline-none resize-none"
                    required
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setType("sell")}
                    className={`rounded-3xl border px-4 py-4 text-sm font-bold ${
                      type === "sell"
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-white/10 bg-surface-container text-on-background"
                    }`}
                  >
                    Sell
                  </button>
                  <button
                    type="button"
                    onClick={() => setType("rent")}
                    className={`rounded-3xl border px-4 py-4 text-sm font-bold ${
                      type === "rent"
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-white/10 bg-surface-container text-on-background"
                    }`}
                  >
                    Rent
                  </button>
                </div>
              </div>
            </div>

            <div className="glass-card rounded-3xl border border-white/10 bg-white/5 p-6 shadow-xl">
              <h2 className="text-lg font-semibold mb-4">Pricing & Delivery</h2>
              <div className="space-y-6">
                {type === "sell" ? (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-tertiary mb-2">
                        Original Price (₹)
                      </label>
                      <input
                        type="number"
                        value={originalPrice}
                        onChange={(e) => setOriginalPrice(e.target.value)}
                        placeholder="₹700"
                        className="w-full rounded-3xl border border-white/10 bg-surface-container px-4 py-4 text-sm text-on-background focus:border-primary focus:outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-tertiary mb-2">
                        Selling Price (₹)
                      </label>
                      <input
                        type="number"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        placeholder="₹500"
                        className="w-full rounded-3xl border border-white/10 bg-surface-container px-4 py-4 text-sm text-on-background focus:border-primary focus:outline-none"
                        required
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-tertiary mb-2">
                        Hourly Rate (₹)
                      </label>
                      <input
                        type="number"
                        value={hourlyRate}
                        onChange={(e) => setHourlyRate(e.target.value)}
                        placeholder="₹20"
                        className="w-full rounded-3xl border border-white/10 bg-surface-container px-4 py-4 text-sm text-on-background focus:border-primary focus:outline-none"
                        required
                      />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-tertiary mb-2">
                          Daily Rate (₹)
                        </label>
                        <input
                          type="number"
                          value={dailyRate}
                          onChange={(e) => setDailyRate(e.target.value)}
                          placeholder="₹200"
                          className="w-full rounded-3xl border border-white/10 bg-surface-container px-4 py-4 text-sm text-on-background focus:border-primary focus:outline-none"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-tertiary mb-2">
                          Weekly Rate (₹)
                        </label>
                        <input
                          type="number"
                          value={weeklyRate}
                          onChange={(e) => setWeeklyRate(e.target.value)}
                          placeholder="₹1200"
                          className="w-full rounded-3xl border border-white/10 bg-surface-container px-4 py-4 text-sm text-on-background focus:border-primary focus:outline-none"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-tertiary mb-2">
                        Security Deposit (₹)
                      </label>
                      <input
                        type="number"
                        value={securityDeposit}
                        onChange={(e) => setSecurityDeposit(e.target.value)}
                        placeholder="₹500"
                        className="w-full rounded-3xl border border-white/10 bg-surface-container px-4 py-4 text-sm text-on-background focus:border-primary focus:outline-none"
                        required
                      />
                    </div>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="flex cursor-pointer items-center gap-3 rounded-3xl border border-white/10 bg-surface-container px-4 py-4 text-sm">
                    <input
                      type="checkbox"
                      checked={campusPickup}
                      onChange={(e) => setCampusPickup(e.target.checked)}
                      className="h-4 w-4 rounded border-white/10 text-primary focus:ring-primary"
                    />
                    Campus pickup available
                  </label>
                  <label className="flex cursor-pointer items-center gap-3 rounded-3xl border border-white/10 bg-surface-container px-4 py-4 text-sm">
                    <input
                      type="checkbox"
                      checked={localDelivery}
                      onChange={(e) => setLocalDelivery(e.target.checked)}
                      className="h-4 w-4 rounded border-white/10 text-primary focus:ring-primary"
                    />
                    Local delivery available
                  </label>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-tertiary mb-2">
                    Pickup Address
                  </label>
                  <input
                    type="text"
                    value={pickupAddress}
                    onChange={(e) => setPickupAddress(e.target.value)}
                    placeholder="e.g. Campus North Gate, Library Block"
                    className="w-full rounded-3xl border border-white/10 bg-surface-container px-4 py-4 text-sm text-on-background focus:border-primary focus:outline-none"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-white/5 p-6 text-sm md:flex-row md:items-center md:justify-between">
              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  className="rounded-3xl border border-white/10 bg-surface-container px-6 py-3 font-bold text-on-background transition hover:border-primary"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="rounded-3xl border border-red-500/30 bg-red-500/10 px-6 py-3 font-bold text-red-400 transition hover:bg-red-500/20"
                >
                  Cancel
                </button>
              </div>
              <button
                type="submit"
                disabled={submitLoading}
                className="rounded-3xl bg-primary px-8 py-3 text-sm font-bold text-on-background transition hover:bg-primary-container disabled:opacity-50"
              >
                {submitLoading
                  ? isEditMode
                    ? "Updating..."
                    : "Publishing..."
                  : isEditMode
                    ? "Update Listing"
                    : "Publish Now"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateListing;
