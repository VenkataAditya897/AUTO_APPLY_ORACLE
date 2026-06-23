import { useState, useEffect, Fragment } from 'react';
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
import API from '@/services/api';
import { useTimeline } from '@/context/TimelineContext';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import TimelineFilter from '@/components/TimelineFilter';
import Pagination from '@/components/Pagination';
import { useWebSocket } from '@/context/WebSocketContext';
import { useSelection } from '@/lib/useSelection';

interface OtherAction {
  id: string;
  type: 'PHONE' | 'LINK' | 'FORM' | 'LINKEDIN' | 'UNKNOWN';
  source: string;
  content: string;
  status: 'PENDING' | 'COMPLETED';
  message: string;
  createdAt: string;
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
  } = useSelection(actions, a => a.id);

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
      refreshData();
    } catch (error) {
      console.error('Failed to complete action', error);
    }
  };

  // Filtering is now handled on the backend
  const filteredActions = actions;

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
            <CheckCircle className="w-5 h-5 text-primary" />
            Tip: Long press a job to select multiple.
            <button onClick={() => { setShowSelectionHint(false); localStorage.setItem('seenSelectionHint', 'true'); }} className="ml-2 p-1 hover:bg-white/20 rounded-lg"><X className="w-4 h-4" /></button>
          </motion.div>
        )}
      </AnimatePresence>

      <header>
        <h1 className="text-2xl font-extrabold text-text-primary tracking-tight">Other Opportunities</h1>
        <p className="text-xs text-text-muted mt-1 font-medium">Alternative job application links and contact methods.</p>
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
        <div className="flex items-center gap-3 relative">
          <div className="flex items-center gap-2 text-[9px] font-bold text-text-muted uppercase tracking-widest bg-white/50 px-3 py-1.5 rounded-lg border border-border shadow-sm">
            <Info className="w-3 h-3" />
            Data Source: Active
          </div>

          {/* Overflow Menu */}
          <div className="relative">
            <button 
              onClick={() => setShowMenu(!showMenu)}
              className="p-1.5 hover:bg-bg-secondary rounded-lg transition-colors border border-transparent hover:border-border"
            >
              <MoreHorizontal className="w-5 h-5 text-text-muted" />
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
                    <CheckCircle className="w-4 h-4" /> Select Jobs
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row items-start sm:items-center justify-between gap-4 bg-white p-3 rounded-xl border border-border shadow-sm">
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

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto mt-2 md:mt-0">
          <select 
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="input h-9 py-0 px-2 text-xs font-semibold w-full sm:w-auto sm:max-w-[130px]"
          >
            <option value="ALL">All Types</option>
            <option value="PHONE">Phone</option>
            <option value="LINK">Link</option>
            <option value="FORM">Form</option>
            <option value="LINKEDIN">LinkedIn</option>
            <option value="UNKNOWN">Unknown</option>
          </select>
          <div className="relative flex-1 md:w-56">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-placeholder" />
            <input 
              className="input pl-9 h-9 text-xs" 
              placeholder="Filter signals..." 
            />
          </div>
        </div>
      </div>

      <div className="card bg-white border-border overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-bg-secondary border-b border-border">
                <th className="px-3 sm:px-6 py-3 sm:py-4 w-8 sm:w-10"></th>
                <th className="px-3 sm:px-6 py-3 sm:py-4 text-[10px] sm:text-xs font-bold text-text-muted uppercase tracking-wider">Type</th>
                <th className="px-3 sm:px-6 py-3 sm:py-4 text-[10px] sm:text-xs font-bold text-text-muted uppercase tracking-wider">Source</th>
                <th className="px-3 sm:px-6 py-3 sm:py-4 text-[10px] sm:text-xs font-bold text-text-muted uppercase tracking-wider">Content</th>
                <th className="px-3 sm:px-6 py-3 sm:py-4 text-[10px] sm:text-xs font-bold text-text-muted uppercase tracking-wider text-center">Status</th>
                <th className="px-3 sm:px-6 py-3 sm:py-4 text-[10px] sm:text-xs font-bold text-text-muted uppercase tracking-wider">Created</th>
              </tr>
            </thead>
            <tbody>
              {filteredActions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center">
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
                      onMouseDown={() => handlePressStart(action.id)}
                      onMouseUp={handlePressEnd}
                      onMouseLeave={handlePressEnd}
                      onTouchStart={() => handlePressStart(action.id)}
                      onTouchEnd={handlePressEnd}
                      onTouchMove={handlePressEnd}
                      onClick={() => {
                        if (selectionMode) {
                          toggleSelection(action.id);
                        } else {
                          setExpandedId(expandedId === action.id ? null : action.id);
                        }
                      }}
                      className={cn(
                        "cursor-pointer border-b last:border-0 transition-all group relative select-none",
                        expandedId === action.id ? "bg-bg-secondary border-border" : "border-border hover:bg-bg-secondary",
                        selectionMode && selectedIds.has(action.id) ? "bg-primary/5 border-primary/30 shadow-[inset_4px_0_0_0_rgba(0,102,255,1)]" : ""
                      )}
                    >
                      <td className="px-3 sm:px-6 py-3 sm:py-4 relative">
                        {selectionMode && selectedIds.has(action.id) && (
                          <div className="absolute left-1 top-1/2 -translate-y-1/2 w-4 h-4 bg-primary rounded-full flex items-center justify-center shadow-sm">
                            <Check className="w-2.5 h-2.5 text-white" />
                          </div>
                        )}
                        {expandedId === action.id && !selectionMode ? 
                          <ChevronDown className="w-3.5 h-3.5 text-primary" /> : 
                          !selectionMode && <ChevronRight className="w-3.5 h-3.5 text-text-placeholder group-hover:text-text-secondary" />
                        }
                      </td>
                      <td className="px-3 sm:px-6 py-3 sm:py-4">
                        <div className={cn("badge h-6 gap-1 px-2 sm:px-2.5", getBadgeType(action.type))}>
                          {getTypeIcon(action.type)}
                          <span className="text-[9px] uppercase tracking-wider font-bold hidden sm:inline">{action.type}</span>
                        </div>
                      </td>
                      <td className="px-3 sm:px-6 py-3 sm:py-4">
                        <div className="text-xs sm:text-sm font-bold text-text-primary mb-0.5 max-w-[80px] sm:max-w-none truncate">{action.source}</div>
                        <div className="text-[9px] sm:text-[10px] text-text-muted italic">Source</div>
                      </td>
                      <td className="px-3 sm:px-6 py-3 sm:py-4">
                        <div className="text-xs sm:text-sm font-medium text-text-secondary truncate max-w-[120px] sm:max-w-[200px]">{action.content}</div>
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
                            <div>{new Date(action.createdAt).toLocaleDateString([], { month: 'short', day: '2-digit' })}</div>
                            <div className="text-[9px] sm:text-[10px] opacity-60">{new Date(action.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                          </>
                        ) : (
                          <div>-</div>
                        )}
                      </td>
                    </tr>
                    {expandedId === action.id && (
                      <tr>
                        <td colSpan={6} className="p-0 bg-white">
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
                                <div className="p-6 bg-white border border-border rounded-xl text-sm text-text-secondary whitespace-pre-line leading-relaxed shadow-inner italic">
                                  {action.message}
                                </div>
                              </div>
                              <div className="space-y-6">
                                <h5 className="text-xs font-bold uppercase tracking-wider text-text-primary">Actions</h5>
                                <div className="card p-6 bg-white shadow-sm space-y-6">
                                  <div>
                                    <label className="block text-xs font-bold text-text-muted uppercase mb-3">Contact / Link</label>
                                    <div className="flex items-center justify-between p-4 bg-bg-secondary rounded-xl border border-border group">
                                      <span className="text-sm font-bold text-text-primary truncate">{action.content}</span>
                                      <button 
                                        onClick={() => {
                                          navigator.clipboard.writeText(action.content);
                                          setCopiedId(action.id);
                                          setTimeout(() => setCopiedId(null), 2000);
                                        }}
                                        className="text-text-placeholder hover:text-text-primary transition-all active:scale-95"
                                        title={copiedId === action.id ? "Copied!" : "Copy to clipboard"}
                                      >
                                        {copiedId === action.id ? <CheckCircle className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                                      </button>
                                    </div>
                                  </div>
                                  <div className="flex flex-col gap-3">
                                    {(action.type === 'LINK' || action.type === 'FORM') && (
                                      <a href={action.content} target="_blank" rel="noreferrer" className="btn-primary w-full py-3 flex items-center justify-center gap-3 text-sm">
                                        Open {action.type === 'FORM' ? 'Form' : 'Link'} <ExternalLink className="w-4 h-4" />
                                      </a>
                                    )}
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
      
      <Pagination 
        currentPage={currentPage}
        totalPages={Math.ceil(totalItems / limit)}
        onPageChange={setCurrentPage}
      />
    </div>
  );
}

