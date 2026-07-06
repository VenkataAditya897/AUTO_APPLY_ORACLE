import { ReactNode, useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import MobileDrawer from '@/mobile/components/MobileDrawer';
import { isMobileApp } from '@/mobile/utils/platform';
import { motion, AnimatePresence } from 'motion/react';
import { useLocation, useNavigate } from 'react-router-dom';
import GoogleConnectModal from './GoogleConnectModal';
import TrialBanner from './TrialBanner';
import { useAuth } from '@/context/AuthContext';
import { Send, Menu } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useMobilePushSetup } from '@/mobile/hooks/useMobilePushSetup';

interface LayoutProps {
  children: ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Initialize push notifications on mobile
  useMobilePushSetup();

  useEffect(() => {
    // Close sidebar on route change
    setIsSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    // GoogleConnectModal forced popup removed
  }, [location.pathname, user]);

  return (
    <div className="min-h-screen bg-bg-secondary flex relative">
      {isMobileApp() ? (
        <MobileDrawer isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
      ) : (
        <>
          {/* Mobile Backdrop for web */}
          <AnimatePresence>
            {isSidebarOpen && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsSidebarOpen(false)}
                className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[45] lg:hidden"
              />
            )}
          </AnimatePresence>
          <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
        </>
      )}
      
      <main className={cn(
        "flex-1 min-w-0 min-h-screen flex flex-col pt-16 lg:pt-0",
        !isMobileApp() && "lg:ml-[280px]"
      )}>
        <header className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-surface/95 backdrop-blur-md border-b border-border flex items-center justify-between px-4 z-[40]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center">
              <Send className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-lg text-text-primary tracking-tight">AutoApply AI</span>
          </div>
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 text-text-muted hover:text-text-primary transition-colors lg:hidden rounded-lg hover:bg-black/5"
            aria-label="Open sidebar"
          >
            <Menu className="w-6 h-6" />
          </button>
        </header>

        <TrialBanner />

        <div className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="p-4 md:p-6 pb-10 max-w-7xl mx-auto w-full"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <GoogleConnectModal 
        isOpen={showModal} 
        onClose={() => setShowModal(false)} 
      />
    </div>
  );
}
