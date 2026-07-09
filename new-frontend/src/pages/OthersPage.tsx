import { useState, useEffect, Fragment, useMemo, useRef } from 'react';
import { 
  MoreHorizontal, 
  ChevronDown, 
  ChevronRight, 
  Phone, 
  ExternalLink, 
  FileText, 
  Linkedin, 
  Info,
  Search,
  CheckCircle,
  Copy,
  LayoutGrid,
  RefreshCw,
  X,
  Check
} from 'lucide-react';
import { PushNotifications } from '@capacitor/push-notifications';
import { isMobileApp } from '@/mobile/utils/platform';
import API from '@/services/api';
import { useTimeline } from '@/context/TimelineContext';
import { cn } from '@/lib/utils';
import MobilePullToRefresh from '@/mobile/components/MobilePullToRefresh';
import { motion, AnimatePresence } from 'motion/react';
import TimelineFilter from '@/components/TimelineFilter';
import Pagination from '@/components/Pagination';
import BulkActionBar from '@/components/BulkActionBar';
import { useWebSocket } from '@/context/WebSocketContext';
import MobileOthers from '@/mobile/pages/MobileOthers';

interface OtherAction {
  id: string;
  type: 'PHONE' | 'LINK' | 'FORM' | 'LINKEDIN' | 'UNKNOWN';
  source: string;
  content: string;
  status: 'PENDING' | 'COMPLETED';
  message: string;
  createdAt: string;
}

const extractUrl = (text: string) => {
  if (!text) return null;
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const matches = text.match(urlRegex);
  return matches ? matches[0] : null;
};

function TypeFilterDropdown({ value, onChange }: { value: string, onChange: (v: string) => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    const content = () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const options = [
    { value: 'ALL', label: 'All Types' },
    { value: 'PHONE', label: 'Phone' },
    { value: 'LINK', label: 'Link' },
    { value: 'FORM', label: 'Form' },
    { value: 'LINKEDIN', label: 'LinkedIn' },
    { value: 'UNKNOWN', label: 'Unknown' },
  ];

  const selectedLabel = options.find(o => o.value === value)?.label || 'All Types';

  return (
    <div className="relative inline-block text-left w-full sm:w-auto z-50" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "flex items-center justify-between gap-2 w-full sm:w-[140px] px-3 py-1.5 h-9 bg-white border shadow-sm rounded-lg text-xs font-semibold transition-all duration-200",
          isOpen ? "border-primary/50 ring-2 ring-primary/20 text-text-primary" : "border-border text-text-secondary hover:border-border-hover hover:text-text-primary"
        )}
      >
        <span className="truncate">{selectedLabel}</span>
        <ChevronDown className={cn("w-3.5 h-3.5 text-text-placeholder transition-transform duration-200", isOpen && "rotate-180")} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 sm:left-auto sm:right-0 top-full mt-1.5 w-full sm:w-40 bg-white rounded-xl shadow-lg border border-border py-1.5 z-[100]"
          >
            {options.map((option) => (
              <button
                key={option.value}
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-gray-50 transition-colors group"
              >
                <span className={cn(
                  "font-medium",
                  value === option.value ? "text-primary font-bold" : "text-text-secondary group-hover:text-text-primary"
                )}>
                  {option.label}
                </span>
                {value === option.value && <Check className="w-3.5 h-3.5 text-primary" />}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function OthersPage() {
  const { selectedTimeline } = useTimeline();
  const { lastUpdate } = useWebSocket();
  const [actions, setActions] = useState<OtherAction[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'COMPLETED'>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isSelectionMode, setIsSelectionMode] = useState(false);

  // Clear mobile app badge count when viewing this page
  useEffect(() => {
    if (isMobileApp()) {
      try {
        PushNotifications.removeAllDeliveredNotifications();
      } catch (e) {
        console.warn('Failed to clear notifications badge', e);
      }
    }
  }, []);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [counts, setCounts] = useState({ all: 0, pending: 0, completed: 0 });
  const limit = 10;

  useEffect(() => {
    const fetchActions = async () => {
      setLoading(true);
      try {
        const range = selectedTimeline.toLowerCase();
        const skip = (currentPage - 1) * limit;
        let statusStr = statusFilter.toLowerCase();
        if (statusStr === 'completed') statusStr = 'sent';
        const typeStr = typeFilter.toLowerCase();
        const response = await API.get(`/analytics/others?range=${range}&skip=${skip}&limit=${limit}&status=${statusStr}&type=${typeStr}`);
        let data = response.data.items.map((item: any) => {
          let content = '';
          const typeUpper = item.type ? item.type.toUpperCase() : 'UNKNOWN';
          
          if (typeUpper === 'PHONE' && item.phones && item.phones.length > 0) content = item.phones[0];
          else if ((typeUpper === 'LINK' || typeUpper === 'FORM' || typeUpper === 'GOOGLE_FORM') && item.links && item.links.length > 0) content = item.links[0];
          else if (typeUpper === 'LINKEDIN' && item.linkedin_message) content = item.linkedin_message.substring(0, 50) + '...';
          else if (item.emails && item.emails.length > 0) content = item.emails[0];
          
          return {
            id: item.id.toString(),
            type: typeUpper === 'GOOGLE_FORM' ? 'FORM' : typeUpper,
            source: typeUpper === 'GOOGLE_FORM' ? 'Google Form' : (typeUpper.charAt(0) + typeUpper.slice(1).toLowerCase()),
            content: content || 'No specific target',
            status: item.status ? (item.status.toUpperCase() === 'SENT' ? 'COMPLETED' : item.status.toUpperCase()) : 'PENDING',
            message: item.message || '',
            createdAt: item.created_at || item.createdAt || ''
          };
        });

        setActions(data);
        setTotalItems(response.data.total);
        if (response.data.counts) {
          setCounts(response.data.counts);
        }
      } catch (error) {
        console.error('Failed to fetch others actions', error);
      } finally {
        setLoading(false);
      }
    };
    fetchActions();
  }, [selectedTimeline, lastUpdate, currentPage, statusFilter, typeFilter, refreshTrigger]);

  const refreshData = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  const handleComplete = async (id: string) => {
    try {
      await API.post(`/analytics/complete/${id}`);
      
      // Optimistic update
      setActions(prev => {
        if (statusFilter === 'PENDING') {
          return prev.filter(e => e.id !== id);
        }
        return prev.map(e => e.id === id ? { ...e, status: 'COMPLETED' } : e);
      });
      if (statusFilter === 'PENDING') {
        setTotalItems(prev => Math.max(0, prev - 1));
        setCounts(prev => ({ ...prev, pending: Math.max(0, prev.pending - 1), completed: prev.completed + 1 }));
      }
    } catch (error) {
      console.error('Failed to complete action', error);
    }
  };

  const [searchQuery, setSearchQuery] = useState('');

  const filteredActions = useMemo(() => {
    if (!searchQuery.trim()) return actions;
    const q = searchQuery.toLowerCase().trim();
    return actions.filter(action => {
      return (
        (action.content && String(action.content).toLowerCase().includes(q)) ||
        (action.message && String(action.message).toLowerCase().includes(q)) ||
        (action.type && String(action.type).toLowerCase().includes(q)) ||
        (action.status && String(action.status).toLowerCase().includes(q)) ||
        (action.source && String(action.source).toLowerCase().includes(q))
      );
    });
  }, [actions, searchQuery]);

  const handleBulkOptimisticUpdate = (action: 'COMPLETE' | 'PENDING' | 'DELETE', ids: string[]) => {
    if (action === 'DELETE') {
      setActions(prev => prev.filter(e => !ids.includes(e.id)));
      setTotalItems(prev => Math.max(0, prev - ids.length));
    } else {
      const newStatus = action === 'COMPLETE' ? 'COMPLETED' : 'PENDING';
      setActions(prev => {
        if (statusFilter === 'PENDING' && newStatus === 'COMPLETED') {
          return prev.filter(e => !ids.includes(e.id));
        }
        if (statusFilter === 'COMPLETED' && newStatus === 'PENDING') {
          return prev.filter(e => !ids.includes(e.id));
        }
        return prev.map(e => ids.includes(e.id) ? { ...e, status: newStatus } : e);
      });
      
      if (statusFilter === 'PENDING' && newStatus === 'COMPLETED') {
        setTotalItems(prev => Math.max(0, prev - ids.length));
        setCounts(prev => ({ ...prev, pending: Math.max(0, prev.pending - ids.length), completed: prev.completed + ids.length }));
      } else if (statusFilter === 'COMPLETED' && newStatus === 'PENDING') {
        setTotalItems(prev => Math.max(0, prev - ids.length));
        setCounts(prev => ({ ...prev, pending: prev.pending + ids.length, completed: Math.max(0, prev.completed - ids.length) }));
      }
    }
  };

  const allVisibleIds = filteredActions.map(e => e.id);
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

  const getBadgeType = (type: string) => {
    switch (type) {
      case 'PHONE': return 'badge-amber';
      case 'FORM': return 'badge-blue';
      case 'LINK': return 'badge-green';
      case 'LINKEDIN': return 'badge-indigo-soft';
      default: return 'badge-gray';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'PHONE': return <Phone className="w-3.5 h-3.5" />;
      case 'FORM': return <FileText className="w-3.5 h-3.5" />;
      case 'LINK': return <ExternalLink className="w-3.5 h-3.5" />;
      case 'LINKEDIN': return <Linkedin className="w-3.5 h-3.5" />;
      default: return <Info className="w-3.5 h-3.5" />;
    }
  };

  return (
    <div className={cn("space-y-6 animate-fade-in relative transition-all duration-300", isSelectionMode ? "pb-[160px] md:pb-[100px]" : "pb-8")}>
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-text-primary tracking-tight">Job Links</h1>
          <p className="text-xs text-text-muted mt-1 font-medium">Review and manage job links found in your communications.</p>
        </div>
      </header>

      <div className="lg:sticky lg:top-0 z-40 -mx-4 px-4 py-2 md:py-3 md:-mx-6 md:px-6 lg:-mx-8 lg:px-8 lg:backdrop-blur-xl lg:bg-white/80 border-b border-border lg:shadow-sm mb-3 lg:mb-6 flex flex-col gap-2.5 lg:gap-4 bg-transparent lg:bg-white/80">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 lg:gap-3">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="flex-1 min-w-0">
              <TimelineFilter />
            </div>
            <button 
              onClick={refreshData}
              className={cn("p-2 bg-white text-text-muted hover:text-primary hover:bg-primary/10 border border-border shadow-sm rounded-lg transition-colors cursor-pointer shrink-0", isMobileApp() && "hidden")}
              title="Refresh Data"
            >
              <RefreshCw className={cn("w-4 h-4", loading && "animate-spin text-primary")} />
            </button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row items-start sm:items-center justify-between gap-2.5 lg:gap-4">
          <div className="flex flex-wrap bg-bg-secondary p-1 rounded-lg border border-border w-full sm:w-auto">
            {['ALL', 'PENDING', 'COMPLETED'].map((f) => {
              const countMap: Record<string, number> = {
                'ALL': counts.all,
                'PENDING': counts.pending,
                'COMPLETED': counts.completed
              };
              return (
                <button
                  key={f}
                  onClick={() => {
                    setStatusFilter(f as any);
                    setCurrentPage(1);
                  }}
                  className={cn(
                    "px-4 py-1 text-[10px] font-bold rounded-md transition-all uppercase tracking-wider",
                    statusFilter === f ? "bg-white text-text-primary shadow-sm" : "text-text-muted hover:text-text-secondary"
                  )}
                >
                  {f} ({countMap[f]})
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
            <TypeFilterDropdown 
              value={typeFilter}
              onChange={(val) => {
                setTypeFilter(val);
                setCurrentPage(1);
              }}
            />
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
                placeholder="Search actions, contacts, companies..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Desktop View */}
      <div className="hidden md:block card bg-white border-border overflow-hidden shadow-sm">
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
                <th className="px-3 sm:px-6 py-3 sm:py-4 text-[10px] sm:text-xs font-bold text-text-muted uppercase tracking-wider">Type</th>
                <th className="px-3 sm:px-6 py-3 sm:py-4 text-[10px] sm:text-xs font-bold text-text-muted uppercase tracking-wider">Content</th>
                <th className="px-3 sm:px-6 py-3 sm:py-4 text-[10px] sm:text-xs font-bold text-text-muted uppercase tracking-wider text-center">Status</th>
                <th className="px-3 sm:px-6 py-3 sm:py-4 text-[10px] sm:text-xs font-bold text-text-muted uppercase tracking-wider">Created</th>
              </tr>
            </thead>
            <tbody>
              {filteredActions.length === 0 ? (
                <tr>
                  <td colSpan={isSelectionMode ? 6 : 5} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center">
                      <div className="w-16 h-16 rounded-2xl bg-gray-50 flex items-center justify-center mb-4 border border-border">
                        <LayoutGrid className="w-8 h-8 text-text-placeholder" />
                      </div>
                      <h4 className="font-bold text-text-primary mb-1">No opportunities found</h4>
                      <p className="text-sm text-text-muted">New opportunities will appear here when they are found.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredActions.map((action) => (
                  <Fragment key={action.id}>
                    <tr 
                      onClick={() => setExpandedId(expandedId === action.id ? null : action.id)}
                      className={cn(
                        "cursor-pointer border-b last:border-0 transition-all group relative select-none",
                        expandedId === action.id ? "bg-bg-secondary border-border" : "border-border hover:bg-bg-secondary",
                        selectedIds.has(action.id) && "bg-primary/5"
                      )}
                    >
                      {isSelectionMode && (
                        <td className="px-3 sm:px-6 py-3 sm:py-4" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-center">
                            <input 
                              type="checkbox" 
                              className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                              checked={selectedIds.has(action.id)}
                              onChange={(e) => toggleSelect(action.id, e as any)}
                            />
                          </div>
                        </td>
                      )}
                      <td className="px-3 sm:px-6 py-3 sm:py-4 relative">
                        {expandedId === action.id ? 
                          <ChevronDown className="w-3.5 h-3.5 text-primary" /> : 
                          <ChevronRight className="w-3.5 h-3.5 text-text-placeholder group-hover:text-text-secondary" />
                        }
                      </td>
                      <td className="px-3 sm:px-6 py-3 sm:py-4">
                        <div className={cn("badge h-6 gap-1 px-2 sm:px-2.5", getBadgeType(action.type))}>
                          {getTypeIcon(action.type)}
                          <span className="text-[9px] uppercase tracking-wider font-bold hidden sm:inline">{action.type}</span>
                        </div>
                      </td>
                      <td className="px-3 sm:px-6 py-3 sm:py-4 max-w-xs sm:max-w-sm md:max-w-md">
                        <div className="flex items-center gap-3">
                          <div className="text-xs sm:text-sm font-medium text-text-secondary break-words line-clamp-2 whitespace-normal flex-1">{action.content}</div>
                          {extractUrl(action.content) && (
                            <a 
                              href={extractUrl(action.content)!} 
                              target="_blank" 
                              rel="noreferrer" 
                              className="p-1.5 sm:p-2 bg-white hover:bg-bg-secondary border border-border rounded-lg shadow-sm shrink-0 transition-colors" 
                              onClick={(e) => e.stopPropagation()}
                              title="Open Link"
                            >
                              <ExternalLink className="w-3.5 h-3.5 text-primary" />
                            </a>
                          )}
                        </div>
                      </td>
                      <td className="px-3 sm:px-6 py-3 sm:py-4 text-center">
                        {action.status === 'COMPLETED' ? (
                          <span className="badge badge-green gap-1.5 font-bold text-[9px] px-2 py-0.5">
                            <CheckCircle className="w-3 h-3 hidden sm:block" /> COMPLETED
                          </span>
                        ) : (
                          <span className="badge badge-amber gap-1.5 font-bold text-[9px] px-2 py-0.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-warning animate-pulse hidden sm:block" /> PENDING
                          </span>
                        )}
                      </td>
                      <td className="px-3 sm:px-6 py-3 sm:py-4 font-semibold text-[10px] sm:text-xs text-text-muted">
                        {action.createdAt ? (
                          <>
                            <div>{new Date(action.createdAt.endsWith('Z') ? action.createdAt : action.createdAt + 'Z').toLocaleDateString('en-IN', { month: 'short', day: '2-digit', timeZone: 'Asia/Kolkata' })}</div>
                            <div className="text-[9px] sm:text-[10px] opacity-60">{new Date(action.createdAt.endsWith('Z') ? action.createdAt : action.createdAt + 'Z').toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })}</div>
                          </>
                        ) : (
                          <div>-</div>
                        )}
                      </td>
                    </tr>
                    {expandedId === action.id && (
                      <tr>
                        <td colSpan={isSelectionMode ? 6 : 5} className="p-0 bg-white">
                          <motion.div 
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="p-4 sm:p-6 lg:p-8 grid md:grid-cols-2 gap-6 lg:gap-12 bg-gray-50/50 border-b border-border">
                              <div className="space-y-4">
                                <h5 className="text-xs font-bold uppercase tracking-wider text-text-muted flex items-center gap-2">
                                  <Info className="w-4 h-4 text-text-placeholder" /> Details
                                </h5>
                                <div className="p-6 bg-white border border-border rounded-xl text-sm text-text-secondary whitespace-pre-line leading-relaxed shadow-inner italic break-words overflow-x-auto no-scrollbar">
                                  {action.message}
                                </div>
                              </div>
                              <div className="space-y-6">
                                <h5 className="text-xs font-bold uppercase tracking-wider text-text-primary">Actions</h5>
                                <div className="card p-6 bg-white shadow-sm space-y-6">
                                  <div>
                                    <label className="block text-xs font-bold text-text-muted uppercase mb-3">Contact / Link</label>
                                    <div className="flex items-start justify-between gap-3 p-4 bg-bg-secondary rounded-xl border border-border group">
                                      <span className="text-sm font-bold text-text-primary break-all line-clamp-3">{action.content}</span>
                                      <button 
                                        onClick={() => {
                                          navigator.clipboard.writeText(action.content);
                                          setCopiedId(action.id);
                                          setTimeout(() => setCopiedId(null), 2000);
                                        }}
                                        className="text-text-placeholder hover:text-text-primary transition-all active:scale-95 mt-0.5 shrink-0"
                                        title={copiedId === action.id ? "Copied!" : "Copy to clipboard"}
                                      >
                                        {copiedId === action.id ? <CheckCircle className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                                      </button>
                                    </div>
                                  </div>
                                  <div className="flex flex-col gap-3">
                                    {(() => {
                                      const url = extractUrl(action.content) || extractUrl(action.message);
                                      if (url && action.type !== 'PHONE') {
                                        return (
                                          <a href={url} target="_blank" rel="noreferrer" className="btn-primary w-full py-3 flex items-center justify-center gap-3 text-sm">
                                            Open Link <ExternalLink className="w-4 h-4" />
                                          </a>
                                        );
                                      }
                                      return null;
                                    })()}
                                    {action.type === 'PHONE' && (
                                      <a href={`tel:${action.content}`} className="btn-primary w-full py-3 flex items-center justify-center gap-3 text-sm">
                                        Dial Number <Phone className="w-4 h-4" />
                                      </a>
                                    )}
                                    <button 
                                      onClick={() => handleComplete(action.id)}
                                      disabled={action.status === 'COMPLETED'}
                                      className={cn(
                                        "w-full py-3 flex items-center justify-center gap-3 text-sm font-bold rounded-xl transition-all shadow-sm",
                                        action.status === 'COMPLETED' 
                                          ? "bg-bg-secondary text-text-placeholder border border-border cursor-not-allowed"
                                          : "btn-secondary"
                                      )}
                                    >
                                      <CheckCircle className="w-4 h-4" />
                                      {action.status === 'COMPLETED' ? 'Task Completed' : 'Mark as Completed'}
                                    </button>
                                  </div>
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
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile View */}
      {isMobileApp() ? (
        <MobilePullToRefresh onRefresh={refreshData} isRefreshing={loading}>
          <MobileOthers 
            actions={filteredActions}
            expandedId={expandedId}
            setExpandedId={setExpandedId}
            copiedId={copiedId}
            setCopiedId={setCopiedId}
            selectedIds={selectedIds}
            toggleSelect={toggleSelect}
            isSelectionMode={isSelectionMode}
            setIsSelectionMode={setIsSelectionMode}
            handleComplete={handleComplete}
            currentPage={currentPage}
            totalPages={Math.ceil(totalItems / limit)}
            setCurrentPage={setCurrentPage}
          />
        </MobilePullToRefresh>
      ) : (
        <div className="md:hidden space-y-4">
          {filteredActions.length === 0 ? (
            <div className="card bg-white p-8 text-center border-border shadow-sm flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-gray-50 flex items-center justify-center mb-4 border border-border">
                <LayoutGrid className="w-8 h-8 text-text-placeholder" />
              </div>
              <h4 className="font-bold text-text-primary mb-1">No opportunities found</h4>
              <p className="text-sm text-text-muted">New opportunities will appear here when they are found.</p>
            </div>
          ) : (
            filteredActions.map((action) => (
              <div key={action.id} className={cn("card border shadow-sm overflow-hidden transition-all", selectedIds.has(action.id) ? "border-primary bg-primary/5" : "bg-white border-border")}>
                <div 
                  className={cn("p-4 flex flex-col gap-3 cursor-pointer select-none", expandedId === action.id ? "bg-bg-secondary" : "hover:bg-gray-50")}
                  onClick={() => setExpandedId(expandedId === action.id ? null : action.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {isSelectionMode && (
                        <div onClick={(e) => e.stopPropagation()}>
                          <input 
                            type="checkbox" 
                            className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                            checked={selectedIds.has(action.id)}
                            onChange={(e) => toggleSelect(action.id, e as any)}
                          />
                        </div>
                      )}
                      <div className={cn("badge h-6 gap-1 px-2.5", getBadgeType(action.type))}>
                        {getTypeIcon(action.type)}
                        <span className="text-[10px] uppercase tracking-wider font-bold">{action.type}</span>
                      </div>
                    </div>
                    {action.status === 'COMPLETED' ? (
                      <span className="badge badge-green gap-1.5 font-bold text-[9px] px-2 py-0.5">
                        <CheckCircle className="w-3 h-3" /> COMPLETED
                      </span>
                    ) : (
                      <span className="badge badge-amber gap-1.5 font-bold text-[9px] px-2 py-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-warning animate-pulse" /> PENDING
                      </span>
                    )}
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="text-sm font-medium text-text-secondary break-words line-clamp-2 flex-1">{action.content}</div>
                    {extractUrl(action.content) && (
                      <a 
                        href={extractUrl(action.content)!} 
                        target="_blank" 
                        rel="noreferrer" 
                        className="p-1.5 bg-white hover:bg-bg-secondary border border-border rounded-lg shadow-sm shrink-0 transition-colors" 
                        onClick={(e) => e.stopPropagation()}
                        title="Open Link"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-primary" />
                      </a>
                    )}
                  </div>
  
                  <div className="flex items-center justify-between mt-1">
                    <div className="font-semibold text-xs text-text-muted flex items-center gap-2">
                      <span>{action.createdAt ? new Date(action.createdAt.endsWith('Z') ? action.createdAt : action.createdAt + 'Z').toLocaleDateString('en-IN', { month: 'short', day: '2-digit', timeZone: 'Asia/Kolkata' }) : '-'}</span>
                      <span className="opacity-60">{action.createdAt ? new Date(action.createdAt.endsWith('Z') ? action.createdAt : action.createdAt + 'Z').toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : ''}</span>
                    </div>
                    {expandedId === action.id ? <ChevronDown className="w-4 h-4 text-primary" /> : <ChevronRight className="w-4 h-4 text-text-placeholder" />}
                  </div>
                </div>
                
                {expandedId === action.id && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="border-t border-border bg-gray-50/50 p-4 space-y-6">
                      <div className="space-y-3">
                        <h5 className="text-[10px] font-bold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                          <Info className="w-3.5 h-3.5 text-text-placeholder" /> Details
                        </h5>
                        <div className="p-4 bg-white border border-border rounded-xl text-xs text-text-secondary whitespace-pre-line leading-relaxed shadow-inner italic break-words overflow-x-auto no-scrollbar">
                          {action.message}
                        </div>
                      </div>
  
                      <div className="space-y-3">
                        <h5 className="text-[10px] font-bold uppercase tracking-wider text-text-primary">Actions</h5>
                        <div className="card p-4 bg-white shadow-sm space-y-4">
                          <div>
                            <label className="block text-[10px] font-bold text-text-muted uppercase mb-2">Contact / Link</label>
                            <div className="flex items-start justify-between gap-3 p-3 bg-bg-secondary rounded-xl border border-border">
                              <span className="text-xs font-bold text-text-primary break-all line-clamp-3">{action.content}</span>
                              <button 
                                onClick={() => {
                                  navigator.clipboard.writeText(action.content);
                                  setCopiedId(action.id);
                                  setTimeout(() => setCopiedId(null), 2000);
                                }}
                                className="text-text-placeholder hover:text-text-primary transition-all active:scale-95 shrink-0"
                                title={copiedId === action.id ? "Copied!" : "Copy to clipboard"}
                              >
                                {copiedId === action.id ? <CheckCircle className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </div>
                          <div className="flex flex-col gap-3">
                            {(() => {
                              const url = extractUrl(action.content) || extractUrl(action.message);
                              if (url && action.type !== 'PHONE') {
                                return (
                                  <a href={url} target="_blank" rel="noreferrer" className="btn-primary w-full py-2.5 flex items-center justify-center gap-2 text-xs">
                                    Open Link <ExternalLink className="w-3.5 h-3.5" />
                                  </a>
                                );
                              }
                              return null;
                            })()}
                            {action.type === 'PHONE' && (
                              <a href={`tel:${action.content}`} className="btn-primary w-full py-2.5 flex items-center justify-center gap-2 text-xs">
                                Dial Number <Phone className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <button 
                              onClick={() => handleComplete(action.id)}
                              disabled={action.status === 'COMPLETED'}
                              className={cn(
                                "w-full py-2.5 flex items-center justify-center gap-2 text-xs font-bold rounded-xl transition-all shadow-sm",
                                action.status === 'COMPLETED' 
                                  ? "bg-bg-secondary text-text-placeholder border border-border cursor-not-allowed"
                                  : "btn-secondary"
                              )}
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              {action.status === 'COMPLETED' ? 'Task Completed' : 'Mark as Completed'}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>
            ))
          )}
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


