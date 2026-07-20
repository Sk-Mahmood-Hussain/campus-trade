import React, { useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import useAuthStore from "./store/authStore";
import useSocketStore from "./store/socketStore";
import useWishlistStore from "./store/wishlistStore";

// Components
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ScrollToTop from "./components/ScrollToTop";

// Pages
import Landing from "./pages/Landing";
import StudentDashboard from "./pages/StudentDashboard";
import Explore from "./pages/Explore";
import ProductDetail from "./pages/ProductDetail";
import ProfileCompletion from "./pages/ProfileCompletion";
import Profile from "./pages/Profile";
import Wishlist from "./pages/Wishlist";
import SellerDashboard from "./pages/SellerDashboard";
import ChatPage from "./pages/ChatPage";
import SupportCenter from "./pages/SupportCenter";
import AdminDashboard from "./pages/AdminDashboard";
import AuthCallback from "./pages/AuthCallback";
import CreateListing from "./pages/CreateListing";
import SellerProfile from "./pages/SellerProfile";

const queryClient = new QueryClient();

// Route Guards
const ProtectedRoute = ({ children }) => {
  const { token, loading } = useAuthStore();
  if (loading) return null;
  if (!token) return <Navigate to="/" replace />;
  return children;
};

const StudentRoute = ({ children }) => {
  const { token, user, loading } = useAuthStore();
  if (loading) return null;
  if (!token) return <Navigate to="/" replace />;
  if (user?.role === "admin") return <Navigate to="/admin-dashboard" replace />;
  return children;
};

const AdminRoute = ({ children }) => {
  const { token, user, loading } = useAuthStore();
  if (loading) return null;
  if (!token) return <Navigate to="/" replace />;
  if (user?.role !== "admin") return <Navigate to="/dashboard" replace />;
  return children;
};

function AppContent() {
  const { token, user, fetchUser } = useAuthStore();
  const { initSocket, disconnectSocket } = useSocketStore();
  const { fetchWishlist } = useWishlistStore();
  const location = useLocation();

  useEffect(() => {
    if (!token) return;

    const setup = async () => {
      const fetchedUser = await fetchUser();
      if (fetchedUser) {
        initSocket(token);
      }
      fetchWishlist(token);
    };

    setup();
  }, [token, fetchUser, initSocket, fetchWishlist]);

  useEffect(() => {
    return () => disconnectSocket();
  }, [disconnectSocket]);

  const hideFooterRoutes = [
    "/profile",
    "/profile-completion",
    "/seller-dashboard",
    "/chats",
    "/admin-dashboard",
  ];

  return (
    <div className="flex flex-col min-h-screen bg-background text-on-background">
      <ScrollToTop />
      <Navbar />

      <div className="flex-grow">
        <Routes>
          {/* Public Landing & Authentication */}
          <Route
            path="/"
            element={
              token ? (
                user?.role === "admin" ? (
                  <Navigate to="/admin-dashboard" replace />
                ) : (
                  <Navigate to="/dashboard" replace />
                )
              ) : (
                <Landing />
              )
            }
          />
          <Route path="/auth-callback" element={<AuthCallback />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/listings/:id" element={<ProductDetail />} />
          <Route path="/seller/:id" element={<SellerProfile />} />

          {/* Student Protected Routes */}
          <Route
            path="/dashboard"
            element={
              <StudentRoute>
                <StudentDashboard />
              </StudentRoute>
            }
          />
          <Route
            path="/seller-dashboard"
            element={
              <StudentRoute>
                <SellerDashboard />
              </StudentRoute>
            }
          />
          <Route
            path="/create-listing"
            element={
              <ProtectedRoute>
                <CreateListing />
              </ProtectedRoute>
            }
          />
          <Route
            path="/edit-listing/:id"
            element={
              <ProtectedRoute>
                <CreateListing />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile-completion"
            element={
              <ProtectedRoute>
                <ProfileCompletion />
              </ProtectedRoute>
            }
          />
          <Route
            path="/update-student-id"
            element={
              <ProtectedRoute>
                <ProfileCompletion />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/wishlist"
            element={
              <ProtectedRoute>
                <Wishlist />
              </ProtectedRoute>
            }
          />
          <Route
            path="/chats"
            element={
              <ProtectedRoute>
                <ChatPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/support"
            element={
              <ProtectedRoute>
                <SupportCenter />
              </ProtectedRoute>
            }
          />

          {/* Admin Protected Routes */}
          <Route
            path="/admin-dashboard"
            element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>

      {!hideFooterRoutes.includes(location.pathname) && <Footer />}
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <AppContent />
      </Router>
    </QueryClientProvider>
  );
}

export default App;
