import React from "react";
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
  LogOut,
  FileText,
  Bell
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "motion/react";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import { openExternalUrl } from "@/mobile/utils/platform";
import { requestPushPermission, checkPushPermission } from "@/mobile/hooks/useMobilePushSetup";

interface MobileSettingsProps {
  activeTab: string;
  setActiveTab: (tab: any) => void;
  phone: string;
  setPhone: (phone: string) => void;
  otp: string;
  setOtp: (otp: string) => void;
  step: string;
  setStep: (step: any) => void;
  loading: boolean;
  error: string | null;
  success: string | null;
  groqKey: string;
  setGroqKey: (val: string) => void;
  showKey: boolean;
  setShowKey: (val: boolean) => void;
  maskedKey: string | null;
  groqLoading: boolean;
  handleSaveGroqKey: () => void;
  handleDeleteGroqKey: () => void;
  handleGoogleConnect: () => void;
  handleSendOtp: () => void;
  handleVerifyOtp: () => void;
  handleGoogleDisconnect: () => void;
  handleTelegramDisconnect: () => void;
  showDeleteModal: boolean;
  setShowDeleteModal: (val: boolean) => void;
  deleteEmail: string;
  setDeleteEmail: (val: string) => void;
  deleteConfirmText: string;
  setDeleteConfirmText: (val: string) => void;
  deleteLoading: boolean;
  handleDeleteAccount: () => void;
}

export default function MobileSettings({
  activeTab, setActiveTab,
  phone, setPhone, otp, setOtp, step, setStep,
  loading, error, success,
  groqKey, setGroqKey, showKey, setShowKey,
  maskedKey, groqLoading,
  handleSaveGroqKey, handleDeleteGroqKey,
  handleGoogleConnect, handleSendOtp, handleVerifyOtp,
  handleGoogleDisconnect, handleTelegramDisconnect,
  showDeleteModal, setShowDeleteModal,
  deleteEmail, setDeleteEmail,
  deleteConfirmText, setDeleteConfirmText,
  deleteLoading, handleDeleteAccount
}: MobileSettingsProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [pushStatus, setPushStatus] = React.useState<boolean>(false);

  React.useEffect(() => {
    checkPushPermission().then(setPushStatus);
  }, []);

  const handleEnablePush = async () => {
    const granted = await requestPushPermission();
    setPushStatus(granted);
    if (granted) {
      alert("Push notifications enabled!");
    } else {
      alert("Permission denied or unavailable. Please enable in OS settings.");
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="space-y-6 pb-24">
      {/* Settings Header */}
      <div className="px-4 pt-4 pb-2">
        <h2 className="text-3xl font-bold text-text-primary tracking-tight">Settings</h2>
      </div>

      {error && (
        <div className="mx-4 p-4 bg-danger-light border border-danger/20 rounded-2xl flex items-center gap-3 text-danger text-sm font-semibold">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="mx-4 p-4 bg-success-light border border-success/20 rounded-2xl flex items-center gap-3 text-success text-sm font-semibold">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          {success}
        </div>
      )}

      {/* Account Settings Group */}
      <div className="px-4 space-y-2">
        <h3 className="text-xs font-bold text-text-muted uppercase tracking-wider pl-2">Account</h3>
        <div className="bg-white rounded-2xl overflow-hidden border border-border shadow-sm divide-y divide-border">
          
          {/* GROQ Key */}
          <div className="flex flex-col">
            <button onClick={() => setActiveTab(activeTab === 'groq' ? '' : 'groq')} className="flex items-center justify-between p-4 active:bg-gray-50 transition-colors text-left">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                  <Key className="w-4 h-4" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-text-primary">GROQ API Key</span>
                  <span className={cn("text-xs font-semibold", user?.hasGroqKey ? "text-success" : "text-amber-500")}>
                    {user?.hasGroqKey ? "Active" : "Not configured"}
                  </span>
                </div>
              </div>
              <ChevronRight className={cn("w-5 h-5 text-text-placeholder transition-transform", activeTab === 'groq' && "rotate-90")} />
            </button>
            {activeTab === 'groq' && (
              <div className="p-4 bg-gray-50 border-t border-border space-y-4">
                {user?.hasGroqKey && maskedKey && (
                  <div className="flex items-center justify-between p-3 bg-white rounded-xl border border-border">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-success" />
                      <span className="text-xs font-bold text-text-secondary">{maskedKey}</span>
                    </div>
                    <button onClick={handleDeleteGroqKey} disabled={groqLoading} className="text-danger text-[10px] font-bold uppercase p-2 bg-danger-light rounded-lg">
                      {groqLoading ? "Removing..." : "Remove"}
                    </button>
                  </div>
                )}
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-text-muted uppercase pl-1">{user?.hasGroqKey ? "Replace Key" : "Enter GROQ Key"}</label>
                  <div className="relative">
                    <input 
                      type={showKey ? "text" : "password"}
                      value={groqKey}
                      onChange={e => setGroqKey(e.target.value)}
                      placeholder="gsk_..."
                      className="w-full bg-white border border-border p-3 pl-3 pr-10 rounded-xl text-sm outline-none"
                    />
                    <button onClick={() => setShowKey(!showKey)} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-placeholder">
                      {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <button onClick={handleSaveGroqKey} disabled={groqLoading || !groqKey.trim()} className="w-full btn-primary py-3 rounded-xl flex items-center justify-center gap-2 text-sm font-bold">
                  {groqLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save API Key"}
                </button>
                <div className="pt-2 text-center">
                  <a href="https://console.groq.com/keys" target="_blank" rel="noopener noreferrer" className="text-[10px] text-primary font-bold inline-flex items-center gap-1 uppercase tracking-wider">
                    Get Free GROQ Key <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Google */}
          <div className="flex flex-col">
            <button onClick={() => setActiveTab(activeTab === 'google' ? '' : 'google')} className="flex items-center justify-between p-4 active:bg-gray-50 transition-colors text-left">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-text-primary">Google / Gmail</span>
                  <span className={cn("text-xs font-semibold", user?.isGoogleConnected ? "text-success" : "text-text-muted")}>
                    {user?.isGoogleConnected ? "Connected" : "Not connected"}
                  </span>
                </div>
              </div>
              <ChevronRight className={cn("w-5 h-5 text-text-placeholder transition-transform", activeTab === 'google' && "rotate-90")} />
            </button>
            {activeTab === 'google' && (
              <div className="p-4 bg-gray-50 border-t border-border space-y-4">
                <p className="text-xs text-text-secondary leading-relaxed font-medium">Used to send personalized job applications from your own email address.</p>
                {user?.isGoogleConnected ? (
                  <button onClick={handleGoogleDisconnect} disabled={loading} className="w-full bg-white border border-danger/20 text-danger font-bold py-3 rounded-xl text-sm">
                    {loading ? "Disconnecting..." : "Disconnect Google"}
                  </button>
                ) : (
                  <button onClick={handleGoogleConnect} disabled={loading} className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl text-sm shadow-md">
                    {loading ? "Connecting..." : "Connect Google"}
                  </button>
                )}
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Integrations Group */}
      <div className="px-4 space-y-2">
        <h3 className="text-xs font-bold text-text-muted uppercase tracking-wider pl-2">Integrations</h3>
        <div className="bg-white rounded-2xl overflow-hidden border border-border shadow-sm divide-y divide-border">
          
          {/* Telegram */}
          <div className="flex flex-col">
            <button onClick={() => setActiveTab(activeTab === 'telegram' ? '' : 'telegram')} className="flex items-center justify-between p-4 active:bg-gray-50 transition-colors text-left">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-sky-100 text-sky-500 flex items-center justify-center shrink-0">
                  <Send className="w-4 h-4" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-text-primary">Telegram Sync</span>
                  <span className={cn("text-xs font-semibold", user?.isTelegramConnected ? "text-success" : "text-text-muted")}>
                    {user?.isTelegramConnected ? "Connected" : "Inactive"}
                  </span>
                </div>
              </div>
              <ChevronRight className={cn("w-5 h-5 text-text-placeholder transition-transform", activeTab === 'telegram' && "rotate-90")} />
            </button>
            {activeTab === 'telegram' && (
              <div className="p-4 bg-gray-50 border-t border-border space-y-4">
                <p className="text-xs text-text-secondary leading-relaxed font-medium">Monitor job channels and extract opportunities in real-time.</p>
                
                {user?.isTelegramConnected ? (
                  <button onClick={handleTelegramDisconnect} disabled={loading} className="w-full bg-white border border-danger/20 text-danger font-bold py-3 rounded-xl text-sm">
                    {loading ? "Disconnecting..." : "Disconnect Telegram"}
                  </button>
                ) : (
                  <div className="space-y-4">
                    {step === "phone" ? (
                      <div className="space-y-3">
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-placeholder" />
                          <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91 99999 99999" className="w-full bg-white border border-border py-3 pl-9 pr-3 rounded-xl text-sm outline-none font-medium" />
                        </div>
                        <button onClick={handleSendOtp} disabled={loading || !phone} className="w-full bg-sky-500 text-white font-bold py-3 rounded-xl text-sm shadow-md flex items-center justify-center gap-2">
                          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Smartphone className="w-4 h-4" /> Send OTP</>}
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="relative">
                          <ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-placeholder" />
                          <input type="text" maxLength={5} value={otp} onChange={e => setOtp(e.target.value)} placeholder="00000" className="w-full bg-white border border-border py-3 pl-9 pr-3 rounded-xl text-lg tracking-[0.5em] text-center font-bold outline-none" />
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => setStep('phone')} className="flex-1 bg-white border border-border py-3 rounded-xl text-sm font-bold">Back</button>
                          <button onClick={handleVerifyOtp} disabled={loading || otp.length < 5} className="flex-[2] bg-sky-500 text-white font-bold py-3 rounded-xl text-sm shadow-md">
                            {loading ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "Verify OTP"}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Push Notifications */}
          <div className="flex flex-col">
            <button onClick={() => setActiveTab(activeTab === 'push' ? '' : 'push')} className="flex items-center justify-between p-4 active:bg-gray-50 transition-colors text-left border-t border-border">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center shrink-0">
                  <Bell className="w-4 h-4" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-text-primary">Push Notifications</span>
                  <span className={cn("text-xs font-semibold", pushStatus ? "text-success" : "text-text-muted")}>
                    {pushStatus ? "Enabled" : "Disabled"}
                  </span>
                </div>
              </div>
              <ChevronRight className={cn("w-5 h-5 text-text-placeholder transition-transform", activeTab === 'push' && "rotate-90")} />
            </button>
            {activeTab === 'push' && (
              <div className="p-4 bg-gray-50 border-t border-border space-y-4">
                <p className="text-xs text-text-secondary leading-relaxed font-medium">Receive real-time alerts for new job matches and applications.</p>
                
                {pushStatus ? (
                  <p className="text-xs text-success font-bold py-2 text-center">Notifications are active.</p>
                ) : (
                  <button onClick={handleEnablePush} className="w-full bg-purple-600 text-white font-bold py-3 rounded-xl text-sm shadow-md flex items-center justify-center gap-2">
                    <Bell className="w-4 h-4" /> Enable Notifications
                  </button>
                )}
              </div>
            )}
          </div>

        </div>
      </div>

      {/* About Group */}
      <div className="px-4 space-y-2">
        <h3 className="text-xs font-bold text-text-muted uppercase tracking-wider pl-2">About</h3>
        <div className="bg-white rounded-2xl overflow-hidden border border-border shadow-sm divide-y divide-border">
          <button onClick={() => openExternalUrl('https://autoapply-ai.duckdns.org/privacy')} className="flex items-center justify-between p-4 active:bg-gray-50 transition-colors w-full text-left">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-gray-100 text-gray-600 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <span className="text-sm font-bold text-text-primary">Privacy Policy</span>
            </div>
            <ChevronRight className="w-5 h-5 text-text-placeholder" />
          </button>
          <button onClick={() => openExternalUrl('https://autoapply-ai.duckdns.org/terms')} className="flex items-center justify-between p-4 active:bg-gray-50 transition-colors w-full text-left">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-gray-100 text-gray-600 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <span className="text-sm font-bold text-text-primary">Terms of Service</span>
            </div>
            <ChevronRight className="w-5 h-5 text-text-placeholder" />
          </button>
        </div>
      </div>

      {/* Logout */}
      <div className="px-4 pt-4">
        <button onClick={handleLogout} className="w-full bg-white border border-danger/20 text-danger rounded-2xl p-4 font-bold flex items-center justify-center gap-2 shadow-sm">
          <LogOut className="w-5 h-5" /> Sign Out
        </button>
      </div>

      {/* Danger Zone */}
      <div className="px-4 pt-8">
        <div className="bg-danger/5 border border-danger/20 rounded-2xl p-4">
          <h4 className="text-lg font-bold text-danger mb-2">Danger Zone</h4>
          <p className="text-xs text-danger/80 mb-4 font-medium">Permanently delete your account and all data. This cannot be undone.</p>
          <button 
            onClick={() => setShowDeleteModal(true)}
            className="w-full bg-danger text-white font-bold py-3 rounded-xl text-sm shadow-md"
          >
            Delete Account
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-xl font-bold text-danger mb-2">Delete Account</h3>
            <p className="text-sm text-text-muted mb-6">
              This action is <strong>irreversible</strong>.
            </p>
            <div className="space-y-4 mb-6">
              <div>
                <label className="text-[10px] font-bold text-text-muted uppercase mb-1 block">Type your email ({user?.email})</label>
                <input
                  type="email"
                  value={deleteEmail}
                  onChange={e => setDeleteEmail(e.target.value)}
                  className="w-full border border-border p-3 rounded-xl text-sm"
                  placeholder={user?.email}
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-text-muted uppercase mb-1 block">Type DELETE to confirm</label>
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={e => setDeleteConfirmText(e.target.value)}
                  className="w-full border border-border p-3 rounded-xl text-sm uppercase"
                  placeholder="DELETE"
                />
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => { setShowDeleteModal(false); setDeleteEmail(""); setDeleteConfirmText(""); }}
                disabled={deleteLoading}
                className="flex-1 py-3 text-sm font-bold border border-border rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={deleteLoading || deleteEmail !== user?.email || deleteConfirmText !== "DELETE"}
                className="flex-[2] py-3 bg-danger text-white text-sm font-bold rounded-xl disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {deleteLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
