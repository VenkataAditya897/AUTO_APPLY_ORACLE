import { useState } from 'react';
import { MessageSquare, X, Trash2, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import API from '@/services/api';
import { cn } from '@/lib/utils';

export default function AdminLogs({ feedbacks, logs, setFeedbacks }: { feedbacks: any[], logs: any, setFeedbacks?: React.Dispatch<React.SetStateAction<any[]>> }) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const markAsRead = async (id: number) => {
    try {
      await API.patch(`/feedback/${id}/read`);
      if (setFeedbacks) {
        setFeedbacks(prev => prev.map(fb => fb.id === id ? { ...fb, is_read: true } : fb));
      }
    } catch (error) {
      console.error("Failed to mark read", error);
    }
  };

  const deleteFeedback = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this feedback?')) return;
    
    setDeletingId(id);
    try {
      await API.delete(`/feedback/${id}`);
      if (setFeedbacks) {
        setFeedbacks(prev => prev.filter(fb => fb.id !== id));
      }
    } catch (error) {
      console.error("Failed to delete feedback", error);
      alert("Failed to delete feedback");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <AnimatePresence>
        {selectedImage && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setSelectedImage(null)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative max-w-5xl max-h-[90vh]"
              onClick={e => e.stopPropagation()}
            >
              <button 
                onClick={() => setSelectedImage(null)}
                className="absolute -top-12 right-0 p-2 text-white/70 hover:text-white transition-colors"
              >
                <X className="w-8 h-8" />
              </button>
              <img src={selectedImage} alt="Feedback full" className="w-full max-h-[85vh] object-contain rounded-xl shadow-2xl" />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-5 bg-white border border-border shadow-sm">
          <h4 className="text-[10px] font-bold text-text-muted uppercase tracking-wider mb-1">Queue Status</h4>
          <p className="text-2xl font-extrabold text-indigo-600">{logs?.queueLength >= 0 ? logs?.queueLength : 'Offline'}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card bg-white border border-border shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 border-b border-border bg-bg-secondary/30">
            <h3 className="text-sm font-bold text-text-primary uppercase tracking-tight">Recent Broadcasts</h3>
          </div>
          <div className="p-4 flex-1 overflow-y-auto max-h-96 space-y-3">
            {logs?.recentBroadcasts?.length === 0 ? (
              <p className="text-xs text-text-placeholder italic">No recent broadcasts</p>
            ) : (
              logs?.recentBroadcasts?.map((b: any) => (
                <div key={b.id} className="p-3 bg-bg-secondary rounded-lg border border-border">
                  <p className="text-[10px] text-text-muted font-bold mb-1">{new Date(b.created_at).toLocaleString()}</p>
                  <p className="text-xs text-text-primary">{b.text}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card bg-white border border-border shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 border-b border-border bg-bg-secondary/30">
            <h3 className="text-sm font-bold text-error uppercase tracking-tight">Failed Jobs & Processes</h3>
          </div>
          <div className="p-4 flex-1 overflow-y-auto max-h-96 space-y-3">
            {logs?.failedJobs?.length === 0 ? (
              <p className="text-xs text-text-placeholder italic">No failures recorded</p>
            ) : (
              logs?.failedJobs?.map((j: any) => (
                <div key={j.id} className="p-3 bg-red-50 rounded-lg border border-red-100">
                  <div className="flex justify-between items-start mb-1">
                    <p className="text-[10px] text-red-400 font-bold uppercase tracking-wider">Job ID: {j.id} | User: {j.user_id}</p>
                    <p className="text-[10px] text-red-400 font-bold">{new Date(j.created_at).toLocaleString()}</p>
                  </div>
                  <p className="text-xs font-semibold text-red-700 font-mono break-words">{j.error}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="card bg-white border border-border shadow-sm overflow-hidden flex flex-col">
        <div className="p-4 border-b border-border bg-bg-secondary/30 flex justify-between items-center">
          <h3 className="text-sm font-bold text-text-primary uppercase tracking-tight">User Feedback Stream</h3>
          {feedbacks.some(f => !f.is_read) && (
            <span className="px-2 py-0.5 bg-primary/10 text-primary rounded-full text-[10px] font-bold">
              {feedbacks.filter(f => !f.is_read).length} New
            </span>
          )}
        </div>
        <div className="p-4 space-y-4 bg-gray-50/30">
          {feedbacks.length === 0 ? (
            <div className="p-8 text-center bg-bg-secondary border border-dashed border-border rounded-xl">
              <MessageSquare className="w-8 h-8 text-text-placeholder mx-auto mb-3 opacity-50" />
              <h3 className="text-sm font-bold text-text-muted uppercase tracking-wider">No feedback yet</h3>
            </div>
          ) : (
            <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
              {feedbacks.map((fb) => (
                <motion.div 
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  key={fb.id} 
                  onClick={() => !fb.is_read && markAsRead(fb.id)}
                  className={cn(
                    "group card p-5 border transition-all duration-300 relative overflow-hidden",
                    fb.is_read 
                      ? "bg-white border-border shadow-sm hover:shadow-md" 
                      : "bg-primary/5 border-primary/30 shadow-md ring-1 ring-primary/10 cursor-pointer"
                  )}
                >
                  {!fb.is_read && (
                    <div className="absolute top-0 right-0 w-16 h-16 bg-primary/10 rounded-bl-full -z-10 transition-transform group-hover:scale-110"></div>
                  )}
                  
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-2 text-text-muted text-[10px] font-bold uppercase tracking-wider">
                      <MessageSquare className={cn("w-4 h-4", !fb.is_read ? "text-primary" : "")} />
                      <span className={cn(!fb.is_read && "text-primary font-black")}>Anonymous User</span>
                      <span className="opacity-30">•</span>
                      <span>{new Date(fb.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {!fb.is_read && (
                        <span className="flex items-center gap-1 text-[9px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
                          NEW
                        </span>
                      )}
                      <button 
                        onClick={(e) => deleteFeedback(fb.id, e)}
                        disabled={deletingId === fb.id}
                        className="p-1.5 text-text-placeholder hover:text-error hover:bg-error/10 rounded-md transition-colors opacity-0 group-hover:opacity-100 disabled:opacity-50"
                        title="Delete Feedback"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  
                  <p className={cn("text-sm whitespace-pre-wrap leading-relaxed", !fb.is_read ? "text-gray-900 font-semibold" : "text-text-primary")}>
                    {fb.content}
                  </p>
                  
                  {fb.screenshots && fb.screenshots.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-border/50">
                      <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                        {fb.screenshots.map((url: string, i: number) => (
                          <div key={i} className="relative aspect-video w-32 rounded-lg border border-border overflow-hidden cursor-pointer group/img shrink-0 bg-bg-secondary" onClick={(e) => { e.stopPropagation(); setSelectedImage(url); }}>
                            <img 
                              src={url} 
                              alt={`Screenshot ${i+1}`} 
                              className="w-full h-full object-cover transition-transform duration-500 group-hover/img:scale-110"
                            />
                            <div className="absolute inset-0 bg-black/0 group-hover/img:bg-black/10 transition-colors"></div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
