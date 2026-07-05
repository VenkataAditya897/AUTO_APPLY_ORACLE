import { useState, useEffect, Fragment, useMemo } from 'react';
import { 
  Mail, 
  ChevronDown, 
  ChevronRight, 
  RefreshCw, 
  Send as SendIcon, 
  Search,
  Filter,
  MoreVertical,
  Paperclip,
  CheckCircle2,
  Clock,
  Zap,
  X,
  Check
} from 'lucide-react';
import API from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useTimeline } from '@/context/TimelineContext';
import { cn } from '@/lib/utils';
import MobilePullToRefresh from '@/mobile/components/MobilePullToRefresh';
import { motion, AnimatePresence } from 'motion/react';
import TimelineFilter from '@/components/TimelineFilter';
import Pagination from '@/components/Pagination';
import BulkActionBar from '@/components/BulkActionBar';
import { useWebSocket } from '@/context/WebSocketContext';
import { useNavigate } from 'react-router-dom';
import { isMobileApp } from '@/mobile/utils/platform';
import MobileEmails from '@/mobile/pages/MobileEmails';

interface Email {
  id: string;
  receiver: string;
  subject: string;
  preview: string;
  body: string;
  status: 'PENDING' | 'SENT' | 'FAILED';
  hasAttachment: boolean;
  attachmentPath?: string;
  jobPost: string;
  createdAt: string;
}

export default function EmailsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { selectedTimeline } = useTimeline();
  const { lastUpdate } = useWebSocket();
  const [emails, setEmails] = useState<Email[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'SENT'>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showAuthWarning, setShowAuthWarning] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const [autoSend, setAutoSend] = useState<boolean>(() => {
    return localStorage.getItem('autoSend') === 'true';
  });
  const [sentConfirmIds, setSentConfirmIds] = useState<Set<string>>(new Set());
  const [sendingIds, setSendingIds] = useState<Set<string>>(new Set());
  const [regeneratingIds, setRegeneratingIds] = useState<Set<string>>(new Set());
  // Track emails that were manually regenerated — always require manual send for these
  const [regeneratedIds, setRegeneratedIds] = useState<Set<string>>(new Set());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isSelectionMode, setIsSelectionMode] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [counts, setCounts] = useState({ all: 0, pending: 0, completed: 0 });
  const limit = 10;

  useEffect(() => {
    const fetchEmails = async () => {
      setLoading(true);
      try {
        const range = selectedTimeline.toLowerCase();
        const skip = (currentPage - 1) * limit;
        const statusFilter = filter.toLowerCase();
        const response = await API.get(`/analytics/emails?range=${range}&skip=${skip}&limit=${limit}&status=${statusFilter}`);
        
        const data = response.data.items.map((item: any) => ({
          id: item.id.toString(),
          receiver: item.emails && item.emails.length > 0 ? item.emails[0] : 'No recipient',
          subject: item.subject || '',
          preview: item.message ? item.message.substring(0, 50) : '',
          body: item.body || '',
          status: item.status ? item.status.toUpperCase() : 'PENDING',
          hasAttachment: !!item.attachment_path,
          attachmentPath: item.attachment_path,
          jobPost: item.message || '',
          // Ensure the UTC timestamp from backend is parsed correctly by appending Z
          createdAt: item.created_at
            ? (item.created_at.endsWith('Z') ? item.created_at : item.created_at + 'Z')
            : item.created_at
        }));
        
        setEmails(data);
        setTotalItems(response.data.total);
        if (response.data.counts) {
          setCounts(response.data.counts);
        }
      } catch (error) {
        console.error('Failed to fetch emails', error);
      } finally {
        setLoading(false);
      }
    };
    fetchEmails();
  }, [selectedTimeline, lastUpdate, currentPage, filter, refreshTrigger]);

  const refreshData = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  const toggleAutoSend = () => {
    setAutoSend(prev => {
      const next = !prev;
      localStorage.setItem('autoSend', String(next));
      return next;
    });
  };

  const handleRegenerate = async (id: string) => {
    if (!user?.hasGroqKey) {
      alert("Please add your GROQ API key in Settings → GROQ API Key before generating emails.");
      navigate('/settings');
      return;
    }
    setRegeneratingIds(prev => new Set(prev).add(id));
    try {
      // Only regenerate — never auto-send on regenerate
      const response = await API.post(`/analytics/emails/regenerate/${id}`);
      // Mark as regenerated so the UI always shows a manual Send button
      setRegeneratedIds(prev => new Set(prev).add(id));
      
      // Synchronous optimistic update: The API now waits for the generation
      // and returns the subject and body instantly.
      if (response.data.subject && response.data.body) {
        setEmails(prev => prev.map(e => e.id === id ? { 
          ...e, 
          subject: response.data.subject, 
          body: response.data.body,
          status: 'PENDING'
        } : e));
      }
    } catch (error) {
      console.error('Failed to regenerate email', error);
    } finally {
      setRegeneratingIds(prev => { const s = new Set(prev); s.delete(id); return s; });
    }
  };

  const handleMarkAsComplete = async (id: string) => {
    try {
      await API.post('/analytics/bulk-complete', { job_ids: [id] });
      handleBulkOptimisticUpdate('COMPLETE', [id]);
    } catch (error) {
      console.error('Failed to mark complete', error);
    }
  };

  const handleSend = async (id: string) => {
    if (!user?.hasGroqKey) {
      alert("Please add your GROQ API key in Settings → GROQ API Key before sending emails.");
      navigate('/settings');
      return;
    }
    if (!user?.isGoogleConnected) {
      setShowAuthWarning(true);
      setTimeout(() => navigate('/settings#google'), 2500);
      return;
    }
    setSendingIds(prev => new Set(prev).add(id));
    try {
      await API.post(`/analytics/emails/send/${id}`);
      setSentConfirmIds(prev => new Set(prev).add(id));
      // Remove from regeneratedIds once sent so it shows Application Sent
      setRegeneratedIds(prev => { const s = new Set(prev); s.delete(id); return s; });
      
      // Optimistic Update: Set to SENT, and remove from PENDING list if that's the active filter
      setEmails(prev => {
        if (filter === 'PENDING') {
          return prev.filter(e => e.id !== id);
        }
        return prev.map(e => e.id === id ? { ...e, status: 'SENT' } : e);
      });
      if (filter === 'PENDING') {
        setTotalItems(prev => Math.max(0, prev - 1));
        setCounts(prev => ({ ...prev, pending: Math.max(0, prev.pending - 1), completed: prev.completed + 1 }));
      }
      
      setTimeout(() => {
        setSentConfirmIds(prev => { const s = new Set(prev); s.delete(id); return s; });
      }, 2500);
    } catch (error) {
      console.error('Failed to send email', error);
    } finally {
      setSendingIds(prev => { const s = new Set(prev); s.delete(id); return s; });
    }
  };

  const [searchQuery, setSearchQuery] = useState('');

  const filteredEmails = useMemo(() => {
    if (!searchQuery.trim()) return emails;
    const q = searchQuery.toLowerCase().trim();
    return emails.filter(email => {
      const content = (
        (email.receiver && email.receiver.toLowerCase().includes(q)) ||
        (email.subject && email.subject.toLowerCase().includes(q)) ||
        (email.preview && email.preview.toLowerCase().includes(q)) ||
        (email.body && email.body.toLowerCase().includes(q)) ||
        (email.jobPost && email.jobPost.toLowerCase().includes(q)) ||
        (email.status && email.status.toLowerCase().includes(q))
      );
    });
  }, [emails, searchQuery]);

  const handleBulkOptimisticUpdate = (action: 'COMPLETE' | 'PENDING' | 'DELETE', ids: string[]) => {
    if (action === 'DELETE') {
      setEmails(prev => prev.filter(e => !ids.includes(e.id)));
      setTotalItems(prev => Math.max(0, prev - ids.length));
    } else {
      const newStatus = action === 'COMPLETE' ? 'SENT' : 'PENDING';
      setEmails(prev => {
        if (filter === 'PENDING' && newStatus === 'SENT') {
          return prev.filter(e => !ids.includes(e.id));
        }
        if (filter === 'SENT' && newStatus === 'PENDING') {
          return prev.filter(e => !ids.includes(e.id));
        }
        return prev.map(e => ids.includes(e.id) ? { ...e, status: newStatus } : e);
      });
      
      if (filter === 'PENDING' && newStatus === 'SENT') {
        setTotalItems(prev => Math.max(0, prev - ids.length));
        setCounts(prev => ({ ...prev, pending: Math.max(0, prev.pending - ids.length), completed: prev.completed + ids.length }));
      } else if (filter === 'SENT' && newStatus === 'PENDING') {
        setTotalItems(prev => Math.max(0, prev - ids.length));
        setCounts(prev => ({ ...prev, pending: prev.pending + ids.length, completed: Math.max(0, prev.completed - ids.length) }));
      }
    }
  };

  const allVisibleIds = filteredEmails.map(e => e.id);
  const isAllSelected = allVisibleIds.length > 0 && allVisibleIds.every(id => selectedIds.has(id));

  const toggleSelectAll = () => {
    if (isAllSelected) {
      const newSet = new Set(selectedIds);
      allVisibleIds.forEach(id => newSet.delete(id));
      setSelectedIds(newSet);
    } else {
      const newSet = new Set(selectedIds);
      allVisibleIds.forEach(id => newSet.add(id));
      setSelectedIds(newSet);
    }
  };

  const toggleSelect = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const totalPages = Math.ceil(totalItems / limit);

  return (
    <div className={cn("space-y-6 animate-fade-in relative transition-all duration-300", isSelectionMode ? "pb-[160px] md:pb-[100px]" : "pb-8")}>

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
              <span className="text-sm font-bold text-white tracking-wide">Action Required: Please authenticate your Gmail account to continue. Redirecting...</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!user?.isGoogleConnected && (
        <div className="mb-6 bg-blue-50 border border-blue-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex gap-3">
            <div className="bg-blue-100 p-2 rounded-lg shrink-0">
              <Mail className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-blue-900 mb-1">📧 Gmail Not Connected</h3>
              <p className="text-sm text-blue-800/80 leading-relaxed max-w-2xl">
                You can still generate AI-powered application emails and copy them manually.<br/>
                Connect Gmail only if you want Auto Send and one-click email delivery.<br/>
                <span className="text-xs font-medium opacity-80 mt-1 block">We never permanently store your Gmail emails. Gmail access is only used to send the emails you approve.</span>
              </p>
            </div>
          </div>
          <button onClick={() => navigate('/settings#google')} className="shrink-0 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-bold transition-colors whitespace-nowrap shadow-sm">
            Connect Gmail
          </button>
        </div>
      )}

      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-text-primary tracking-tight">Applications</h1>
          <p className="text-xs text-text-muted mt-1 font-medium">Review and manage your AI-generated job applications.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-border rounded-lg shadow-sm">
            <Clock className="w-3.5 h-3.5 text-warning" />
            <span className="text-xs font-bold text-text-secondary">{counts.pending} Pending</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-border rounded-lg shadow-sm">
            <CheckCircle2 className="w-3.5 h-3.5 text-success" />
            <span className="text-xs font-bold text-text-secondary">{counts.completed} Sent</span>
          </div>
        </div>
      </header>

      <div className="lg:sticky lg:top-0 z-40 -mx-4 px-4 py-2 md:py-3 md:-mx-6 md:px-6 lg:-mx-8 lg:px-8 lg:backdrop-blur-xl lg:bg-white/80 border-b border-border lg:shadow-sm mb-3 lg:mb-6 flex flex-col gap-2.5 lg:gap-4 bg-transparent lg:bg-white/80">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 lg:gap-3">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="flex-1 min-w-0">
              <TimelineFilter />
            </div>
            
            {/* COMPACT MOBILE AUTO-SEND TOGGLE */}
            {isMobileApp() && (
              !user?.isGoogleConnected ? (
                <div
                  title="Connect Gmail to enable automatic email sending."
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border bg-gray-50 border-border text-xs font-bold text-text-placeholder shadow-sm shrink-0 h-9 cursor-not-allowed"
                >
                  <span>Auto Send</span>
                  <span className="relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent bg-gray-200 opacity-70">
                    <span className="pointer-events-none flex items-center justify-center h-4 w-4 transform rounded-full bg-white shadow ring-0 translate-x-0">
                      <span className="text-[8px] leading-none">🔒</span>
                    </span>
                  </span>
                </div>
              ) : (
                <button
                  onClick={toggleAutoSend}
                  title={autoSend ? 'Auto-Send ON' : 'Auto-Send OFF'}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border bg-white border-border text-xs font-bold text-text-secondary shadow-sm shrink-0 h-9 active:scale-95 transition-transform"
                >
                  <span className={autoSend ? "text-primary" : "text-text-secondary"}>Auto Send</span>
                  <span className={cn(
                    "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out",
                    autoSend ? "bg-primary" : "bg-gray-200"
                  )}>
                    <span className={cn(
                      "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out",
                      autoSend ? "translate-x-4" : "translate-x-0"
                    )} />
                  </span>
                </button>
              )
            )}

            <button 
              onClick={refreshData}
              className={cn("p-2 w-9 h-9 items-center justify-center bg-white text-text-muted hover:text-primary hover:bg-primary/10 border border-border shadow-sm rounded-lg transition-colors cursor-pointer shrink-0", isMobileApp() ? "hidden" : "flex")}
              title="Refresh Data"
            >
              <RefreshCw className={cn("w-4 h-4", loading && "animate-spin text-primary")} />
            </button>
          </div>
          <div className={cn("flex items-center gap-3", isMobileApp() && "hidden")}>
            {/* Desktop Auto-Send Toggle */}
            {!user?.isGoogleConnected ? (
              <div
                title="Connect Gmail to enable automatic email sending."
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[9px] font-bold uppercase tracking-widest transition-all duration-200 shadow-sm bg-gray-50 text-text-placeholder border-border cursor-not-allowed"
              >
                <Zap className="w-3 h-3 fill-gray-200 text-text-placeholder" />
                Auto-Send: Off
                {/* Toggle pill disabled */}
                <span className="relative inline-flex w-7 h-4 rounded-full transition-colors duration-200 flex-shrink-0 bg-gray-200">
                  <span className="absolute top-0.5 w-3 h-3 rounded-full bg-white shadow transition-transform duration-200 translate-x-0.5" />
                </span>
                <div className="ml-1 flex items-center justify-center" title="Connect Gmail to enable automatic email sending.">
                  <span className="text-[10px]">🔒</span>
                </div>
              </div>
            ) : (
              <button
                onClick={toggleAutoSend}
                title={autoSend ? 'Auto-Send is ON — emails are sent automatically' : 'Auto-Send is OFF — emails are generated and you send manually'}
                className={cn(
                  "flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[9px] font-bold uppercase tracking-widest transition-all duration-200 shadow-sm",
                  autoSend
                    ? "bg-primary text-white border-primary shadow-primary/20"
                    : "bg-white text-text-muted border-border hover:border-primary/40 hover:text-primary"
                )}
              >
                <Zap className={cn("w-3 h-3", autoSend && "fill-white")} />
                Auto-Send: {autoSend ? 'On' : 'Off'}
                {/* Toggle pill */}
                <span className={cn(
                  "relative inline-flex w-7 h-4 rounded-full transition-colors duration-200 flex-shrink-0",
                  autoSend ? "bg-white/30" : "bg-border"
                )}>
                  <span className={cn(
                    "absolute top-0.5 w-3 h-3 rounded-full bg-white shadow transition-transform duration-200",
                    autoSend ? "translate-x-3.5" : "translate-x-0.5"
                  )} />
                </span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col md:flex-row items-start sm:items-center justify-between gap-2.5 lg:gap-4">
          <div className="flex flex-wrap bg-bg-secondary p-1 rounded-lg border border-border w-full sm:w-auto">
            {['ALL', 'PENDING', 'SENT'].map((f) => {
              const countMap: Record<string, number> = {
                'ALL': counts.all,
                'PENDING': counts.pending,
                'SENT': counts.completed
              };
              return (
                <button
                  key={f}
                  onClick={() => {
                    setFilter(f as any);
                    setCurrentPage(1);
                  }}
                  className={cn(
                    "px-4 py-1 text-[10px] font-bold rounded-md transition-all uppercase tracking-wider",
                    filter === f ? "bg-white text-text-primary shadow-sm" : "text-text-muted hover:text-text-secondary"
                  )}
                >
                  {f} ({countMap[f]})
                </button>
              );
            })}
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
            {!isMobileApp() && (
              <button 
                onClick={() => {
                  setIsSelectionMode(!isSelectionMode);
                  if (isSelectionMode) setSelectedIds(new Set());
                }}
                className="px-3 py-1.5 h-9 text-xs font-bold rounded-lg border border-border shadow-sm bg-white text-text-secondary hover:text-primary transition-colors whitespace-nowrap shrink-0"
              >
                {isSelectionMode ? 'Cancel Selection' : 'Select'}
              </button>
            )}
            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-placeholder" />
              <input 
                className="input pl-9 h-9 w-full text-xs" 
                placeholder="Search emails, companies, contacts, links..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Desktop View */}
      <div className="hidden md:block card overflow-hidden bg-white shadow-sm border-border">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-bg-secondary border-b border-border">
                {isSelectionMode && (
                  <th className="px-3 sm:px-6 py-3 sm:py-4 w-8 sm:w-10">
                    <div className="flex items-center justify-center">
                      <input 
                        type="checkbox" 
                        className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                        checked={isAllSelected}
                        onChange={toggleSelectAll}
                      />
                    </div>
                  </th>
                )}
                <th className="px-3 sm:px-6 py-3 sm:py-4 w-8 sm:w-10"></th>
                <th className="px-3 sm:px-6 py-3 sm:py-4 text-[10px] sm:text-xs font-bold text-text-muted uppercase tracking-wider">Recipient</th>
                <th className="px-3 sm:px-6 py-3 sm:py-4 text-[10px] sm:text-xs font-bold text-text-muted uppercase tracking-wider">Subject</th>
                <th className="px-3 sm:px-6 py-3 sm:py-4 text-[10px] sm:text-xs font-bold text-text-muted uppercase tracking-wider text-center">Status</th>
                <th className="px-3 sm:px-6 py-3 sm:py-4 text-[10px] sm:text-xs font-bold text-text-muted uppercase tracking-wider">Date</th>
                <th className="px-3 sm:px-6 py-3 sm:py-4 w-8 sm:w-10"></th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
                {filteredEmails.length === 0 ? (
                  <tr>
                    <td colSpan={isSelectionMode ? 7 : 6} className="px-6 py-20 text-center">
                      <div className="flex flex-col items-center">
                        <div className="w-16 h-16 rounded-2xl bg-gray-50 flex items-center justify-center mb-4">
                          <Mail className="w-8 h-8 text-text-placeholder" />
                        </div>
                        <h4 className="font-bold text-text-primary mb-1">No applications found</h4>
                        <p className="text-sm text-text-muted">Start connecting channels to generate applications.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredEmails.map((email) => (
                    <Fragment key={email.id}>
                        <tr 
                          onClick={() => setExpandedId(expandedId === email.id ? null : email.id)}
                          className={cn(
                            "cursor-pointer border-b last:border-0 transition-all group relative select-none",
                            expandedId === email.id ? "bg-bg-secondary border-border" : "border-border hover:bg-bg-secondary",
                            selectedIds.has(email.id) && "bg-primary/5"
                          )}
                        >
                          {isSelectionMode && (
                            <td className="px-3 sm:px-6 py-3 sm:py-4" onClick={(e) => e.stopPropagation()}>
                              <div className="flex items-center justify-center">
                                <input 
                                  type="checkbox" 
                                  className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                                  checked={selectedIds.has(email.id)}
                                  onChange={(e) => toggleSelect(email.id, e as any)}
                                />
                              </div>
                            </td>
                          )}
                          <td className="px-3 sm:px-6 py-3 sm:py-4 relative">
                            {expandedId === email.id ? 
                              <ChevronDown className="w-3.5 h-3.5 text-primary" /> : 
                              <ChevronRight className="w-3.5 h-3.5 text-text-placeholder group-hover:text-text-secondary" />
                            }
                          </td>
                          <td className="px-3 sm:px-6 py-3 sm:py-4">
                            <div className="font-bold text-text-primary text-xs sm:text-sm mb-0.5 truncate max-w-[120px] sm:max-w-[200px]">{email.receiver}</div>
                            <div className="text-[9px] sm:text-[10px] text-text-muted truncate max-w-[120px] sm:max-w-[200px]">{email.receiver.split('@')[0]}</div>
                          </td>
                          <td className="px-3 sm:px-6 py-3 sm:py-4">
                            <div className="font-semibold text-text-secondary text-xs sm:text-sm truncate max-w-[150px] sm:max-w-[250px] mb-0.5">{email.subject}</div>
                            <div className="text-[9px] sm:text-[10px] text-text-muted truncate max-w-[150px] sm:max-w-[250px] italic">{email.preview}...</div>
                          </td>
                          <td className="px-3 sm:px-6 py-3 sm:py-4 text-center">
                            {email.status === 'SENT' ? (
                              <span className="badge badge-green px-2 py-0.5 text-[9px] sm:text-[10px]">Sent</span>
                            ) : email.status === 'PENDING' ? (
                              <span className="badge badge-amber px-2 py-0.5 text-[9px] sm:text-[10px]">Pending</span>
                            ) : (
                              <span className="badge badge-red px-2 py-0.5 text-[9px] sm:text-[10px]">Failed</span>
                            )}
                          </td>
                          <td className="px-3 sm:px-6 py-3 sm:py-4">
                             <div className="text-[10px] sm:text-xs font-semibold text-text-primary">{new Date(email.createdAt.endsWith('Z') ? email.createdAt : email.createdAt + 'Z').toLocaleDateString('en-IN', { month: 'short', day: '2-digit', timeZone: 'Asia/Kolkata' })}</div>
                             <div className="text-[9px] sm:text-[10px] text-text-muted">{new Date(email.createdAt.endsWith('Z') ? email.createdAt : email.createdAt + 'Z').toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })}</div>
                          </td>
                          <td className="px-3 sm:px-6 py-3 sm:py-4 text-right">
                            {email.hasAttachment && <Paperclip className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-text-placeholder" />}
                          </td>
                        </tr>
                      {expandedId === email.id && (
                        <tr>
                          <td colSpan={isSelectionMode ? 7 : 6} className="p-0 bg-white">
                            <motion.div 
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="p-4 sm:p-6 lg:p-8 grid lg:grid-cols-2 gap-6 lg:gap-8 border-b border-border bg-gray-50/50">
                                <div className="space-y-4">
                                  <div className="flex items-center gap-2 mb-2">
                                    <div className="w-1.5 h-4 bg-primary rounded-full" />
                                    <h5 className="text-xs font-bold uppercase tracking-wider text-text-muted">Job Description</h5>
                                  </div>
                                  <div className="p-6 bg-white border border-border rounded-xl text-sm text-text-secondary whitespace-pre-line max-h-[400px] overflow-y-auto leading-relaxed shadow-inner">
                                    {email.jobPost}
                                  </div>
                                </div>
                                <div className="space-y-4">
                                  <div className="flex items-center gap-2 mb-2">
                                    <div className="w-1.5 h-4 bg-success rounded-full" />
                                    <h5 className="text-xs font-bold uppercase tracking-wider text-text-muted">Generated Application</h5>
                                  </div>
                                  <div className="p-6 bg-white border border-border rounded-xl shadow-sm">
                                    <div className="mb-4">
                                      <span className="text-xs font-bold text-text-muted uppercase">Subject:</span>
                                      <h6 className="font-bold text-text-primary">{email.subject}</h6>
                                    </div>
                                    <div className="h-px bg-border mb-4" />
                                    <p className="text-sm text-text-secondary leading-relaxed whitespace-pre-line break-words">
                                      {email.body}
                                    </p>
                                    {email.attachmentPath && (
                                      <div className="mt-4 pt-4 border-t border-border flex items-center gap-2">
                                        <Paperclip className="w-4 h-4 text-text-muted shrink-0" />
                                        <a 
                                          href={email.attachmentPath} 
                                          target="_blank" 
                                          rel="noopener noreferrer" 
                                          className="text-sm font-semibold text-primary hover:text-primary/80 hover:underline truncate"
                                          title={email.attachmentPath.split('/').pop()}
                                        >
                                          {email.attachmentPath.split('/').pop()}
                                        </a>
                                      </div>
                                    )}
                                  </div>
                                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                                    <button
                                      onClick={() => handleRegenerate(email.id)}
                                      disabled={regeneratingIds.has(email.id)}
                                      className="flex-1 btn-secondary py-2.5 text-sm flex items-center justify-center gap-2 disabled:opacity-60"
                                    >
                                      <RefreshCw className={cn("w-4 h-4", regeneratingIds.has(email.id) && "animate-spin")} />
                                      {regeneratingIds.has(email.id) ? 'Regenerating...' : 'Regenerate'}
                                    </button>
                                     {email.status !== 'SENT' && (
                                       sentConfirmIds.has(email.id) ? (
                                         <div className="flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-success bg-success/10 border border-success/20 rounded-xl">
                                           <CheckCircle2 className="w-4 h-4" /> Sent!
                                         </div>
                                       ) : !user?.isGoogleConnected ? (
                                         <>
                                           <button
                                             onClick={() => handleMarkAsComplete(email.id)}
                                             className="flex-1 btn-primary py-2.5 text-sm flex items-center justify-center gap-2"
                                           >
                                             <CheckCircle2 className="w-4 h-4" /> Mark as Sent
                                           </button>
                                           <button
                                             onClick={() => navigate('/settings#google')}
                                             className="flex-1 bg-white hover:bg-gray-50 text-text-secondary border border-border py-2.5 text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors shadow-sm"
                                           >
                                             🔒 Connect Gmail
                                           </button>
                                         </>
                                       ) : (!autoSend || regeneratedIds.has(email.id)) ? (
                                         <button
                                           onClick={() => handleSend(email.id)}
                                           disabled={sendingIds.has(email.id)}
                                           className="flex-1 btn-primary py-2.5 text-sm flex items-center justify-center gap-2 disabled:opacity-60"
                                         >
                                           {sendingIds.has(email.id) ? (
                                             <><RefreshCw className="w-4 h-4 animate-spin" /> Sending...</>
                                           ) : (
                                             <><SendIcon className="w-4 h-4" /> Send Application</>
                                           )}
                                         </button>
                                       ) : (
                                         <div className="flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-primary/70 bg-primary/5 border border-primary/15 rounded-xl">
                                           <Zap className="w-4 h-4 fill-primary/30 text-primary" /> Auto-Send Active
                                         </div>
                                       )
                                     )}
                                     {email.status === 'SENT' && (
                                       <div className="flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-success bg-success/10 border border-success/20 rounded-xl">
                                         <CheckCircle2 className="w-4 h-4" /> Application Sent
                                       </div>
                                     )}
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))
                )}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile View */}
      {isMobileApp() ? (
        <MobilePullToRefresh onRefresh={refreshData} isRefreshing={loading}>
          <MobileEmails 
            emails={filteredEmails}
            user={user}
            loading={loading}
            expandedId={expandedId}
            setExpandedId={setExpandedId}
            selectedIds={selectedIds}
            toggleSelect={toggleSelect}
            isSelectionMode={isSelectionMode}
            setIsSelectionMode={setIsSelectionMode}
            handleRegenerate={handleRegenerate}
            regeneratingIds={regeneratingIds}
            sentConfirmIds={sentConfirmIds}
            handleMarkAsComplete={handleMarkAsComplete}
            autoSend={autoSend}
            regeneratedIds={regeneratedIds}
            handleSend={handleSend}
            sendingIds={sendingIds}
            navigate={navigate}
            currentPage={currentPage}
            totalPages={totalPages}
            setCurrentPage={setCurrentPage}
          />
        </MobilePullToRefresh>
      ) : (
        <div className="md:hidden space-y-4">
          <AnimatePresence initial={false}>
            {filteredEmails.length === 0 ? (
              <div className="card bg-white p-8 text-center border-border shadow-sm flex flex-col items-center">
                <div className="w-16 h-16 rounded-2xl bg-gray-50 flex items-center justify-center mb-4">
                  <Mail className="w-8 h-8 text-text-placeholder" />
                </div>
                <h4 className="font-bold text-text-primary mb-1">No applications found</h4>
                <p className="text-sm text-text-muted">Start connecting channels to generate applications.</p>
              </div>
            ) : (
              filteredEmails.map((email) => (
                <div key={email.id} className={cn("card border shadow-sm overflow-hidden transition-all", selectedIds.has(email.id) ? "border-primary bg-primary/5" : "bg-white border-border")}>
                  <div 
                    className={cn("p-4 flex flex-col gap-3 cursor-pointer select-none", expandedId === email.id ? "bg-bg-secondary" : "hover:bg-gray-50")}
                    onClick={() => setExpandedId(expandedId === email.id ? null : email.id)}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        {isSelectionMode && (
                          <div onClick={(e) => e.stopPropagation()}>
                            <input 
                              type="checkbox" 
                              className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer mt-0.5"
                              checked={selectedIds.has(email.id)}
                              onChange={(e) => toggleSelect(email.id, e as any)}
                            />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-text-primary text-sm mb-0.5 truncate max-w-full">{email.receiver}</div>
                          <div className="text-[10px] text-text-muted truncate max-w-full">{email.receiver.split('@')[0]}</div>
                        </div>
                      </div>
                      <div className="shrink-0 mt-0.5">
                        {email.status === 'SENT' ? (
                          <span className="badge badge-green px-2 py-0.5 text-[10px]">Sent</span>
                        ) : email.status === 'PENDING' ? (
                          <span className="badge badge-amber px-2 py-0.5 text-[10px]">Pending</span>
                        ) : (
                          <span className="badge badge-red px-2 py-0.5 text-[10px]">Failed</span>
                        )}
                      </div>
                    </div>
                    
                    <div>
                      <div className="font-semibold text-text-secondary text-sm line-clamp-2 mb-0.5 break-words">{email.subject}</div>
                      <div className="text-[10px] text-text-muted line-clamp-2 italic break-words">{email.preview}...</div>
                    </div>
  
                    <div className="flex items-center justify-between mt-1">
                      <div className="font-semibold text-xs text-text-muted flex items-center gap-2">
                        <span>{new Date(email.createdAt.endsWith('Z') ? email.createdAt : email.createdAt + 'Z').toLocaleDateString('en-IN', { month: 'short', day: '2-digit', timeZone: 'Asia/Kolkata' })}</span>
                        <span className="opacity-60">{new Date(email.createdAt.endsWith('Z') ? email.createdAt : email.createdAt + 'Z').toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })}</span>
                        {email.hasAttachment && <Paperclip className="w-3.5 h-3.5 text-text-placeholder ml-1" />}
                      </div>
                      {expandedId === email.id ? <ChevronDown className="w-4 h-4 text-primary shrink-0" /> : <ChevronRight className="w-4 h-4 text-text-placeholder shrink-0" />}
                    </div>
                  </div>
                  
                  {expandedId === email.id && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden border-t border-border bg-gray-50/50"
                    >
                      <div className="p-4 space-y-6">
                        <div className="space-y-3">
                          <div className="flex items-center gap-2">
                            <div className="w-1.5 h-3.5 bg-primary rounded-full" />
                            <h5 className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Job Description</h5>
                          </div>
                          <div className="p-4 bg-white border border-border rounded-xl text-xs text-text-secondary whitespace-pre-line max-h-[300px] overflow-y-auto leading-relaxed shadow-inner break-words">
                            {email.jobPost}
                          </div>
                        </div>
  
                        <div className="space-y-3">
                          <div className="flex items-center gap-2">
                            <div className="w-1.5 h-3.5 bg-success rounded-full" />
                            <h5 className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Generated Application</h5>
                          </div>
                          <div className="p-4 bg-white border border-border rounded-xl shadow-sm">
                            <div className="mb-3">
                              <span className="text-[10px] font-bold text-text-muted uppercase">Subject:</span>
                              <h6 className="font-bold text-text-primary text-xs break-words">{email.subject}</h6>
                            </div>
                            <div className="h-px bg-border mb-3" />
                            <p className="text-xs text-text-secondary leading-relaxed whitespace-pre-line break-words">
                              {email.body}
                            </p>
                            {email.attachmentPath && (
                              <div className="mt-3 pt-3 border-t border-border flex items-center gap-2">
                                <Paperclip className="w-3.5 h-3.5 text-text-muted shrink-0" />
                                <a 
                                  href={email.attachmentPath} 
                                  target="_blank" 
                                  rel="noopener noreferrer" 
                                  className="text-xs font-semibold text-primary hover:text-primary/80 hover:underline truncate"
                                  title={email.attachmentPath.split('/').pop()}
                                >
                                  {email.attachmentPath.split('/').pop()}
                                </a>
                              </div>
                            )}
                          </div>
                          
                          <div className="flex flex-col gap-3 pt-2">
                            <button
                              onClick={() => handleRegenerate(email.id)}
                              disabled={regeneratingIds.has(email.id)}
                              className="w-full btn-secondary py-2.5 text-xs flex items-center justify-center gap-2 disabled:opacity-60"
                            >
                              <RefreshCw className={cn("w-3.5 h-3.5", regeneratingIds.has(email.id) && "animate-spin")} />
                              {regeneratingIds.has(email.id) ? 'Regenerating...' : 'Regenerate'}
                            </button>
                             {email.status !== 'SENT' && (
                               sentConfirmIds.has(email.id) ? (
                                 <div className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-semibold text-success bg-success/10 border border-success/20 rounded-xl">
                                   <CheckCircle2 className="w-3.5 h-3.5" /> Sent!
                                 </div>
                               ) : !user?.isGoogleConnected ? (
                                 <>
                                   <button
                                     onClick={() => handleMarkAsComplete(email.id)}
                                     className="w-full btn-primary py-2.5 text-xs flex items-center justify-center gap-2"
                                   >
                                     <CheckCircle2 className="w-3.5 h-3.5" /> Mark as Sent
                                   </button>
                                   <button
                                     onClick={() => navigate('/settings#google')}
                                     className="w-full bg-white hover:bg-gray-50 text-text-secondary border border-border py-2.5 text-xs font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors shadow-sm"
                                   >
                                     🔒 Connect Gmail
                                   </button>
                                 </>
                               ) : (!autoSend || regeneratedIds.has(email.id)) ? (
                                 <button
                                   onClick={() => handleSend(email.id)}
                                   disabled={sendingIds.has(email.id)}
                                   className="w-full btn-primary py-2.5 text-xs flex items-center justify-center gap-2 disabled:opacity-60"
                                 >
                                   {sendingIds.has(email.id) ? (
                                     <><RefreshCw className="w-3.5 h-3.5 animate-spin" /> Sending...</>
                                   ) : (
                                     <><SendIcon className="w-3.5 h-3.5" /> Send Application</>
                                   )}
                                 </button>
                               ) : (
                                 <div className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-semibold text-primary/70 bg-primary/5 border border-primary/15 rounded-xl">
                                   <Zap className="w-3.5 h-3.5 fill-primary/30 text-primary" /> Auto-Send Active
                                 </div>
                               )
                             )}
                             {email.status === 'SENT' && (
                               <div className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-semibold text-success bg-success/10 border border-success/20 rounded-xl">
                                 <CheckCircle2 className="w-3.5 h-3.5" /> Application Sent
                               </div>
                             )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </div>
              ))
            )}
          </AnimatePresence>
        </div>
      )}
      
      {!isMobileApp() && (
        <Pagination 
          currentPage={currentPage}
          totalPages={Math.ceil(totalItems / limit)}
          onPageChange={setCurrentPage}
        />
      )}
      <BulkActionBar 
        selectedIds={selectedIds} 
        isSelectionMode={isSelectionMode}
        onClearSelection={() => {
          setSelectedIds(new Set());
          setIsSelectionMode(false);
        }} 
        onOptimisticUpdate={handleBulkOptimisticUpdate}
      />
    </div>
  );
}

