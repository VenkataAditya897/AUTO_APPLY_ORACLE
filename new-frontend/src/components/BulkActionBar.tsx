import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle, Clock, Trash2, X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import API from '@/services/api';

interface BulkActionBarProps {
  selectedIds: Set<string>;
  onClearSelection: () => void;
  onOptimisticUpdate: (action: 'COMPLETE' | 'PENDING' | 'DELETE', ids: string[]) => void;
  isSelectionMode: boolean;
}

export default function BulkActionBar({ selectedIds, onClearSelection, onOptimisticUpdate, isSelectionMode }: BulkActionBarProps) {
  const [loadingAction, setLoadingAction] = useState<'COMPLETE' | 'PENDING' | 'DELETE' | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  const count = selectedIds.size;
  if (!isSelectionMode || !mounted) return null;

  const handleAction = async (action: 'COMPLETE' | 'PENDING' | 'DELETE') => {
    if (action === 'DELETE' && !window.confirm(`Are you sure you want to permanently delete ${count} records?`)) {
      return;
    }

    setLoadingAction(action);
    const ids = Array.from(selectedIds).map(id => parseInt(id, 10));

    try {
      if (action === 'COMPLETE') {
        await API.post('/applications/bulk-complete', { ids });
      } else if (action === 'PENDING') {
        await API.post('/applications/bulk-pending', { ids });
      } else if (action === 'DELETE') {
        // Axios uses `data` field for DELETE body
        await API.delete('/applications/bulk-delete', { data: { ids } });
      }
      
      // Optimistically update the UI to instantly reflect the change
      onOptimisticUpdate(action, Array.from(selectedIds));
      onClearSelection();
    } catch (error) {
      console.error(`Failed to execute bulk action ${action}`, error);
      alert("An error occurred during bulk operation.");
    } finally {
      setLoadingAction(null);
    }
  };

  return createPortal(
    <AnimatePresence>
      {isSelectionMode && (
        <motion.div
          initial={{ y: 150, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 150, opacity: 0 }}
          className="fixed bottom-4 left-0 right-0 md:bottom-6 md:left-1/2 md:-translate-x-1/2 z-[99999] px-3 md:p-0 pointer-events-none flex justify-center"
        >
          <div className="flex flex-row items-center justify-between sm:justify-center gap-1 sm:gap-3 bg-gray-900/95 backdrop-blur-xl text-white p-2 sm:px-4 sm:py-2.5 rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.5)] md:shadow-2xl border border-gray-700/50 w-full sm:w-fit pointer-events-auto overflow-hidden">
            
            {/* Selected Count */}
            <div className="flex items-center sm:border-r border-gray-700 pr-1 sm:pr-3 shrink-0">
              <div className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2.5 min-w-[40px] sm:min-w-0">
                <span className="flex items-center justify-center bg-primary text-white font-bold w-5 h-5 rounded-full text-[10px] sm:text-[11px] shadow-sm shadow-primary/30">
                  {count}
                </span>
                <span className="text-[9px] sm:text-xs font-bold text-gray-200 tracking-wide text-center leading-none">Sel<span className="hidden sm:inline">ected</span></span>
              </div>
            </div>
            
            {/* Action Buttons */}
            <div className="flex items-center justify-between sm:justify-start flex-1 sm:flex-none gap-0.5 sm:gap-2 w-full sm:w-auto">
              <button
                onClick={() => handleAction('COMPLETE')}
                disabled={loadingAction !== null || count === 0}
                className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 p-1.5 sm:px-2 sm:py-1.5 bg-transparent hover:bg-gray-800 rounded-lg transition-all text-[9px] sm:text-xs font-semibold text-gray-200 hover:text-white disabled:opacity-50 min-h-[44px] sm:min-h-[36px] flex-1 sm:flex-none"
              >
                {loadingAction === 'COMPLETE' ? <Loader2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 animate-spin text-green-400" /> : <CheckCircle className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-green-400" />}
                <span className="leading-none text-center">Complete</span>
              </button>
              
              <button
                onClick={() => handleAction('PENDING')}
                disabled={loadingAction !== null || count === 0}
                className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 p-1.5 sm:px-2 sm:py-1.5 bg-transparent hover:bg-gray-800 rounded-lg transition-all text-[9px] sm:text-xs font-semibold text-gray-200 hover:text-white disabled:opacity-50 min-h-[44px] sm:min-h-[36px] flex-1 sm:flex-none"
              >
                {loadingAction === 'PENDING' ? <Loader2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 animate-spin text-warning" /> : <Clock className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-warning" />}
                <span className="leading-none text-center">Pending</span>
              </button>
              
              <button
                onClick={() => handleAction('DELETE')}
                disabled={loadingAction !== null || count === 0}
                className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 p-1.5 sm:px-2 sm:py-1.5 bg-transparent hover:bg-red-900/40 rounded-lg transition-all text-[9px] sm:text-xs font-semibold text-gray-200 hover:text-error disabled:opacity-50 min-h-[44px] sm:min-h-[36px] flex-1 sm:flex-none"
              >
                {loadingAction === 'DELETE' ? <Loader2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 animate-spin text-error" /> : <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-error" />}
                <span className="leading-none text-center">Delete</span>
              </button>

              <div className="w-[1px] h-6 bg-gray-700 hidden sm:block mx-1"></div>

              <button
                onClick={onClearSelection}
                disabled={loadingAction !== null}
                className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 p-1.5 sm:px-2 sm:py-1.5 bg-transparent hover:bg-gray-800 rounded-lg transition-all text-[9px] sm:text-xs font-semibold text-gray-400 hover:text-white min-h-[44px] sm:min-h-[36px] flex-1 sm:flex-none"
              >
                <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                <span className="leading-none text-center">Cancel</span>
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
