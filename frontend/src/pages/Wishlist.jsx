import React, { useEffect } from "react";
import useAuthStore from "../store/authStore";
import useWishlistStore from "../store/wishlistStore";
import ListingCard from "../components/ListingCard";
import VerificationPending from "../components/VerificationPending";

const Wishlist = () => {
  const { token, user } = useAuthStore();
  const { wishlistItems, loading, fetchWishlist } = useWishlistStore();

  useEffect(() => {
    if (token) {
      fetchWishlist(token);
    }
  }, [token, fetchWishlist]);

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-white">
        <p className="font-semibold text-white/70">Please sign in to view your wishlist.</p>
      </div>
    );
  }

  const isProfileIncomplete =
    !user?.university_id || !user?.roll_number || !user?.student_id_card;

  return (
    <div className="relative min-h-screen bg-background text-on-background pt-24 pb-12 px-6 md:px-12">
      <div className="blob top-10 left-0"></div>
      <div className="blob bottom-0 right-0"></div>

      <div className="max-w-7xl mx-auto relative z-10">
        <h1 className="text-3xl md:text-4xl font-bold mb-8">My Wishlist ({wishlistItems.length})</h1>

        {isProfileIncomplete || !user?.is_verified ? (
          <div className="flex justify-center">
            <VerificationPending isProfileIncomplete={isProfileIncomplete} />
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="glass-card p-4 rounded-3xl h-80 animate-pulse border border-white/5"
              >
                <div className="w-full aspect-[4/3] bg-surface-container rounded-2xl mb-4"></div>
                <div className="w-2/3 h-5 bg-surface-container rounded mb-2"></div>
                <div className="w-1/3 h-4 bg-surface-container rounded"></div>
              </div>
            ))}
          </div>
        ) : wishlistItems.length === 0 ? (
          <div className="glass-card p-16 rounded-3xl border border-white/10 text-center max-w-xl mx-auto">
            <span className="material-symbols-outlined text-[64px] text-white/30 mb-4">
              favorite_border
            </span>
            <h3 className="text-lg font-bold mb-2">Wishlist is empty</h3>
            <p className="text-sm text-white/60 leading-relaxed">
              Explore the marketplace and click the heart icon on listings to save them here for quick access later.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {wishlistItems.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Wishlist;
