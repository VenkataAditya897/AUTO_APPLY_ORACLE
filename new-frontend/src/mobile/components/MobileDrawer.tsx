import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Mail, 
  MoreHorizontal, 
  Send, 
  User, 
  LogOut,
  ShieldCheck,
  Settings,
  X,
  MessageSquare,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import FeedbackModal from '@/components/FeedbackModal';
import { motion, AnimatePresence } from 'motion/react';

const navItems = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Emails', path: '/emails', icon: Mail },
  { name: 'Job Links', path: '/others', icon: MoreHorizontal },
  { name: 'Telegram', path: '/telegram', icon: Send },
  { name: 'Profile', path: '/profile', icon: User },
  { name: 'Settings', path: '/settings', icon: Settings },
  { name: 'Admin', path: '/admin', icon: ShieldCheck },
  { name: 'Failed Links', path: '/admin/failures', icon: AlertCircle },
];

interface MobileDrawerProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

export default function MobileDrawer({ isOpen, setIsOpen }: MobileDrawerProps) {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[45]"
          />
        )}
      </AnimatePresence>

      <aside className={cn(
        "fixed left-0 top-0 bottom-0 w-[85vw] max-w-[320px] bg-surface shadow-2xl flex flex-col z-50 transition-transform duration-300 rounded-r-3xl border-r border-border",
        isOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-6 flex-1 overflow-y-auto">
          <div className="flex items-center justify-between mb-8 mt-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-indigo-600 text-white flex items-center justify-center shadow-md">
                <Send className="w-5 h-5" />
              </div>
              <span className="font-bold text-xl text-text-primary tracking-tight">AutoApply AI</span>
            </div>
            <button 
              className="p-2 text-text-muted bg-gray-100 rounded-full"
              onClick={() => setIsOpen(false)}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
  
          <nav className="space-y-2 mt-4">
            {navItems.map((item) => {
              if ((item.name === 'Admin' || item.name === 'Failed Links') && !user?.isAdmin) return null;
              const isTelegram = item.name === 'Telegram';
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={(e) => {
                    setIsOpen(false);
                    if (isTelegram && !user?.isTelegramConnected) {
                      e.preventDefault();
                      navigate('/settings#telegram');
                    }
                  }}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center justify-between h-12 px-4 rounded-xl transition-all duration-200 text-text-secondary",
                      isActive ? "bg-primary text-white font-bold shadow-md" : "hover:bg-bg-secondary hover:text-text-primary font-medium"
                    )
                  }
                >
                  <div className="flex items-center gap-4">
                    <item.icon className={cn("w-5 h-5")} />
                    <span className="text-base">{item.name}</span>
                  </div>
                  {isTelegram && !user?.isTelegramConnected && (
                    <ShieldCheck className="w-4 h-4 text-text-placeholder" />
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>
  
        <div className="p-6 space-y-3 pb-[calc(env(safe-area-inset-bottom)+24px)]">
          <button
            onClick={() => setIsFeedbackOpen(true)}
            className="flex items-center gap-4 w-full px-4 py-3 bg-primary/10 text-primary rounded-xl font-bold"
          >
            <MessageSquare className="w-5 h-5" />
            <span className="text-base">Give Feedback</span>
          </button>

          <button
            onClick={handleLogout}
            className="flex items-center gap-4 w-full px-4 py-3 bg-danger-light text-danger rounded-xl font-bold"
          >
            <LogOut className="w-5 h-5" />
            <span className="text-base">Sign Out</span>
          </button>
        </div>
      </aside>

      <FeedbackModal isOpen={isFeedbackOpen} onClose={() => setIsFeedbackOpen(false)} />
    </>
  );
}
