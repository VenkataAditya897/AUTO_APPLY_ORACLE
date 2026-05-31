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

            <div className="p-8 sm:p-16 space-y-8 sm:space-y-10">
              <div className="flex flex-col items-center text-center space-y-6 sm:space-y-8">
                <div className="relative">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-[28px] sm:rounded-[32px] bg-black flex items-center justify-center shadow-2xl relative z-10">
                        <Mail className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
                    </div>
                    <div className="absolute -bottom-1 -right-1 sm:-bottom-2 sm:-right-2 w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-white border border-neutral-100 shadow-xl flex items-center justify-center z-20">
                        <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-black" />
                    </div>
                </div>

                <div className="space-y-3">
                  <h2 className="text-2xl sm:text-4xl font-bold text-black tracking-tighter">Initialize Outreach</h2>
                  <p className="text-neutral-500 font-medium tracking-tight text-xs sm:text-sm max-w-[280px] leading-relaxed mx-auto">
                    Establish secure Gmail connection to activate autonomous application dispersal.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="p-6 bg-neutral-50/50 border border-neutral-100 rounded-3xl space-y-4">
                    <div className="flex items-center gap-4">
                        <div className="w-1.5 h-1.5 rounded-full bg-black" />
                        <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Permissions required: Email Read, Send, Metadata</p>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="w-1.5 h-1.5 rounded-full bg-black" />
                        <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Security: End-to-end encrypted session keys</p>
                    </div>
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <button 
                  onClick={handleAuthorize}
                  disabled={loading}
                  className="w-full btn-primary h-16 shadow-[0_20px_40px_rgba(0,0,0,0.2)]"
                >
                  {loading ? (
                    <Loader2 className="w-6 h-6 animate-spin mx-auto" />
                  ) : (
                    <>
                      AUTHORIZE GOOGLE ACCESS
                      <ArrowRight className="w-4 h-4 ml-3" />
                    </>
                  )}
                </button>
                <button 
                  onClick={handleGoToSettings}
                  className="w-full py-4 text-[10px] font-black uppercase tracking-[0.3em] text-neutral-300 hover:text-black transition-colors"
                >
                  Configure in Settings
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
