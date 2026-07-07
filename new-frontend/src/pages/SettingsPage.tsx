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
  Key,
  Eye,
  EyeOff,
  ExternalLink,
  Trash2,
  Info,
  ShieldAlert,
  TriangleAlert
} from "lucide-react";
import API from "@/services/api";

import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { isMobileApp } from "@/mobile/utils/platform";
import MobileSettings from "@/mobile/pages/MobileSettings";

export default function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"groq" | "google" | "telegram" | "">(
    isMobileApp() ? "" : "groq"
  );

  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // GROQ key state
  const [groqKey, setGroqKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [maskedKey, setMaskedKey] = useState<string | null>(null);
  const [groqLoading, setGroqLoading] = useState(false);

  useEffect(() => {
    if (location.hash === "#telegram") {
      setActiveTab("telegram");
    } else if (location.hash === "#groq") {
      setActiveTab("groq");
    } else if (location.hash === "#google") {
      setActiveTab("google");
    }
  }, [location.hash]);

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Listen for mobile Gmail connect callback to refresh state and clear loading
  useEffect(() => {
    const onGmailConnected = async () => {
      await refreshUser();
      setLoading(false);
    };
    window.addEventListener('gmailConnected', onGmailConnected);
    return () => {
      window.removeEventListener('gmailConnected', onGmailConnected);
    };
  }, [refreshUser]);

  // Load existing GROQ key status
  useEffect(() => {
    const fetchGroqStatus = async () => {
      try {
        const res = await API.get("/settings/groq-key");
        setMaskedKey(res.data.masked_key);
      } catch {
        // ignore
      }
    };
    fetchGroqStatus();
  }, []);

  const handleSaveGroqKey = async () => {
    if (!groqKey.trim()) {
      setError("Please enter a GROQ API key.");
      return;
    }
    setGroqLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await API.post("/settings/groq-key", {
        groq_api_key: groqKey.trim(),
      });
      setSuccess("GROQ API key saved! AI features are now enabled.");
      setGroqKey("");
      setShowKey(false);
      // Refresh to get masked key and update user hasGroqKey
      const statusRes = await API.get("/settings/groq-key");
      setMaskedKey(statusRes.data.masked_key);
      await refreshUser();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to save GROQ API key.");
    } finally {
      setGroqLoading(false);
    }
  };

  const handleDeleteGroqKey = async () => {
    setGroqLoading(true);
    setError(null);
    try {
      await API.delete("/settings/groq-key");
      setMaskedKey(null);
      setSuccess("GROQ API key removed.");
      await refreshUser();
    } catch {
      setError("Failed to remove GROQ API key.");
    } finally {
      setGroqLoading(false);
    }
  };

  const handleGoogleConnect = async () => {
    setLoading(true);
    setError(null);
    try {
      const endpoint = isMobileApp() ? "/auth/google/login?mobile=true" : "/auth/google/login";
      const res = await API.get(endpoint);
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
        `/telegram/send-otp?phone=${encodeURIComponent(phone)}`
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
        `/telegram/verify?phone=${encodeURIComponent(phone)}&code=${otp}`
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

  const handleDeleteAccount = async () => {
    setDeleteLoading(true);
    try {
      await API.delete("/settings/account");
      localStorage.clear();
      await refreshUser(); // or let auth context handle logout
      window.location.href = "/login";
    } catch (err) {
      setError("Failed to delete account. Please try again.");
      setIsDeleteDialogOpen(false);
    } finally {
      setDeleteLoading(false);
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

  if (isMobileApp()) {
    return (
      <MobileSettings
        activeTab={activeTab} setActiveTab={setActiveTab}
        phone={phone} setPhone={setPhone} otp={otp} setOtp={setOtp} step={step} setStep={setStep}
        loading={loading} error={error} success={success}
        groqKey={groqKey} setGroqKey={setGroqKey} showKey={showKey} setShowKey={setShowKey}
        maskedKey={maskedKey} groqLoading={groqLoading}
        handleSaveGroqKey={handleSaveGroqKey} handleDeleteGroqKey={handleDeleteGroqKey}
        handleGoogleConnect={handleGoogleConnect} handleSendOtp={handleSendOtp} handleVerifyOtp={handleVerifyOtp}
        handleGoogleDisconnect={handleGoogleDisconnect} handleTelegramDisconnect={handleTelegramDisconnect}
        handleDeleteAccount={handleDeleteAccount}
        isDeleteDialogOpen={isDeleteDialogOpen} setIsDeleteDialogOpen={setIsDeleteDialogOpen}
        deleteLoading={deleteLoading}
      />
    );
  }

  const tabs = [
    { id: "groq" as const, label: "GROQ API Key", icon: Key, highlight: !user?.hasGroqKey },
    { id: "google" as const, label: "Google / Gmail", icon: Mail, highlight: false },
    { id: "telegram" as const, label: "Telegram Sync", icon: Send, highlight: false },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-20">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold text-text-primary tracking-tight">
          Settings
        </h1>
        <p className="text-sm text-text-muted font-medium">
          Configure your GROQ API key and connect accounts to activate AutoApply automation.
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

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 p-1 bg-bg-secondary rounded-xl border border-border w-full sm:w-fit">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => { setActiveTab(tab.id); setError(null); setSuccess(null); }}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 relative",
              activeTab === tab.id
                ? "bg-white text-text-primary shadow-sm border border-border"
                : "text-text-muted hover:text-text-primary"
            )}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
            {tab.highlight && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-amber-500 rounded-full border-2 border-white" />
            )}
          </button>
        ))}
      </div>

      {/* GROQ API Key Tab */}
      {activeTab === "groq" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* How to get a key */}
          <div className="card p-5 sm:p-8 bg-white border border-border shadow-sm">
            <div className="flex flex-col sm:flex-row items-start gap-4 mb-6">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-amber-100 to-orange-100 border border-amber-200 flex items-center justify-center flex-shrink-0">
                <Key className="w-6 h-6 sm:w-7 sm:h-7 text-amber-600" />
              </div>
              <div className="flex-1 w-full">
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-1">
                  <h3 className="text-lg sm:text-xl font-bold text-text-primary tracking-tight">
                    Your GROQ API Key
                  </h3>
                  {user?.hasGroqKey ? (
                    <span className="badge badge-green px-3 py-1 font-bold text-[10px] tracking-widest uppercase flex items-center gap-1.5">
                      <CheckCircle2 className="w-3 h-3" /> Active
                    </span>
                  ) : (
                    <span className="badge badge-gray px-3 py-1 font-bold text-[10px] tracking-widest uppercase flex items-center gap-1.5">
                      <AlertCircle className="w-3 h-3 text-amber-500" /> Not Set
                    </span>
                  )}
                </div>
                <p className="text-sm text-text-muted leading-relaxed font-medium">
                  AutoApply AI uses your own GROQ API key to generate emails and LinkedIn messages. GROQ is free — no credit card required.
                </p>
              </div>
            </div>

            {/* Instructions */}
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-xl p-5 mb-6">
              <div className="flex items-center gap-2 mb-3">
                <Info className="w-4 h-4 text-blue-600" />
                <p className="text-sm font-bold text-blue-900">How to get your free GROQ API key</p>
              </div>
              <ol className="space-y-2 text-sm text-blue-800 font-medium">
                <li className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-200 text-blue-800 font-bold text-[11px] flex items-center justify-center flex-shrink-0 mt-0.5">1</span>
                  <span>
                    Visit{" "}
                    <a
                      href="https://console.groq.com/keys"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 font-bold underline underline-offset-2 inline-flex items-center gap-1"
                    >
                      console.groq.com/keys
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-200 text-blue-800 font-bold text-[11px] flex items-center justify-center flex-shrink-0 mt-0.5">2</span>
                  <span>Sign up or log in (it's free), then click <strong>"Create API Key"</strong></span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-200 text-blue-800 font-bold text-[11px] flex items-center justify-center flex-shrink-0 mt-0.5">3</span>
                  <span>Copy the key and paste it in the field below</span>
                </li>
              </ol>
            </div>

            {/* Current key status */}
            {user?.hasGroqKey && maskedKey && (
              <div className="p-4 bg-success/5 border border-success/20 rounded-xl flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 text-success" />
                  <div>
                    <p className="text-xs font-bold text-text-primary uppercase tracking-wider">Key Active</p>
                    <p className="text-[10px] text-text-muted font-medium mt-0.5">Your key is securely encrypted and stored.</p>
                  </div>
                </div>
                <button
                  onClick={handleDeleteGroqKey}
                  disabled={groqLoading}
                  className="flex items-center gap-1.5 text-[10px] font-bold text-danger hover:text-red-700 uppercase tracking-widest transition-colors disabled:opacity-50"
                >
                  {groqLoading ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Trash2 className="w-3 h-3" />
                  )}
                  Remove
                </button>
              </div>
            )}

            {/* Key input */}
            <div className="space-y-3">
              <label className="text-xs font-bold text-text-muted uppercase tracking-wider block">
                {user?.hasGroqKey ? "Replace with new key" : "Enter your GROQ API key"}
              </label>
              <div className="relative">
                <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-text-placeholder" />
                <input
                  type={showKey ? "text" : "password"}
                  className="input pl-12 pr-12 h-14 font-mono text-sm"
                  placeholder="gsk_xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  value={groqKey}
                  onChange={(e) => setGroqKey(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSaveGroqKey()}
                />
                <button
                  type="button"
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-text-placeholder hover:text-text-muted transition-colors"
                  onClick={() => setShowKey(!showKey)}
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <button
                onClick={handleSaveGroqKey}
                disabled={groqLoading || !groqKey.trim()}
                className="btn-primary w-full h-14 flex items-center justify-center gap-3"
              >
                {groqLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <Key className="w-4 h-4" />
                    Save GROQ API Key
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Free platform note */}
          <div className="card p-6 bg-white border border-border shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Info className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-bold text-text-primary">AutoApply AI is completely free</p>
                <p className="text-sm text-text-muted font-medium mt-0.5">
                  There are no subscriptions or payment plans. You only need your own free GROQ API key to power AI features.
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Google Tab */}
      {activeTab === "google" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div
            id="google-section"
            className={cn(
              "card p-5 sm:p-8 bg-white border border-border shadow-sm group transition-all duration-500",
              user?.isGoogleConnected && "border-success/30 bg-success/5"
            )}
          >
            <div className="flex items-center justify-between mb-6 sm:mb-8">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-bg-secondary border border-border flex items-center justify-center text-text-primary group-hover:scale-105 transition-transform shadow-sm">
                <Mail className="w-6 h-6 sm:w-7 sm:h-7" />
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
              <>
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
                <p className="text-[10px] text-text-muted mt-4 leading-tight text-center px-2">
                  We only use your Gmail connection to generate and send job application emails on your behalf. We do not sell your Google data. We do not use your Google data for advertising. We only access the data necessary to provide AutoApply AI functionality.
                </p>
              </>
            ) : (
              <div className="p-4 bg-white border border-border rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 text-success" />
                  <span className="text-xs font-bold text-text-primary uppercase tracking-wider">
                    Sync Active
                  </span>
                </div>
                <button
                  onClick={handleGoogleDisconnect}
                  disabled={loading}
                  className="text-[10px] font-bold text-text-muted hover:text-danger uppercase tracking-widest transition-colors disabled:opacity-50"
                >
                  Disconnect
                </button>
              </div>
            )}
            {user?.isGoogleConnected && (
              <p className="text-[10px] text-text-muted mt-4 leading-tight text-center px-2">
                We only use your Gmail connection to generate and send job application emails on your behalf. We do not sell your Google data. We do not use your Google data for advertising. We only access the data necessary to provide AutoApply AI functionality.
              </p>
            )}
          </div>
        </motion.div>
      )}

      {/* Telegram Tab */}
      {activeTab === "telegram" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div
            id="telegram-section"
            className={cn(
              "card p-5 sm:p-8 bg-white border border-border shadow-sm group transition-all duration-500",
              user?.isTelegramConnected && "border-success/30 bg-success/5"
            )}
          >
            <div className="flex items-center justify-between mb-6 sm:mb-8">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-bg-secondary border border-border flex items-center justify-center text-text-primary group-hover:scale-105 transition-transform shadow-sm">
                <Send className="w-6 h-6 sm:w-7 sm:h-7" />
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
                <button
                  onClick={handleTelegramDisconnect}
                  disabled={loading}
                  className="text-[10px] font-bold text-text-muted hover:text-danger uppercase tracking-widest transition-colors disabled:opacity-50"
                >
                  Reset / Disconnect
                </button>
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* Security & Privacy Note */}
      <div className="card p-8 bg-white border border-border shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/[0.03] rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-2">
            <h4 className="text-lg font-bold text-text-primary tracking-tight">
              Security & Privacy
            </h4>
            <p className="text-text-muted text-sm font-medium leading-relaxed max-w-xl">
              Your GROQ API key and integration tokens are stored securely. We
              never store your actual passwords or personal message content. Your key
              is used only to generate AI content on your behalf.
            </p>
          </div>
          <a
            href="/privacy" target="_blank" rel="noopener noreferrer"
            className="btn-secondary h-12 px-6 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:scale-105 transition-transform flex-shrink-0 flex items-center justify-center"
          >
            View Privacy Policy
          </a>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="card p-8 border border-danger/20 bg-danger-light/10 shadow-sm relative overflow-hidden mt-8">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-2">
            <h4 className="text-lg font-bold text-danger tracking-tight flex items-center gap-2">
              <TriangleAlert className="w-5 h-5" /> Danger Zone
            </h4>
            <p className="text-text-secondary text-sm font-medium leading-relaxed max-w-xl">
              Permanently delete your account and all associated data. This action cannot be undone.
            </p>
          </div>
          <button
            onClick={() => setIsDeleteDialogOpen(true)}
            className="h-12 px-6 rounded-xl text-[10px] font-bold uppercase tracking-widest bg-white border-2 border-danger text-danger hover:bg-danger hover:text-white transition-colors flex-shrink-0 flex items-center justify-center gap-2"
          >
            <Trash2 className="w-4 h-4" /> Delete Account
          </button>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      {isDeleteDialogOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col">
            <div className="p-6 bg-danger-light flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-16 h-16 bg-white text-danger rounded-2xl flex items-center justify-center shadow-sm">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <h3 className="text-2xl font-bold text-text-primary tracking-tight">Delete Account?</h3>
              <p className="text-sm font-bold text-danger uppercase tracking-wider">This action is permanent.</p>
            </div>
            
            <div className="p-6 space-y-4">
              <p className="text-sm text-text-secondary font-medium">
                Deleting your account will permanently remove:
              </p>
              <ul className="text-sm text-text-secondary space-y-2 font-medium bg-gray-50 p-4 rounded-xl border border-border">
                <li className="flex items-center gap-2">• your AutoApply AI profile</li>
                <li className="flex items-center gap-2">• your authentication account</li>
                <li className="flex items-center gap-2">• your email address</li>
                <li className="flex items-center gap-2">• onboarding information</li>
                <li className="flex items-center gap-2">• Gmail connection</li>
                <li className="flex items-center gap-2">• Telegram connection</li>
                <li className="flex items-center gap-2">• resumes</li>
                <li className="flex items-center gap-2">• generated emails</li>
                <li className="flex items-center gap-2">• saved settings</li>
                <li className="flex items-center gap-2">• notification tokens</li>
                <li className="flex items-center gap-2">• every database record associated with your account</li>
              </ul>
              <p className="text-sm font-bold text-danger text-center uppercase tracking-wider pt-2">
                This action cannot be undone.
              </p>
            </div>

            <div className="p-4 border-t border-border flex gap-3 bg-gray-50">
              <button 
                onClick={() => setIsDeleteDialogOpen(false)}
                disabled={deleteLoading}
                className="flex-1 btn-secondary py-3 rounded-xl font-bold text-sm"
              >
                Cancel
              </button>
              <button 
                onClick={handleDeleteAccount}
                disabled={deleteLoading}
                className="flex-[2] bg-danger text-white hover:bg-danger/90 py-3 rounded-xl font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                {deleteLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Trash2 className="w-4 h-4" /> Delete Forever</>}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

