import { Fragment, useState } from 'react';
import { 
  Mail, ChevronDown, ChevronRight, RefreshCw, Send as SendIcon, 
  Paperclip, CheckCircle2, Zap
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { useLongPress } from '@/mobile/hooks/useLongPress';
import MobilePagination from '@/mobile/components/MobilePagination';

interface MobileEmailsProps {
  emails: any[];
  user: any;
  loading: boolean;
  expandedId: string | null;
  setExpandedId: (id: string | null) => void;
  selectedIds: Set<string>;
  toggleSelect: (id: string, e: any) => void;
  isSelectionMode: boolean;
  setIsSelectionMode: (val: boolean) => void;
  handleRegenerate: (id: string) => void;
  regeneratingIds: Set<string>;
  sentConfirmIds: Set<string>;
  handleMarkAsComplete: (id: string) => void;
  autoSend: boolean;
  regeneratedIds: Set<string>;
  handleSend: (id: string) => void;
  sendingIds: Set<string>;
  navigate: (path: string) => void;
  currentPage: number;
  totalPages: number;
  setCurrentPage: (page: number) => void;
}

function EmailExpandedContent({ 
  email, user, handleRegenerate, regeneratingIds, sentConfirmIds, 
  handleMarkAsComplete, autoSend, regeneratedIds, handleSend, sendingIds, navigate 
}: any) {
  const [showFullJob, setShowFullJob] = useState(false);
  const [showFullEmail, setShowFullEmail] = useState(false);

  return (
    <motion.div 
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className="overflow-hidden bg-bg-secondary"
    >
      <div className="p-4 space-y-4">
        {/* Job Details Card */}
        <div className="bg-white rounded-[1.25rem] p-5 shadow-sm border border-border">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-1.5 h-3.5 bg-primary rounded-full" />
            <h5 className="text-[11px] font-bold uppercase tracking-widest text-text-muted">Job Details</h5>
          </div>
          <div className={cn("text-sm text-text-secondary whitespace-pre-line leading-relaxed", !showFullJob && "line-clamp-4")}>
            {email.jobPost}
          </div>
          <button 
            onClick={() => setShowFullJob(!showFullJob)}
            className="mt-3 text-primary font-bold text-xs uppercase tracking-wider w-full text-left"
          >
            {showFullJob ? "Show Less" : "Show More"}
          </button>
        </div>

        {/* Generated Email Card */}
        <div className="bg-white rounded-[1.25rem] p-5 shadow-sm border border-border">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1.5 h-3.5 bg-success rounded-full" />
            <h5 className="text-[11px] font-bold uppercase tracking-widest text-text-muted">Generated Email</h5>
          </div>
          <div className="mb-4 bg-gray-50 p-3 rounded-xl border border-border">
            <span className="text-[10px] font-bold text-text-muted uppercase">Subject:</span>
            <h6 className="font-bold text-text-primary text-sm break-words mt-0.5">{email.subject}</h6>
          </div>
          <div className={cn("text-sm text-text-secondary leading-relaxed whitespace-pre-line break-words", !showFullEmail && "line-clamp-6")}>
            {email.body}
          </div>
          <button 
            onClick={() => setShowFullEmail(!showFullEmail)}
            className="mt-3 text-primary font-bold text-xs uppercase tracking-wider w-full text-left"
          >
            {showFullEmail ? "Show Less" : "Read Full Email"}
          </button>
          
          {email.attachmentPath && (
            <div className="mt-5 pt-5 border-t border-border flex flex-col gap-2">
              <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Attachment</span>
              <div className="flex items-center gap-3 bg-gray-50 p-3.5 rounded-xl border border-border overflow-hidden">
                <Paperclip className="w-5 h-5 text-primary shrink-0" />
                <a 
                  href={email.attachmentPath} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="text-sm font-semibold text-text-primary hover:text-primary transition-colors truncate"
                >
                  {email.attachmentPath.split('/').pop()}
                </a>
              </div>
            </div>
          )}
        </div>
        
        {/* Actions section */}
        <div className="bg-white rounded-[1.25rem] p-5 shadow-sm border border-border flex flex-col gap-3">
          <button
            onClick={() => handleRegenerate(email.id)}
            disabled={regeneratingIds.has(email.id)}
            className="w-full btn-secondary min-h-[48px] text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60 rounded-xl"
          >
            <RefreshCw className={cn("w-4 h-4", regeneratingIds.has(email.id) && "animate-spin")} />
            {regeneratingIds.has(email.id) ? 'Regenerating...' : 'Regenerate Email'}
          </button>
          
          {email.status !== 'SENT' && (
             sentConfirmIds.has(email.id) ? (
               <div className="w-full flex items-center justify-center gap-2 min-h-[48px] text-sm font-bold text-success bg-success/10 border border-success/20 rounded-xl">
                 <CheckCircle2 className="w-4 h-4" /> Sent Successfully!
               </div>
             ) : !user?.isGoogleConnected ? (
               <>
                 <button
                   onClick={() => handleMarkAsComplete(email.id)}
                   className="w-full btn-primary min-h-[48px] text-sm font-bold flex items-center justify-center gap-2 rounded-xl"
                 >
                   <CheckCircle2 className="w-4 h-4" /> Mark as Sent
                 </button>
                 <button
                   onClick={() => navigate('/settings#google')}
                   className="w-full bg-white hover:bg-gray-50 text-text-secondary border border-border min-h-[48px] text-sm font-bold rounded-xl flex items-center justify-center gap-2 transition-colors shadow-sm"
                 >
                   🔒 Connect Gmail to Auto-Send
                 </button>
               </>
             ) : (!autoSend || regeneratedIds.has(email.id)) ? (
               <button
                 onClick={() => handleSend(email.id)}
                 disabled={sendingIds.has(email.id)}
                 className="w-full btn-primary min-h-[48px] text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60 rounded-xl"
               >
                 {sendingIds.has(email.id) ? (
                   <><RefreshCw className="w-4 h-4 animate-spin" /> Sending...</>
                 ) : (
                   <><SendIcon className="w-4 h-4" /> Send Application</>
                 )}
               </button>
             ) : (
               <div className="w-full flex items-center justify-center gap-2 min-h-[48px] text-sm font-bold text-primary/70 bg-primary/5 border border-primary/15 rounded-xl">
                 <Zap className="w-4 h-4 fill-primary/30 text-primary" /> Auto-Send Active
               </div>
             )
           )}
           {email.status === 'SENT' && (
             <div className="w-full flex items-center justify-center gap-2 min-h-[48px] text-sm font-bold text-success bg-success/10 border border-success/20 rounded-xl">
               <CheckCircle2 className="w-4 h-4" /> Application Sent
             </div>
           )}
        </div>
      </div>
    </motion.div>
  );
}

export default function MobileEmails({
  emails, user, loading, expandedId, setExpandedId, selectedIds, toggleSelect,
  isSelectionMode, setIsSelectionMode, handleRegenerate, regeneratingIds,
  sentConfirmIds, handleMarkAsComplete, autoSend, regeneratedIds, handleSend,
  sendingIds, navigate, currentPage, totalPages, setCurrentPage
}: MobileEmailsProps) {
  
  // Close selection mode if click outside of a card
  // This can be tricky if there's no wrapper, but we rely on tapping a selected item to unselect it or the bulk action bar.
  
  return (
    <div className="space-y-4 pb-0 -mx-2 px-2">
      {/* Background layer to dismiss selection */}
      {isSelectionMode && (
        <div 
          className="fixed inset-0 z-0 bg-transparent" 
          onClick={() => {
            // Wait, we can't clear selected IDs here directly if we don't have the setter, but we have setIsSelectionMode.
            // Oh, the BulkActionBar has the cancel button.
          }} 
        />
      )}

      <AnimatePresence initial={false}>
        {emails.length === 0 ? (
          <div className="card bg-white p-8 text-center border-border shadow-sm flex flex-col items-center relative z-10">
            <div className="w-16 h-16 rounded-2xl bg-gray-50 flex items-center justify-center mb-4">
              <Mail className="w-8 h-8 text-text-placeholder" />
            </div>
            <h4 className="font-bold text-text-primary mb-1">No applications found</h4>
            <p className="text-sm text-text-muted">Start connecting channels to generate applications.</p>
          </div>
        ) : (
          emails.map((email) => {
            const isSelected = selectedIds.has(email.id);
            const longPressProps = useLongPress({
              onLongPress: () => {
                if (!isSelectionMode) {
                  setIsSelectionMode(true);
                  // We need to select this item
                  toggleSelect(email.id, { stopPropagation: () => {} } as any);
                }
              },
              onClick: () => {
                if (isSelectionMode) {
                  toggleSelect(email.id, { stopPropagation: () => {} } as any);
                } else {
                  setExpandedId(expandedId === email.id ? null : email.id);
                }
              }
            });

            return (
              <motion.div 
                key={email.id}
                animate={isSelected ? { scale: 0.98 } : { scale: 1 }}
                transition={{ duration: 0.2 }}
                className={cn(
                  "border overflow-hidden relative z-10 transition-colors duration-200 rounded-[1.5rem]", 
                  isSelected ? "border-primary bg-primary/5 shadow-md ring-1 ring-primary/20" : "bg-white border-border shadow-sm"
                )}
              >
                <div 
                  className={cn("p-5 flex flex-col gap-4 cursor-pointer select-none", expandedId === email.id ? "bg-bg-secondary" : "hover:bg-gray-50")}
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
                            onClick={(e) => { e.stopPropagation(); toggleSelect(email.id, e); }}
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
                            onClick={(e) => { e.stopPropagation(); toggleSelect(email.id, e); }}
                          />
                        )}
                      </AnimatePresence>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="font-black text-text-primary text-base mb-1 truncate max-w-full">{email.receiver}</div>
                      <div className="font-semibold text-text-secondary text-sm truncate max-w-full">{email.subject}</div>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between mt-1 pointer-events-none">
                    <div className="flex items-center gap-3">
                      {email.status === 'SENT' ? (
                        <span className="badge badge-green px-2.5 py-1 text-[10px] font-bold tracking-wider">SENT</span>
                      ) : email.status === 'PENDING' ? (
                        <span className="badge badge-amber px-2.5 py-1 text-[10px] font-bold tracking-wider">PENDING</span>
                      ) : (
                        <span className="badge badge-red px-2.5 py-1 text-[10px] font-bold tracking-wider">FAILED</span>
                      )}
                      
                      <div className="font-bold text-[11px] text-text-muted flex items-center gap-1.5">
                        <span>{new Date(email.createdAt.endsWith('Z') ? email.createdAt : email.createdAt + 'Z').toLocaleDateString('en-IN', { month: 'short', day: '2-digit', timeZone: 'Asia/Kolkata' })}</span>
                        <span className="opacity-60">{new Date(email.createdAt.endsWith('Z') ? email.createdAt : email.createdAt + 'Z').toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })}</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {email.hasAttachment && <Paperclip className="w-4 h-4 text-text-placeholder" />}
                      {expandedId === email.id ? <ChevronDown className="w-5 h-5 text-primary shrink-0" /> : <ChevronRight className="w-5 h-5 text-text-placeholder shrink-0" />}
                    </div>
                  </div>
                </div>
                
                {expandedId === email.id && (
                  <EmailExpandedContent 
                    email={email}
                    user={user}
                    handleRegenerate={handleRegenerate}
                    regeneratingIds={regeneratingIds}
                    sentConfirmIds={sentConfirmIds}
                    handleMarkAsComplete={handleMarkAsComplete}
                    autoSend={autoSend}
                    regeneratedIds={regeneratedIds}
                    handleSend={handleSend}
                    sendingIds={sendingIds}
                    navigate={navigate}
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
