import { useState } from 'react';
import { 
  ChevronDown, ChevronRight, Phone, ExternalLink, 
  FileText, Linkedin, Info, CheckCircle, Copy, LayoutGrid, CheckCircle2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { useLongPress } from '@/mobile/hooks/useLongPress';
import MobilePagination from '@/mobile/components/MobilePagination';

const extractUrl = (text: string) => {
  if (!text) return null;
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const matches = text.match(urlRegex);
  return matches ? matches[0] : null;
};

const extractHostname = (url: string | null) => {
  if (!url) return null;
  try { return new URL(url).hostname.replace(/^www\./, ''); } 
  catch { return null; }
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

interface MobileOthersProps {
  actions: any[];
  expandedId: string | null;
  setExpandedId: (id: string | null) => void;
  copiedId: string | null;
  setCopiedId: (id: string | null) => void;
  selectedIds: Set<string>;
  toggleSelect: (id: string, e: any) => void;
  isSelectionMode: boolean;
  setIsSelectionMode: (val: boolean) => void;
  handleComplete: (id: string) => void;
  currentPage: number;
  totalPages: number;
  setCurrentPage: (page: number) => void;
}

function JobLinkExpandedContent({ action, copiedId, setCopiedId, handleComplete }: any) {
  const url = extractUrl(action.content) || extractUrl(action.message);
  
  // Only show notes if they exist and are different from the raw link
  const hasNotes = action.message && 
                   action.message.trim().length > 0 && 
                   action.message.trim() !== action.content.trim() &&
                   action.message.trim() !== url;
  
  return (
    <motion.div 
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className="overflow-hidden bg-bg-secondary border-t border-border"
    >
      <div className="p-4 flex flex-col gap-3">
        {hasNotes && (
          <div className="bg-white rounded-xl p-4 shadow-sm border border-border">
            <h5 className="text-[10px] font-bold uppercase tracking-widest text-text-muted mb-2 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" /> Notes
            </h5>
            <div className="text-xs text-text-secondary whitespace-pre-line leading-relaxed italic break-words">
              {action.message}
            </div>
          </div>
        )}

        <div className="flex flex-col gap-3">
          {url && action.type !== 'PHONE' && (
            <a 
              href={url} 
              target="_blank" 
              rel="noreferrer" 
              className="btn-primary w-full min-h-[52px] flex items-center justify-center gap-2 text-sm font-bold rounded-xl shadow-sm"
            >
              Open Job Link <ExternalLink className="w-4 h-4" />
            </a>
          )}
          
          {action.type === 'PHONE' && (
            <a 
              href={`tel:${action.content}`} 
              className="btn-primary w-full min-h-[52px] flex items-center justify-center gap-2 text-sm font-bold rounded-xl shadow-sm"
            >
              Dial Number <Phone className="w-4 h-4" />
            </a>
          )}

          <button 
            onClick={() => handleComplete(action.id)}
            disabled={action.status === 'COMPLETED'}
            className={cn(
              "w-full min-h-[48px] flex items-center justify-center gap-2 text-sm font-bold rounded-xl transition-all shadow-sm",
              action.status === 'COMPLETED' 
                ? "bg-white text-text-placeholder border border-border cursor-not-allowed"
                : "btn-secondary"
            )}
          >
            <CheckCircle2 className="w-4 h-4" />
            {action.status === 'COMPLETED' ? 'Completed' : 'Mark as Completed'}
          </button>

          <button 
            onClick={() => {
              navigator.clipboard.writeText(action.content);
              setCopiedId(action.id);
              setTimeout(() => setCopiedId(null), 2000);
            }}
            className="w-full min-h-[48px] flex items-center justify-center gap-2 text-sm font-bold bg-white text-text-secondary border border-border hover:bg-gray-50 rounded-xl transition-colors shadow-sm"
          >
            {copiedId === action.id ? <CheckCircle2 className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
            {copiedId === action.id ? 'Copied!' : 'Copy Link'}
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export default function MobileOthers({
  actions, expandedId, setExpandedId, copiedId, setCopiedId,
  selectedIds, toggleSelect, isSelectionMode, setIsSelectionMode,
  handleComplete, currentPage, totalPages, setCurrentPage
}: MobileOthersProps) {

  return (
    <div className="space-y-4 pb-0 -mx-2 px-2">
      {isSelectionMode && (
        <div className="fixed inset-0 z-0 bg-transparent" />
      )}
      
      <AnimatePresence initial={false}>
        {actions.length === 0 ? (
          <div className="card bg-white p-8 text-center border-border shadow-sm flex flex-col items-center relative z-10">
            <div className="w-16 h-16 rounded-2xl bg-gray-50 flex items-center justify-center mb-4 border border-border">
              <LayoutGrid className="w-8 h-8 text-text-placeholder" />
            </div>
            <h4 className="font-bold text-text-primary mb-1">No job links found</h4>
            <p className="text-sm text-text-muted">New opportunities will appear here when they are found.</p>
          </div>
        ) : (
          actions.map((action) => {
            const isSelected = selectedIds.has(action.id);
            const longPressProps = useLongPress({
              onLongPress: () => {
                if (!isSelectionMode) {
                  setIsSelectionMode(true);
                  toggleSelect(action.id, { stopPropagation: () => {} } as any);
                }
              },
              onClick: () => {
                if (isSelectionMode) {
                  toggleSelect(action.id, { stopPropagation: () => {} } as any);
                } else {
                  setExpandedId(expandedId === action.id ? null : action.id);
                }
              }
            });

            const url = extractUrl(action.content) || extractUrl(action.message);
            const hostname = extractHostname(url);
            
            // Heuristic for title and subtitle
            const title = hostname ? hostname : (action.type === 'PHONE' ? 'Phone Number' : 'Job Link');
            const subtitle = action.content;

            return (
              <motion.div 
                key={action.id}
                animate={isSelected ? { scale: 0.98 } : { scale: 1 }}
                transition={{ duration: 0.2 }}
                className={cn(
                  "border overflow-hidden relative z-10 transition-colors duration-200 rounded-[1.5rem]", 
                  isSelected ? "border-primary bg-primary/5 shadow-md ring-1 ring-primary/20" : "bg-white border-border shadow-sm"
                )}
              >
                <div 
                  className={cn("p-5 flex flex-col gap-4 cursor-pointer select-none", expandedId === action.id ? "bg-bg-secondary" : "hover:bg-gray-50")}
                  {...longPressProps}
                >
                  <div className="flex items-start justify-between gap-3 pointer-events-none">
                    {isSelectionMode && (
                      <AnimatePresence>
                        {isSelected && (
                          <motion.div 
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0, opacity: 0 }}
                            className="pointer-events-auto mt-1 w-6 h-6 bg-primary rounded-full flex items-center justify-center shrink-0 shadow-sm"
                            onClick={(e) => { e.stopPropagation(); toggleSelect(action.id, e); }}
                          >
                            <CheckCircle2 className="w-4 h-4 text-white" />
                          </motion.div>
                        )}
                        {!isSelected && (
                          <motion.div 
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0, opacity: 0 }}
                            className="pointer-events-auto mt-1 w-6 h-6 rounded-full border-2 border-gray-300 shrink-0"
                            onClick={(e) => { e.stopPropagation(); toggleSelect(action.id, e); }}
                          />
                        )}
                      </AnimatePresence>
                    )}
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <div className={cn("badge h-5 gap-1 px-2", getBadgeType(action.type))}>
                          {getTypeIcon(action.type)}
                          <span className="text-[9px] uppercase tracking-wider font-bold">{action.type}</span>
                        </div>
                      </div>
                      <div className="font-black text-text-primary text-base mb-1 truncate max-w-full">{title}</div>
                      <div className="font-semibold text-text-secondary text-sm truncate max-w-full">{subtitle}</div>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between mt-1 pointer-events-none">
                    <div className="flex items-center gap-3">
                      {action.status === 'COMPLETED' ? (
                        <span className="badge badge-green px-2.5 py-1 text-[10px] font-bold tracking-wider">COMPLETED</span>
                      ) : (
                        <span className="badge badge-amber px-2.5 py-1 text-[10px] font-bold tracking-wider">PENDING</span>
                      )}
                      
                      <div className="font-bold text-[11px] text-text-muted flex items-center gap-1.5">
                        <span>{action.createdAt ? new Date(action.createdAt.endsWith('Z') ? action.createdAt : action.createdAt + 'Z').toLocaleDateString('en-IN', { month: 'short', day: '2-digit', timeZone: 'Asia/Kolkata' }) : '-'}</span>
                        <span className="opacity-60">{action.createdAt ? new Date(action.createdAt.endsWith('Z') ? action.createdAt : action.createdAt + 'Z').toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : ''}</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {url && action.type !== 'PHONE' && <ExternalLink className="w-4 h-4 text-text-placeholder" />}
                      {expandedId === action.id ? <ChevronDown className="w-5 h-5 text-primary shrink-0" /> : <ChevronRight className="w-5 h-5 text-text-placeholder shrink-0" />}
                    </div>
                  </div>
                </div>
                
                {expandedId === action.id && (
                  <JobLinkExpandedContent 
                    action={action}
                    copiedId={copiedId}
                    setCopiedId={setCopiedId}
                    handleComplete={handleComplete}
                  />
                )}
              </motion.div>
            );
          })
        )}
      </AnimatePresence>

      <MobilePagination 
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />
    </div>
  );
}
