import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useAuth as useClerkAuth, useUser as useClerkUser } from "@clerk/clerk-react";
import API from "@/services/api";

interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  isOnboarded: boolean;
  isGoogleConnected: boolean;
  isTelegramConnected: boolean;
  isAdmin?: boolean;
  hasGroqKey: boolean;
}

interface AuthContextType {
  token: string | null;
  user: User | null;
  loading: boolean;
  logout: () => void;
  refreshUser: () => Promise<User | null>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { getToken, signOut, isLoaded, isSignedIn } = useClerkAuth();
  const { user: clerkUser } = useClerkUser();

  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Sync Clerk token with Axios API
  useEffect(() => {
    let isMounted = true;
    
    const syncToken = async () => {
      if (!isLoaded) return;
      
      if (isSignedIn) {
        if (isMounted) setLoading(true);
        try {
          const t = await getToken();
          if (isMounted) {
            setToken(t);
            if (t) {
              API.defaults.headers.common["Authorization"] = `Bearer ${t}`;
              
              // Retry logic to handle Clerk webhook race condition.
              // On mobile, the backend webhook may take 1-10s to create the user
              // record after Clerk fires the session.created event.
              // We keep loading=true throughout the retry loop so that AuthGuard
              // shows a spinner rather than rendering protected routes with user===null.
              let fetchedUser = null;
              let retries = 0;
              while (!fetchedUser && retries < 10) {
                fetchedUser = await refreshUser();
                if (!fetchedUser) {
                  await new Promise(res => setTimeout(res, 1000));
                  retries++;
                }
              }
              // loading is set to false only after we have a result (user or exhausted retries).
              // If user is still null here, AuthGuard's isWaitingForUser guard will hold the
              // spinner until the next refreshUser() call (e.g. triggered by route render).
            }
          }
        } catch (e) {
          console.error("Failed to get clerk token", e);
        } finally {
          if (isMounted) setLoading(false);
        }
      } else {
        if (isMounted) {
          setToken(null);
          setUser(null);
          delete API.defaults.headers.common["Authorization"];
          setLoading(false);
        }
      }
    };
    
    syncToken();
    return () => { isMounted = false; };
  }, [isLoaded, isSignedIn, getToken]);


  const buildUser = (
    meData: any,
    profileData: any,
    telegramData: any,
    googleData: any,
  ): User => {
    return {
      id: String(meData.id),
      email: meData.email,
      firstName: meData.first_name || "",
      lastName: meData.last_name || "",
      isOnboarded: meData.is_onboarded === true,
      isGoogleConnected: googleData?.connected === true || meData.is_google_connected === true,
      isTelegramConnected: telegramData?.connected === true || meData.is_telegram_connected === true,
      isAdmin: meData.is_admin === true,
      hasGroqKey: meData.has_groq_key === true,
    };
  };

  const refreshUser = async (): Promise<User | null> => {
    try {
      const [meRes, profileRes, telegramRes, googleRes] =
        await Promise.allSettled([
          API.get("/auth/me"),
          API.get("/profile/"),
          API.get("/telegram/status"),
          API.get("/auth/google/status"),
        ]);

      if (meRes.status !== "fulfilled") {
        return null;
      }

      const meData = meRes.value.data;
      const profileData = profileRes.status === "fulfilled" ? profileRes.value.data : null;
      const telegramData = telegramRes.status === "fulfilled" ? telegramRes.value.data : null;
      const googleData = googleRes.status === "fulfilled" ? googleRes.value.data : null;

      const builtUser = buildUser(meData, profileData, telegramData, googleData);
      setUser(builtUser);
      return builtUser;
    } catch (error) {
      return null;
    }
  };

  const logout = () => {
    signOut();
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading: loading || !isLoaded,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
