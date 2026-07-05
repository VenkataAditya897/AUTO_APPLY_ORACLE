import { useState } from 'react';
import { ArrowUpRight, FileText, Mail, FileCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';

interface MobileManualEntryProps {
  content: string;
  setContent: (val: string) => void;
  loading: boolean;
  handleSubmit: () => void;
  showAuthWarning: boolean;
}

export default function MobileManualEntry({
  content,
  setContent,
  loading,
  handleSubmit,
  showAuthWarning
}: MobileManualEntryProps) {
  const [focused, setFocused] = useState(false);

  const handleInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
    const target = e.target as HTMLTextAreaElement;
    target.style.height = '500px';
    target.style.height = Math.max(500, target.scrollHeight) + 'px';
  };

  return (
    <div className="relative flex flex-col bg-surface overflow-visible rounded-3xl pb-[env(safe-area-inset-bottom)]">
      
      {/* Toast Warning */}
      <AnimatePresence>
        {showAuthWarning && (
          <motion.div 
            initial={{ opacity: 0, y: -50, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: -50, x: "-50%" }}
            className="fixed top-6 left-1/2 z-[100] p-4 bg-red-600 text-white rounded-2xl shadow-[0_10px_30px_rgba(220,38,38,0.3)] flex items-center justify-between w-[90vw] max-w-[400px] border border-red-500"
          >
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 flex-shrink-0 text-white" />
              <span className="text-sm font-bold text-white leading-tight">Connect Gmail to submit jobs. Redirecting...</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1 flex flex-col px-3 pt-6 pb-0">
        
        {/* Header section */}
        <div className="flex flex-col items-center justify-center mb-6 pt-2">
          <div className="w-16 h-16 rounded-[1.25rem] bg-gradient-to-br from-indigo-100 to-primary/10 border border-border shadow-sm flex items-center justify-center text-primary mb-3">
            <FileText className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-text-primary tracking-tight">Manual Job Entry</h2>
          <p className="text-xs font-medium text-text-muted mt-1 text-center px-4">
            Paste a job description or link below. AutoApply AI will assist with your application automatically.
          </p>
        </div>

        {/* Input Area */}
        <div
  className={`relative rounded-[1.5rem] border transition-colors duration-300 shadow-sm bg-white overflow-hidden flex flex-col ${focused ? 'border-primary shadow-[0_4px_20px_rgba(79,70,229,0.15)]' : 'border-border'}`}>
          <textarea
            className="w-full h-[500px] min-h-[500px] p-6 text-base bg-transparent outline-none resize-none leading-7 text-text-primary placeholder:text-text-placeholder"
            placeholder="E.g. Senior Frontend Engineer at Acme Corp...
Or https://linkedin.com/jobs/..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onInput={handleInput}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
          />
          {content.trim().length > 0 && (
            <div className="absolute bottom-3 right-3 text-[10px] font-bold text-text-muted uppercase tracking-widest bg-gray-50 px-2 py-1 rounded-md">
              {content.length} chars
            </div>
          )}
        </div>
      </div>

      {/* Button placed naturally below the form */}
      <div className="px-3 pt-5 pb-6 sm:pb-8">
        <button 
          onClick={handleSubmit}
          disabled={loading || !content.trim()}
          className={`w-full h-14 flex items-center justify-center gap-3 text-base font-bold shadow-lg rounded-2xl active:scale-95 transition-all ${
            !content.trim() 
              ? 'bg-gray-100 text-text-placeholder shadow-none cursor-not-allowed' 
              : 'bg-primary text-white hover:bg-primary/90'
          }`}
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              {content.trim() ? <FileCheck className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
              {content.trim() ? 'Submit Job' : 'Paste Details to Submit'}
            </>
          )}
        </button>
      </div>

    </div>
  );
}
