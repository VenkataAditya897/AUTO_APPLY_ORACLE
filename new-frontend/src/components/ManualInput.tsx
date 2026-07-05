import { useState } from 'react';
import { Plus, ArrowUpRight, FileText, Mail } from 'lucide-react';
import API from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { isMobileApp } from '@/mobile/utils/platform';
import MobileManualEntry from '@/mobile/components/MobileManualEntry';

export default function ManualInput() {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [showAuthWarning, setShowAuthWarning] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async () => {
    if (!content.trim()) return;
    setLoading(true);
    try {
      const autoSend = localStorage.getItem('autoSend') === 'true';
      await API.post('/manual/add', { text: content, auto_send: autoSend });
      setContent('');
    } catch (error) {
      console.error('Failed to add job manually', error);
    } finally {
      setLoading(false);
    }
  };

  if (isMobileApp()) {
    return (
      <MobileManualEntry 
        content={content} 
        setContent={setContent} 
        loading={loading} 
        handleSubmit={handleSubmit} 
        showAuthWarning={showAuthWarning} 
      />
    );
  }

  return (
    <div className="card p-5 bg-white border border-border shadow-sm group relative overflow-hidden">
      <AnimatePresence>
        {showAuthWarning && (
          <motion.div 
            initial={{ opacity: 0, y: -50, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: -50, x: "-50%" }}
            className="fixed top-8 left-1/2 z-[99999] p-5 bg-red-600 text-white rounded-2xl shadow-[0_20px_40px_rgba(220,38,38,0.4)] flex items-center justify-between min-w-[320px] max-w-[90vw] border border-red-500"
          >
            <div className="flex items-center gap-3">
              <Mail className="w-6 h-6 flex-shrink-0 text-white" />
              <span className="text-sm font-bold text-white tracking-wide">Action Required: Connect Gmail to submit jobs. Redirecting...</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center justify-between mb-4 mt-2">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-bg-secondary border border-border text-primary flex items-center justify-center transition-transform duration-500 group-hover:scale-105 shadow-sm">
            <Plus className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-text-primary text-sm uppercase tracking-tight">Add Job Details</h3>
            <p className="text-[9px] font-bold text-text-muted uppercase tracking-wider">Manual Job Entry</p>
          </div>
        </div>
        <FileText className="w-4 h-4 text-text-placeholder group-hover:text-primary transition-colors" />
      </div>
      <textarea
        className="input min-h-[140px] mb-3 text-xs resize-none focus:bg-white transition-all shadow-inner"
        placeholder="Paste job description or link here. AI will assist with the application..."
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />
      <button 
        onClick={handleSubmit}
        disabled={loading || !content.trim()}
        className="btn-primary w-full h-10 flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider"
      >
        {loading ? (
          <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
        ) : (
          <>
            <ArrowUpRight className="w-3.5 h-3.5" /> Submit Job
          </>
        )}
      </button>
    </div>
  );
}

