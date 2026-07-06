import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, ChevronRight, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function InAppBanner() {
  const [isVisible, setIsVisible] = useState(false);
  const [jobCount, setJobCount] = useState(1);
  const navigate = useNavigate();

  useEffect(() => {
    const handleShowBanner = (e: Event) => {
      const customEvent = e as CustomEvent;
      const count = customEvent.detail?.count || 1;
      
      setJobCount(count);
      setIsVisible(true);

      // Auto-hide after 5 seconds
      setTimeout(() => {
        setIsVisible(false);
      }, 5000);
    };

    window.addEventListener('showInAppBanner', handleShowBanner);
    return () => {
      window.removeEventListener('showInAppBanner', handleShowBanner);
    };
  }, []);

  if (!isVisible) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -100, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        className="fixed top-safe pt-4 px-4 w-full z-[100] pointer-events-none flex justify-center"
      >
        <div 
          onClick={() => {
            setIsVisible(false);
            navigate('/others');
          }}
          className="pointer-events-auto bg-surface/95 backdrop-blur-xl border border-white/10 shadow-2xl rounded-2xl p-4 w-full max-w-md flex items-center gap-4 cursor-pointer hover:bg-surface transition-colors"
        >
          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
            <Bell className="w-5 h-5 text-primary" />
          </div>
          
          <div className="flex-1 min-w-0">
            <h4 className="font-bold text-text-primary text-sm truncate">
              {jobCount === 1 ? 'New Job Opportunity' : `${jobCount} New Job Opportunities`}
            </h4>
            <p className="text-text-muted text-xs truncate">
              {jobCount === 1 ? '1 new opportunity found.' : `${jobCount} new opportunities are waiting for you.`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button className="text-xs font-semibold text-primary">View</button>
            <ChevronRight className="w-4 h-4 text-text-muted" />
          </div>
          
          <button 
            onClick={(e) => {
              e.stopPropagation();
              setIsVisible(false);
            }}
            className="absolute -top-2 -right-2 bg-surface border border-white/10 rounded-full p-1 shadow-lg hover:bg-surface-hover"
          >
            <X className="w-3 h-3 text-text-muted" />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
