import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";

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
  plan: 'TRIAL' | 'FREE' | 'PRO' | 'POWER';
  trialStartDate?: string;
  totalTrialApplicationsSent: number;
  applicationsSentThisMonth: number;
}

interface AuthContextType {
  token: string | null;
  user: User | null;
  loading: boolean;

  login: (email: string, password: string) => Promise<User>;
  register: (email: string, password: string) => Promise<void>;

  logout: () => void;
  refreshUser: () => Promise<User | null>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);

  const [user, setUser] = useState<User | null>(null);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem("token");

    if (saved) {
      setToken(saved);
      refreshUser(saved);
    } else {
      setLoading(false);
    }
  }, []);

  const buildUser = (
    meData: any,
    profileData: any,
    telegramData: any,
    googleData: any,
  ): User => {
    const profile = profileData?.profile;

    return {
      id: String(meData.id),
      email: meData.email,
      firstName: meData.first_name || "",
      lastName: meData.last_name || "",
      isOnboarded: meData.is_onboarded === true,
      isGoogleConnected: googleData?.connected === true || meData.is_google_connected === true,
      isTelegramConnected: telegramData?.connected === true || meData.is_telegram_connected === true,
      isAdmin: meData.is_admin === true,
      plan: meData.plan || 'TRIAL',
      trialStartDate: meData.trial_start_date,
      totalTrialApplicationsSent: meData.total_trial_applications_sent || 0,
      applicationsSentThisMonth: meData.applications_sent_this_month || 0,
    };
  };

  const refreshUser = async (customToken?: string): Promise<User | null> => {
    try {
      const currentToken = customToken || token;

      if (!currentToken) {
        setUser(null);
        return null;
      }

      const [meRes, profileRes, telegramRes, googleRes] =
        await Promise.allSettled([
          API.get("/auth/me"),
          API.get("/profile/"),
          API.get("/telegram/status"),
          API.get("/auth/google/status"),
        ]);

      if (meRes.status !== "fulfilled") {
        logout();
        return null;
      }

      const meData = meRes.value.data;

      const profileData =
        profileRes.status === "fulfilled" ? profileRes.value.data : null;

      const telegramData =
        telegramRes.status === "fulfilled" ? telegramRes.value.data : null;

      const googleData =
        googleRes.status === "fulfilled" ? googleRes.value.data : null;

      const builtUser = buildUser(
        meData,
        profileData,
        telegramData,
        googleData,
      );

      setUser(builtUser);

      return builtUser;
    } catch (error) {
      logout();
      return null;
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string): Promise<User> => {
    try {
      const res = await API.post("/auth/login", {
        email,
        password,
      });

      const newToken = res.data.access_token;

      localStorage.setItem("token", newToken);

      setToken(newToken);
      API.defaults.headers.common["Authorization"] = `Bearer ${newToken}`;

      const loggedInUser = await refreshUser(newToken);

      if (!loggedInUser) {
        throw new Error("Failed to fetch user");
      }

      return loggedInUser;
    } catch (err: any) {
      throw new Error(err.response?.data?.detail || "Login failed");
    }
  };

  const register = async (email: string, password: string) => {
    try {
      await API.post("/auth/register", {
        email,
        password,
      });
    } catch (err: any) {
      throw new Error(err.response?.data?.detail || "Registration failed");
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    delete API.defaults.headers.common["Authorization"];

    setToken(null);

    setUser(null);

    setLoading(false);
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        login,
        register,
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
