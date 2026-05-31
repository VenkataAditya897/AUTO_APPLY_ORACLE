import { useState, useEffect } from "react";
import {
  Mail,
  Send,
  ChevronRight,
  CheckCircle2,
  ShieldCheck,
  Phone,
  Smartphone,
  AlertCircle,
  Loader2,
} from "lucide-react";
import API from "@/services/api";

import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { useLocation } from "react-router-dom";
import { motion } from "motion/react";

export default function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<"google" | "telegram">("google");

  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (location.hash === "#telegram") {
      setActiveTab("telegram");
      const element = document.getElementById("telegram-section");
      if (element) {
        element.scrollIntoView({ behavior: "smooth" });
      }
    }
  }, [location.hash]);

  const handleGoogleConnect = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await API.get("/auth/google/login");
      const { url } = res.data;
      window.location.href = url;
    } catch (err: any) {
      setError(err.message || "Failed to connect Google account.");
      setLoading(false);
    }
  };

  const handleSendOtp = async () => {
    if (!phone.startsWith("+")) {
      setError("Phone number must include country code (e.g., +91)");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await API.post(
        `/telegram/send-otp?phone=${encodeURIComponent(phone)}`,
      );
      if (res.data.already_authorized) {
        setSuccess("Already connected! Refreshing...");
        await refreshUser();
        return;
      }
      setStep("otp");
      setSuccess("OTP sent! Check your Telegram app.");
    } catch (err: any) {
      const detail = err.response?.data?.detail || "Failed to send OTP.";
      setError(detail);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setLoading(true);
    setError(null);
    try {
      await API.post(
        `/telegram/verify?phone=${encodeURIComponent(phone)}&code=${otp}`,
      );
      setSuccess("Telegram integration activated successfully.");
      await refreshUser();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Verification failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleDisconnect = async () => {
    setLoading(true);
    try {
      await API.post("/auth/google/disconnect");
      setSuccess("Google account disconnected.");
      await refreshUser();
    } catch (err) {
      setError("Failed to disconnect Google.");
    } finally {
      setLoading(false);
    }
  };

  const handleTelegramDisconnect = async () => {
    setLoading(true);
    try {
      await API.post("/telegram/disconnect");
      setSuccess("Telegram account disconnected.");
      await refreshUser();
    } catch (err) {
      setError("Failed to disconnect Telegram.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-20">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold text-text-primary tracking-tight">
          Integrations
        </h1>
        <p className="text-sm text-text-muted font-medium">
          Connect your accounts to activate AutoApply automation.
        </p>
      </header>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-danger-light border border-danger/20 rounded-2xl flex items-center gap-3 text-danger text-sm font-semibold"
        >
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          {error}
        </motion.div>
      )}

      {success && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-success-light border border-success/20 rounded-2xl flex items-center gap-3 text-success text-sm font-semibold"
        >
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          {success}
        </motion.div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Google Section */}
        <div
          id="google-section"
          className={cn(
            "card p-8 bg-white border border-border shadow-sm group transition-all duration-500",
            user?.isGoogleConnected && "border-success/30 bg-success/5",
          )}
        >
          <div className="flex items-center justify-between mb-8">
            <div className="w-14 h-14 rounded-2xl bg-bg-secondary border border-border flex items-center justify-center text-text-primary group-hover:scale-105 transition-transform shadow-sm">
              <Mail className="w-7 h-7" />
            </div>
            {user?.isGoogleConnected ? (
              <span className="badge badge-green px-3 py-1 font-bold text-[10px] tracking-widest uppercase flex items-center gap-2">
                <CheckCircle2 className="w-3 h-3" /> Connected
              </span>
            ) : (
              <span className="badge badge-gray px-3 py-1 font-bold text-[10px] tracking-widest uppercase">
                Disconnected
              </span>
            )}
          </div>

          <div className="space-y-4 mb-10">
            <h3 className="text-xl font-bold text-text-primary tracking-tight">
              Google / Gmail
            </h3>
            <p className="text-sm text-text-muted leading-relaxed font-medium">
              Used to send personalized job applications from your own email
              address. Requires outreach permissions.
            </p>
          </div>

          {!user?.isGoogleConnected ? (
            <button
              onClick={handleGoogleConnect}
              disabled={loading}
              className="btn-primary w-full h-14 flex items-center justify-center gap-3"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  Connect Google <ChevronRight className="w-4 h-4" />
                </>
              )}
            </button>
          ) : (
            <div className="p-4 bg-white border border-border rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-success" />
                <span className="text-xs font-bold text-text-primary uppercase tracking-wider">
                  Sync Active
                </span>
              </div>
              <button onClick={handleGoogleDisconnect} disabled={loading} className="text-[10px] font-bold text-text-muted hover:text-danger uppercase tracking-widest transition-colors disabled:opacity-50">
                Disconnect
              </button>
            </div>
          )}
        </div>

        {/* Telegram Section */}
        <div
          id="telegram-section"
          className={cn(
            "card p-8 bg-white border border-border shadow-sm group transition-all duration-500",
            user?.isTelegramConnected && "border-success/30 bg-success/5",
          )}
        >
          <div className="flex items-center justify-between mb-8">
            <div className="w-14 h-14 rounded-2xl bg-bg-secondary border border-border flex items-center justify-center text-text-primary group-hover:scale-105 transition-transform shadow-sm">
              <Send className="w-7 h-7" />
            </div>
            {user?.isTelegramConnected ? (
              <span className="badge badge-green px-3 py-1 font-bold text-[10px] tracking-widest uppercase flex items-center gap-2">
                <CheckCircle2 className="w-3 h-3" /> Activated
              </span>
            ) : (
              <span className="badge badge-gray px-3 py-1 font-bold text-[10px] tracking-widest uppercase">
                Inactive
              </span>
            )}
          </div>

          <div className="space-y-4 mb-8">
            <h3 className="text-xl font-bold text-text-primary tracking-tight">
              Telegram Sync
            </h3>
            <p className="text-sm text-text-muted leading-relaxed font-medium">
              Used to monitor job channels and extract opportunities in
              real-time. Requires phone verification.
            </p>
          </div>

          {!user?.isTelegramConnected ? (
            <div className="space-y-4">
              {step === "phone" ? (
                <div className="space-y-4">
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-placeholder" />
                    <input
                      type="tel"
                      className="input pl-12 h-14 font-medium"
                      placeholder="+91 99999 99999"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                  <button
                    onClick={handleSendOtp}
                    disabled={loading || !phone}
                    className="btn-primary w-full h-14 flex items-center justify-center gap-3"
                  >
                    {loading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        Send Verification Code{" "}
                        <Smartphone className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="relative">
                    <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-placeholder" />
                    <input
                      type="text"
                      maxLength={5}
                      className="input pl-12 h-14 font-bold tracking-[0.5em] text-center text-xl"
                      placeholder="······"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                    />
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => setStep("phone")}
                      className="btn-secondary flex-1 h-12 text-[10px] uppercase font-bold tracking-widest"
                    >
                      Back
                    </button>
                    <button
                      onClick={handleVerifyOtp}
                      disabled={loading || otp.length < 5}
                      className="btn-primary flex-[2] h-12 flex items-center justify-center gap-3 text-[10px] uppercase font-bold tracking-widest"
                    >
                      {loading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>Verify OTP</>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 bg-white border border-border rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-success" />
                <span className="text-xs font-bold text-text-primary uppercase tracking-wider">
                  Sync Active
                </span>
              </div>
              <button onClick={handleTelegramDisconnect} disabled={loading} className="text-[10px] font-bold text-text-muted hover:text-danger uppercase tracking-widest transition-colors disabled:opacity-50">
                Reset / Disconnect
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Additional Info */}
      <div className="card p-8 bg-white border border-border shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/[0.03] rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-2">
            <h4 className="text-lg font-bold text-text-primary tracking-tight">
              Security & Privacy
            </h4>
            <p className="text-text-muted text-sm font-medium leading-relaxed max-w-xl">
              AutoApply uses end-to-end encryption for all integration tokens.
              We never store your actual passwords or personal message content.
            </p>
          </div>
          <button className="btn-secondary h-12 px-6 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:scale-105 transition-transform flex-shrink-0">
            View Privacy Policy
          </button>
        </div>
      </div>
    </div>
  );
}
