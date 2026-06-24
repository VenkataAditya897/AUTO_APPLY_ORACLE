import { motion, AnimatePresence } from 'motion/react';
import { Mail, ShieldCheck, X, ArrowRight, Loader2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import API from '@/services/api';

interface GoogleConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function GoogleConnectModal({ isOpen, onClose }: GoogleConnectModalProps) {
  const { refreshUser } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleAuthorize = async () => {
    setLoading(true);
    try {
        const response = await API.get('/auth/google/login');
        if (response.data && response.data.auth_url) {
            window.location.href = response.data.auth_url;
        } else {
            throw new Error('No auth URL returned');
        }
    } catch (error) {
        console.error('Auth failed', error);
        setLoading(false);
    }
  };

  const handleGoToSettings = () => {
    onClose();
    navigate('/settings#google');
  };

  useEffect(() => {
    if (isOpen) {
      localStorage.setItem('google_connect_modal_shown', 'true');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-white/20 backdrop-blur-[20px]"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: "spring", damping: 20, stiffness: 100 }}
            className="glass-modal w-full max-w-lg overflow-hidden relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Close Button */}
            <button 
                onClick={onClose}
                className="absolute top-8 right-8 text-neutral-300 hover:text-black hover:bg-neutral-50 p-2 rounded-full transition-all group"
            >
                <X className="w-5 h-5 group-hover:rotate-90 transition-transform" />
            </button>

            <div className="p-8 sm:p-12 space-y-8">
              <div className="flex flex-col items-center text-center space-y-6">
                <div className="relative">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center shadow-inner relative z-10">
                        <Mail className="w-8 h-8 text-primary" />
                    </div>
                    <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-white border border-border shadow-md flex items-center justify-center z-20">
                        <ShieldCheck className="w-4 h-4 text-success" />
                    </div>
                </div>

                <div className="space-y-3">
                  <h2 className="text-2xl font-bold text-text-primary tracking-tight">Connect Your Gmail Account</h2>
                  <p className="text-text-muted font-medium text-sm leading-relaxed max-w-sm mx-auto">
                    Connect your Gmail account to enable automated job applications.<br/><br/>
                    AutoApply only sends application emails on your behalf and does not read, modify, or delete your personal emails.
                  </p>
                </div>
              </div>

              <div className="p-4 bg-success/5 border border-success/20 rounded-xl space-y-2 flex items-start gap-3">
                <div className="mt-0.5"><ShieldCheck className="w-5 h-5 text-success" /></div>
                <div>
                  <p className="text-sm font-semibold text-text-primary mb-1">🔒 Your Gmail account is used only for sending job application emails.</p>
                  <p className="text-xs text-text-muted">We do not access your personal conversations, inbox history, or private email content.</p>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <button 
                  onClick={handleAuthorize}
                  disabled={loading}
                  className="w-full btn-primary h-12 shadow-sm font-bold text-sm tracking-wide"
                >
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin mx-auto" />
                  ) : (
                    <>
                      Connect Gmail
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </>
                  )}
                </button>
                <button 
                  onClick={onClose}
                  className="w-full h-12 text-sm font-semibold text-text-muted hover:text-text-primary hover:bg-bg-secondary rounded-xl transition-colors"
                >
                  Maybe Later
                </button>
              </div>
            </div>
            
            {/* Decostrative Element */}
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-linear-to-r from-transparent via-neutral-100 to-transparent" />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
