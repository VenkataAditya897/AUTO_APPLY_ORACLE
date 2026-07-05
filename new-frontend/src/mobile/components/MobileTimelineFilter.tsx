import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTimeline, TimelineOption } from '@/context/TimelineContext';
import { cn } from '@/lib/utils';
import { Calendar, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const options: { label: string; value: TimelineOption }[] = [
  { label: 'Today', value: 'TODAY' },
  { label: 'Yesterday', value: 'YESTERDAY' },
  { label: 'Last 7 Days', value: 'LAST_7_DAYS' },
  { label: 'This Month', value: 'THIS_MONTH' },
  { label: 'All Time', value: 'ALL' },
  { label: 'Custom Range', value: 'CUSTOM' },
];

export default function MobileTimelineFilter() {
  const { selectedTimeline, setTimeline, dateRange, setCustomRange } = useTimeline();
  const [showCustomPicker, setShowCustomPicker] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [tempRange, setTempRange] = useState({
    startDate: dateRange.startDate || '',
    endDate: dateRange.endDate || '',
  });

  const handleSelect = (option: TimelineOption, idx: number) => {
    if (option === 'CUSTOM') {
      setShowCustomPicker(true);
    } else {
      setTimeline(option);
      setShowCustomPicker(false);
    }
    
    // Scroll active item into view
    if (scrollRef.current) {
      const container = scrollRef.current;
      const activeElement = container.children[idx] as HTMLElement;
      if (activeElement) {
        const offsetLeft = activeElement.offsetLeft;
        const containerWidth = container.clientWidth;
        container.scrollTo({
          left: offsetLeft - containerWidth / 2 + activeElement.clientWidth / 2,
          behavior: 'smooth'
        });
      }
    }
  };

  const applyCustomRange = () => {
    if (tempRange.startDate && tempRange.endDate) {
      setCustomRange(tempRange);
      setShowCustomPicker(false);
    }
  };

  return (
    <div className="relative z-20 w-full">
      <div 
        ref={scrollRef}
        className="flex items-center gap-2 overflow-x-auto no-scrollbar max-w-full py-2 snap-x snap-mandatory"
        style={{ scrollBehavior: 'smooth', WebkitOverflowScrolling: 'touch' }}
      >
        {options.map((option, idx) => (
          <button
            key={option.value}
            onClick={() => handleSelect(option.value, idx)}
            className={cn(
              "px-4 py-2 text-xs font-bold rounded-full transition-all duration-300 whitespace-nowrap flex items-center gap-2 snap-center shrink-0 border",
              selectedTimeline === option.value
                ? "bg-primary text-white border-primary shadow-md"
                : "bg-white text-text-secondary border-border shadow-sm hover:text-primary"
            )}
          >
            {option.value === 'CUSTOM' && (
              <Calendar className={cn("w-3.5 h-3.5", selectedTimeline === 'CUSTOM' ? "text-white" : "text-text-placeholder")} />
            )}
            {option.label}
          </button>
        ))}
      </div>

      {/* Custom Picker Modal */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {showCustomPicker && (
            <>
              {/* Backdrop */}
              <motion.div 
                key="backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setShowCustomPicker(false)}
                className="fixed inset-0 bg-black/40 z-[100]"
              />
              
              {/* Modal */}
              <motion.div
                key="modal"
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                className="fixed inset-x-0 bottom-0 bg-white border-t border-border p-6 rounded-t-[1.5rem] shadow-[0_-10px_40px_rgba(0,0,0,0.15)] z-[101] pb-[calc(env(safe-area-inset-bottom)+24px)]"
              >
                <div className="flex items-center justify-between mb-6">
                  <h4 className="text-lg font-black text-text-primary">Custom Range</h4>
                  <button 
                    onClick={() => setShowCustomPicker(false)}
                    className="w-8 h-8 flex items-center justify-center bg-gray-100 rounded-full text-text-muted active:scale-95 transition-transform"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-4 mb-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-text-muted uppercase tracking-wider">Start Date</label>
                    <input 
                      type="date" 
                      value={tempRange.startDate}
                      onChange={(e) => setTempRange({ ...tempRange, startDate: e.target.value })}
                      className="w-full bg-bg-secondary border border-border text-sm px-4 py-3 rounded-xl outline-none focus:border-primary"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-text-muted uppercase tracking-wider">End Date</label>
                    <input 
                      type="date" 
                      value={tempRange.endDate}
                      onChange={(e) => setTempRange({ ...tempRange, endDate: e.target.value })}
                      className="w-full bg-bg-secondary border border-border text-sm px-4 py-3 rounded-xl outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <button
                  onClick={applyCustomRange}
                  disabled={!tempRange.startDate || !tempRange.endDate}
                  className="btn-primary w-full h-14 text-sm font-bold disabled:opacity-50 active:scale-[0.98] transition-transform"
                >
                  Apply Filter
                </button>
              </motion.div>
            </>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}
