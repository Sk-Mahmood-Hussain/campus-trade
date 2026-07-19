import React, { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import useAuthStore from "../store/authStore";
import useSocketStore from "../store/socketStore";

const AuthCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const { setToken, fetchUser, logout } = useAuthStore();
  const { initSocket } = useSocketStore();

  useEffect(() => {
    const token = searchParams.get("token");

    if (!token) {
      navigate("/?error=no_token");
      return;
    }

    const authenticateUser = async () => {
      try {
        setToken(token);

        const user = await fetchUser();

        if (!user) {
          navigate("/?error=auth_failed");
          return;
        }

        // Block banned users immediately
        if (user.is_banned) {
          logout();
          navigate("/?error=banned");
          return;
        }

        // Start socket with auth token
        initSocket(token);

        // Check profile completion
        const isProfileIncomplete =
          !user.university_id ||
          !user.roll_number ||
          !user.phone ||
          !user.address ||
          !user.student_id_card;

        if (isProfileIncomplete) {
          navigate("/profile-completion");
          return;
        }

        // Admin route
        if (user.role === "admin") {
          navigate("/admin-dashboard");
          return;
        }

        // Verification pending route
        if (!user.is_verified) {
          navigate("/verification-pending");
          return;
        }

        // Fully verified student
        navigate("/dashboard");
      } catch (error) {
        console.error("Authentication callback failed:", error);
        logout();
        navigate("/?error=server_error");
      }
    };

    authenticateUser();
  }, [searchParams, setToken, fetchUser, initSocket, navigate, logout]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background text-on-background">
      <div className="text-center">
        <div className="w-14 h-14 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-6"></div>

        <h2 className="text-lg font-bold mb-2">
          Authenticating your account...
        </h2>

        <p className="text-sm text-on-surface-variant/70">
          Verifying university credentials and syncing your CampusTrade profile.
        </p>
      </div>
    </div>
  );
};

export default AuthCallback;