import { useState, useEffect, Fragment } from 'react';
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
import { motion, AnimatePresence } from 'motion/react';
import TimelineFilter from '@/components/TimelineFilter';
import Pagination from '@/components/Pagination';
import { useWebSocket } from '@/context/WebSocketContext';
import { useNavigate } from 'react-router-dom';
import { useSelection } from '@/lib/useSelection';

interface Email {
  id: string;
  receiver: string;
  subject: string;
  preview: string;
  body: string;
  status: 'PENDING' | 'SENT' | 'FAILED';
  hasAttachment: boolean;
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

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [counts, setCounts] = useState({ all: 0, pending: 0, completed: 0 });
  const limit = 10;

  // Selection Mode State
  const {
    selectionMode,
    setSelectionMode,
    selectedIds,
    toggleSelection,
    selectAll,
    clearSelection,
    handlePressStart,
    handlePressEnd
  } = useSelection(emails, e => e.id);

  const [showMenu, setShowMenu] = useState(false);
  const [showSelectionHint, setShowSelectionHint] = useState(() => {
    return !localStorage.getItem('seenSelectionHint');
  });
  const [bulkActionLoading, setBulkActionLoading] = useState(false);

  useEffect(() => {
    if (selectionMode && showSelectionHint) {
      setShowSelectionHint(false);
    }
  }, [selectionMode, showSelectionHint]);

  const handleBulkComplete = async () => {
    if (selectedIds.size === 0) return;
    setBulkActionLoading(true);
    try {
      await API.post('/analytics/bulk-complete', { job_ids: Array.from(selectedIds).map(Number) });
      clearSelection();
      refreshData();
    } catch (error) {
      console.error('Failed to bulk complete', error);
    } finally {
      setBulkActionLoading(false);
    }
  };

  const handleBulkPending = async () => {
    if (selectedIds.size === 0) return;
    setBulkActionLoading(true);
    try {
      await API.post('/analytics/bulk-pending', { job_ids: Array.from(selectedIds).map(Number) });
      clearSelection();
      refreshData();
    } catch (error) {
      console.error('Failed to bulk pending', error);
    } finally {
      setBulkActionLoading(false);
    }
  };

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
    if (!user?.isGoogleConnected) {
      setShowAuthWarning(true);
      setTimeout(() => navigate('/settings#google'), 2500);
      return;
    }
    setRegeneratingIds(prev => new Set(prev).add(id));
    try {
      // Only regenerate — never auto-send on regenerate
      await API.post(`/analytics/emails/regenerate/${id}`);
      // Mark as regenerated so the UI always shows a manual Send button
      setRegeneratedIds(prev => new Set(prev).add(id));
      refreshData();
    } catch (error) {
      console.error('Failed to regenerate email', error);
    } finally {
      setRegeneratingIds(prev => { const s = new Set(prev); s.delete(id); return s; });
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
      setTimeout(() => {
        setSentConfirmIds(prev => { const s = new Set(prev); s.delete(id); return s; });
        refreshData();
      }, 2500);
    } catch (error) {
      console.error('Failed to send email', error);
    } finally {
      setSendingIds(prev => { const s = new Set(prev); s.delete(id); return s; });
    }
  };

  // API already filters by status, so we don't need local filtering
  const filteredEmails = emails;

  const totalPages = Math.ceil(totalItems / limit);

  return (
    <div className="space-y-6 animate-fade-in pb-8 relative">
      <AnimatePresence>
        {selectionMode && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-white shadow-xl shadow-black/10 border border-primary/20 rounded-2xl p-2 flex flex-col md:flex-row items-center gap-3 px-4 w-[90%] md:w-auto min-w-[300px]"
          >
            <div className="flex items-center gap-2 w-full md:w-auto md:flex-1 justify-between md:justify-start border-b md:border-b-0 border-border pb-2 md:pb-0">
              <div className="flex items-center gap-2">
                <button onClick={clearSelection} className="p-1.5 hover:bg-bg-secondary rounded-full transition-colors"><X className="w-4 h-4 text-text-muted" /></button>
                <span className="text-sm font-extrabold text-primary">{selectedIds.size} Selected</span>
              </div>
              <button onClick={selectAll} className="text-[10px] uppercase tracking-wider font-bold px-3 py-1.5 hover:bg-bg-secondary rounded-lg text-text-primary md:hidden">Select All</button>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 w-full md:w-auto">
              <button onClick={selectAll} className="hidden md:block text-[10px] uppercase tracking-wider font-bold px-3 py-1.5 hover:bg-bg-secondary rounded-lg text-text-primary">Select All</button>
              <button onClick={handleBulkPending} disabled={bulkActionLoading} className="flex-1 md:flex-none text-xs font-bold px-3 py-2 hover:bg-amber-50 text-amber-600 rounded-lg transition-colors border border-transparent hover:border-amber-200">Mark Pending</button>
              <button onClick={handleBulkComplete} disabled={bulkActionLoading} className="flex-1 md:flex-none text-xs font-bold px-3 py-2 bg-primary text-white hover:bg-primary/90 rounded-lg shadow-sm transition-all active:scale-95">Mark Completed</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSelectionHint && !selectionMode && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-gray-900 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 text-sm font-medium whitespace-nowrap"
          >
            <CheckCircle2 className="w-5 h-5 text-primary" />
            Tip: Long press a job to select multiple.
            <button onClick={() => { setShowSelectionHint(false); localStorage.setItem('seenSelectionHint', 'true'); }} className="ml-2 p-1 hover:bg-white/20 rounded-lg"><X className="w-4 h-4" /></button>
          </motion.div>
        )}
      </AnimatePresence>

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

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <TimelineFilter />
          <button 
            onClick={refreshData}
            className="p-2 bg-white text-text-muted hover:text-primary hover:bg-primary/10 border border-border shadow-sm rounded-lg transition-colors cursor-pointer"
            title="Refresh Data"
          >
            <RefreshCw className={cn("w-4 h-4", loading && "animate-spin text-primary")} />
          </button>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-[9px] font-bold text-text-muted uppercase tracking-widest bg-white/50 px-3 py-1.5 rounded-lg border border-border shadow-sm">
            <Clock className="w-3 h-3" />
            Sync: Active
          </div>
          {/* Auto-Send Toggle */}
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

          {/* Overflow Menu */}
          <div className="relative">
            <button 
              onClick={() => setShowMenu(!showMenu)}
              className="p-1.5 hover:bg-bg-secondary rounded-lg transition-colors border border-transparent hover:border-border"
            >
              <MoreVertical className="w-5 h-5 text-text-muted" />
            </button>
            <AnimatePresence>
              {showMenu && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="absolute right-0 top-full mt-1 w-40 bg-white border border-border shadow-lg rounded-xl overflow-hidden z-20"
                >
                  <button 
                    onClick={() => { setSelectionMode(true); setShowMenu(false); }}
                    className="w-full text-left px-4 py-3 text-xs font-bold text-text-primary hover:bg-bg-secondary flex items-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Select Jobs
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex flex-wrap bg-white p-1 rounded-xl border border-border shadow-sm w-full sm:w-auto">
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
                  "px-4 py-1.5 text-xs font-bold rounded-lg transition-all",
                  filter === f ? "bg-primary text-white shadow-md shadow-primary/20" : "text-text-muted hover:text-text-primary"
                )}
              >
                {f.charAt(0) + f.slice(1).toLowerCase()} ({countMap[f]})
              </button>
            );
          })}
        </div>
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-placeholder" />
          <input 
            className="input pl-9 h-9 w-full text-xs" 
            placeholder="Search applications..." 
          />
        </div>
      </div>

      <div className="card overflow-hidden bg-white shadow-sm border-border">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-bg-secondary border-b border-border">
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
                    <td colSpan={6} className="px-6 py-20 text-center">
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
                          onMouseDown={() => handlePressStart(email.id)}
                          onMouseUp={handlePressEnd}
                          onMouseLeave={handlePressEnd}
                          onTouchStart={() => handlePressStart(email.id)}
                          onTouchEnd={handlePressEnd}
                          onTouchMove={handlePressEnd}
                          onClick={() => {
                            if (selectionMode) {
                              toggleSelection(email.id);
                            } else {
                              setExpandedId(expandedId === email.id ? null : email.id);
                            }
                          }}
                          className={cn(
                            "cursor-pointer border-b last:border-0 transition-all group relative select-none",
                            expandedId === email.id ? "bg-bg-secondary border-border" : "border-border hover:bg-bg-secondary",
                            selectionMode && selectedIds.has(email.id) ? "bg-primary/5 border-primary/30 shadow-[inset_4px_0_0_0_rgba(0,102,255,1)]" : ""
                          )}
                        >
                          <td className="px-3 sm:px-6 py-3 sm:py-4 relative">
                            {selectionMode && selectedIds.has(email.id) && (
                              <div className="absolute left-1 top-1/2 -translate-y-1/2 w-4 h-4 bg-primary rounded-full flex items-center justify-center shadow-sm">
                                <Check className="w-2.5 h-2.5 text-white" />
                              </div>
                            )}
                            {expandedId === email.id && !selectionMode ? 
                              <ChevronDown className="w-3.5 h-3.5 text-primary" /> : 
                              !selectionMode && <ChevronRight className="w-3.5 h-3.5 text-text-placeholder group-hover:text-text-secondary" />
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
                             <div className="text-[10px] sm:text-xs font-semibold text-text-primary">{new Date(email.createdAt).toLocaleDateString([], { month: 'short', day: '2-digit' })}</div>
                             <div className="text-[9px] sm:text-[10px] text-text-muted">{new Date(email.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                          </td>
                          <td className="px-3 sm:px-6 py-3 sm:py-4 text-right">
                            {email.hasAttachment && <Paperclip className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-text-placeholder" />}
                          </td>
                        </tr>
                      {expandedId === email.id && (
                        <tr>
                          <td colSpan={6} className="p-0 bg-white">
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
                                    <p className="text-sm text-text-secondary leading-relaxed whitespace-pre-line">
                                      {email.body}
                                    </p>
                                  </div>
                                  <div className="flex gap-3 pt-2">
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
      
      <Pagination 
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />
    </div>
  );
}

