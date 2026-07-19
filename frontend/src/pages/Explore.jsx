import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ListingCard from "../components/ListingCard";
import axios from "axios";
import useAuthStore from "../store/authStore";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const Explore = () => {
  const { token } = useAuthStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const [listings, setListings] = useState([]);
  const [categories, setCategories] = useState([]);
  const [universities, setUniversities] = useState([]);

  // Filter States
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [selectedUni, setSelectedUni] = useState(
    searchParams.get("university_id") || "",
  );
  const [selectedCat, setSelectedCat] = useState(
    searchParams.get("category_id") || "",
  );
  const [type, setType] = useState(searchParams.get("type") || "");
  const [condition, setCondition] = useState(
    searchParams.get("condition_status") || "",
  );
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("latest");

  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [showVerifiedOnly, setShowVerifiedOnly] = useState(false);

  // Sync search query from URL parameter if it changes
  useEffect(() => {
    const s = searchParams.get("search");
    if (s !== null) setSearch(s);
  }, [searchParams]);

  useEffect(() => {
    // Fetch categories and universities list
    axios
      .get(`${API_URL}/api/categories`)
      .then((res) => setCategories(res.data))
      .catch((err) => console.error(err));
    axios
      .get(`${API_URL}/api/universities`)
      .then((res) => setUniversities(res.data))
      .catch((err) => console.error(err));
  }, []);

  const fetchFilteredListings = () => {
    setLoading(true);
    const params = {};
    if (search) params.search = search;
    if (selectedUni) params.university_id = selectedUni;
    if (selectedCat) params.category_id = selectedCat;
    if (type) params.type = type;
    if (condition) params.condition_status = condition;
    if (minPrice) params.min_price = minPrice;
    if (maxPrice) params.max_price = maxPrice;
    if (sort) params.sort = sort;
    if (showVerifiedOnly) params.verified_only = true;

    setSearchParams(params);

    axios
      .get(`${API_URL}/api/listings`, {
        params,
        headers: token
          ? {
              Authorization: `Bearer ${token}`,
            }
          : {},
      })
      .then((res) => {
        setListings(res.data);
      })
      .catch((err) => {
        console.error("Error fetching listings:", err);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchFilteredListings();
  }, [
    search,
    selectedUni,
    selectedCat,
    type,
    condition,
    minPrice,
    maxPrice,
    sort,
  ]);

  const handleClearFilters = () => {
    setSearch("");
    setSelectedUni("");
    setSelectedCat("");
    setType("");
    setCondition("");
    setMinPrice("");
    setMaxPrice("");
    setSort("latest");
    setSearchParams({});
  };

  return (
    <div className="relative min-h-screen bg-background text-on-background pt-24 pb-12 px-6 md:px-12">
      <div className="blob top-10 left-0"></div>
      <div className="blob bottom-0 right-0"></div>

      {/* Mobile top controls */}
      <div className="lg:hidden mb-5 flex gap-3">
        <button
          onClick={() => setMobileFiltersOpen(true)}
          className="flex-1 bg-primary py-3 rounded-xl font-semibold"
        >
          Filters
        </button>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="flex-1 bg-surface-container border border-white/10 rounded-xl px-3"
        >
          <option value="latest">Latest</option>
          <option value="popular">Popular</option>
          <option value="price_asc">Low → High</option>
          <option value="price_desc">High → Low</option>
        </select>
      </div>
      <div className="max-w-7xl mx-auto relative z-10 flex flex-col lg:flex-row gap-8">
        {/* Filter Sidebar */}
        <aside
          className={`
    fixed lg:relative inset-y-0 left-0 z-50 lg:z-auto
    w-[88%] sm:w-[380px] lg:w-80
    transform transition-transform duration-300
    ${mobileFiltersOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
    flex-shrink-0
  `}
        >
          <div className="glass-card p-6 rounded-3xl border border-white/10 sticky top-24">
            <div className="flex justify-between items-center mb-6 pb-2 border-b border-white/5">
              <span className="font-bold text-base flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-lg">
                  filter_alt
                </span>
                Filters
              </span>
              <button
                onClick={handleClearFilters}
                className="text-xs text-primary font-semibold hover:underline"
              >
                Clear All
              </button>
              <button
                onClick={() => setMobileFiltersOpen(false)}
                className="lg:hidden text-xl"
              >
                ✕
              </button>
            </div>

            <div className="space-y-6">
              {/* Search */}
              <div>
                <label className="block text-xs font-bold text-tertiary uppercase tracking-wider mb-2">
                  Search keywords
                </label>
                <div className="bg-surface-container px-3 py-2 rounded-xl flex items-center gap-2 border border-white/5">
                  <span className="material-symbols-outlined text-on-surface-variant text-base">
                    search
                  </span>
                  <input
                    type="text"
                    placeholder="Keywords..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="bg-transparent border-none outline-none focus:ring-0 text-sm placeholder:text-on-surface-variant/50 w-full"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-tertiary uppercase tracking-wider mb-2">
                  Verified Sellers
                </label>

                <button
                  onClick={() => setShowVerifiedOnly(!showVerifiedOnly)}
                  className={`w-full py-3 rounded-xl border ${
                    showVerifiedOnly
                      ? "bg-primary border-primary"
                      : "bg-surface-container border-white/10"
                  }`}
                >
                  {showVerifiedOnly ? "Verified Only" : "All Sellers"}
                </button>
              </div>

              {/* Listing Type */}
              <div>
                <label className="block text-xs font-bold text-tertiary uppercase tracking-wider mb-2">
                  Listing Type
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => setType("")}
                    className={`py-2 text-xs rounded-xl font-bold transition-all border ${type === "" ? "bg-primary text-on-background border-primary" : "bg-surface-container text-on-surface-variant border-transparent"}`}
                  >
                    All
                  </button>
                  <button
                    onClick={() => setType("sell")}
                    className={`py-2 text-xs rounded-xl font-bold transition-all border ${type === "sell" ? "bg-primary text-on-background border-primary" : "bg-surface-container text-on-surface-variant border-transparent"}`}
                  >
                    Buy
                  </button>
                  <button
                    onClick={() => setType("rent")}
                    className={`py-2 text-xs rounded-xl font-bold transition-all border ${type === "rent" ? "bg-primary text-on-background border-primary" : "bg-surface-container text-on-surface-variant border-transparent"}`}
                  >
                    Rent
                  </button>
                </div>
              </div>

              {/* University */}
              <div>
                <label className="block text-xs font-bold text-tertiary uppercase tracking-wider mb-2">
                  Campus
                </label>
                <select
                  value={selectedUni}
                  onChange={(e) => setSelectedUni(e.target.value)}
                  className="w-full bg-surface-container border border-white/10 text-on-background rounded-xl p-3 focus:border-primary focus:ring-1 focus:ring-primary text-xs font-semibold"
                >
                  <option value="">All Campuses</option>
                  {universities.map((uni) => (
                    <option key={uni.id} value={uni.id}>
                      {uni.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs font-bold text-tertiary uppercase tracking-wider mb-2">
                  Category
                </label>
                <select
                  value={selectedCat}
                  onChange={(e) => setSelectedCat(e.target.value)}
                  className="w-full bg-surface-container border border-white/10 text-on-background rounded-xl p-3 focus:border-primary focus:ring-1 focus:ring-primary text-xs font-semibold"
                >
                  <option value="">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Condition */}
              <div>
                <label className="block text-xs font-bold text-tertiary uppercase tracking-wider mb-2">
                  Item Condition
                </label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  className="w-full bg-surface-container border border-white/10 text-on-background rounded-xl p-3 focus:border-primary focus:ring-1 focus:ring-primary text-xs font-semibold"
                >
                  <option value="">Any Condition</option>
                  <option value="new">New</option>
                  <option value="like_new">Like New</option>
                  <option value="good">Good</option>
                  <option value="fair">Fair</option>
                  <option value="poor">Poor</option>
                </select>
              </div>

              {/* Price Range */}
              <div>
                <label className="block text-xs font-bold text-tertiary uppercase tracking-wider mb-2">
                  Price Limit
                </label>
                <div className="flex gap-2 items-center">
                  <input
                    type="number"
                    placeholder="Min"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className="w-full bg-surface-container border border-white/10 text-on-background rounded-xl p-2.5 focus:border-primary text-xs text-center"
                  />
                  <span className="text-on-surface-variant/40 text-xs">to</span>
                  <input
                    type="number"
                    placeholder="Max"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="w-full bg-surface-container border border-white/10 text-on-background rounded-xl p-2.5 focus:border-primary text-xs text-center"
                  />
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Listings Display Grid */}
        <section className="flex-grow">
          <div className="flex flex-wrap gap-2 mb-5">
  {search && (
    <span className="px-3 py-1 rounded-full bg-primary/20 text-xs">
      {search}
    </span>
  )}

  {type && (
    <span className="px-3 py-1 rounded-full bg-primary/20 text-xs">
      {type}
    </span>
  )}

  {condition && (
    <span className="px-3 py-1 rounded-full bg-primary/20 text-xs">
      {condition}
    </span>
  )}
</div>
          {/* Header & Sorters */}
          <div className="flex justify-between items-center mb-6">
            <span className="text-sm font-semibold text-on-surface-variant">
              Showing{" "}
              <span className="text-on-background font-bold">
                {listings.length}
              </span>{" "}
              listings
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-on-surface-variant font-semibold">
                Sort:
              </span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="bg-surface-container border border-white/10 text-on-background rounded-xl px-3 py-2 focus:border-primary text-xs font-semibold"
              >
                <option value="latest">Latest first</option>
                <option value="popular">Popularity</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div
                  key={i}
                  className="glass-card flex flex-col p-4 rounded-3xl h-80 animate-pulse border border-white/5"
                >
                  <div className="w-full aspect-[4/3] rounded-2xl bg-surface-container-highest mb-4"></div>
                  <div className="w-2/3 h-5 bg-surface-container-highest rounded mb-2"></div>
                  <div className="w-1/3 h-4 bg-surface-container-highest rounded"></div>
                </div>
              ))}
            </div>
          ) : listings.length === 0 ? (
            <div className="glass-card p-16 rounded-3xl border border-white/10 text-center">
              <span className="material-symbols-outlined text-[64px] text-on-surface-variant/40 mb-4">
                search_off
              </span>
              <h3 className="text-lg font-bold mb-2">No listings found</h3>
              <p className="text-sm text-on-surface-variant/70 max-w-sm mx-auto">
                No items match your filter criteria. Try clearing search
                keywords or choosing another category.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {listings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default Explore;
