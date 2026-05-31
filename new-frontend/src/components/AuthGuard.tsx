import { ReactNode, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

interface AuthGuardProps {
  children: ReactNode;
  requireAuth?: boolean;
}

export default function AuthGuard({
  children,
  requireAuth = true,
}: AuthGuardProps) {
  const { user, loading, token } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (loading) return;

    if (requireAuth) {
      if (!token) {
        navigate("/login", { replace: true });
        return;
      }
      // Only redirect to onboarding if user loaded AND not onboarded
      // AND we're not already on onboarding
      if (user && !user.isOnboarded && location.pathname !== "/onboarding") {
        navigate("/onboarding", { replace: true });
        return;
      }
    } else {
      // requireAuth = false means public pages (login/register)
      // redirect logged in users away
      if (token && user) {
        if (user.isOnboarded) {
          navigate("/dashboard", { replace: true });
        } else {
          navigate("/onboarding", { replace: true });
        }
      }
    }
  }, [loading, token, user, navigate, location.pathname, requireAuth]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // While redirecting, show nothing
  if (requireAuth && !token) return null;
  if (!requireAuth && token && user) return null;

  return <>{children}</>;
}
