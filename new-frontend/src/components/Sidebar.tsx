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

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

export default function Sidebar({ isOpen, setIsOpen }: SidebarProps) {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      <aside className={cn(
        "fixed left-0 top-0 bottom-0 w-[280px] bg-surface border-r border-border shadow-sm flex flex-col z-50 transition-transform duration-300",
        isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      )}>
        <div className="p-6 flex-1 overflow-y-auto">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-indigo-600 text-white flex items-center justify-center shadow-sm">
                <Send className="w-4 h-4" />
              </div>
              <span className="font-bold text-lg text-text-primary tracking-tight">AutoApply AI</span>
            </div>
            <button 
              className="lg:hidden p-1 text-text-muted hover:text-text-primary"
              onClick={() => setIsOpen(false)}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
  
          <nav className="space-y-1">
            {navItems.map((item) => {
              if ((item.name === 'Admin' || item.name === 'Failed Links') && !user?.isAdmin) return null;
              const isTelegram = item.name === 'Telegram';
              const navLink = (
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
                      "flex items-center justify-between h-10 px-3 rounded-lg transition-all duration-200 text-text-muted group relative",
                      "hover:bg-bg-secondary hover:text-text-primary",
                      isActive && "bg-primary-light text-primary font-medium"
                    )
                  }
                >
                  <div className="flex items-center gap-3">
                    <item.icon className={cn("w-4 h-4")} />
                    <span className="text-sm">{item.name}</span>
                  </div>
                  {isTelegram && !user?.isTelegramConnected && (
                    <ShieldCheck className="w-3 h-3 text-text-placeholder" />
                  )}
                </NavLink>
              );
              return navLink;
            })}
          </nav>
        </div>
  
        <div className="mt-auto p-4 space-y-2 border-t border-border">

          <button
            onClick={() => setIsFeedbackOpen(true)}
            className="flex items-center gap-3 w-full px-3 py-2 text-primary hover:bg-primary-light rounded-lg transition-all duration-200 text-sm font-bold mb-2"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Give Feedback</span>
          </button>

          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2 text-text-muted hover:text-danger hover:bg-danger-light rounded-lg transition-all duration-200 group text-sm font-medium"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <FeedbackModal isOpen={isFeedbackOpen} onClose={() => setIsFeedbackOpen(false)} />
    </>
  );
}
