import React, { useState } from 'react';
import { useTimeline, TimelineOption } from '@/context/TimelineContext';
import { cn } from '@/lib/utils';
import { Calendar, ChevronDown, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const options: { label: string; value: TimelineOption }[] = [
  { label: 'Today', value: 'TODAY' },
  { label: 'Yesterday', value: 'YESTERDAY' },
  { label: 'Last 3 Days', value: 'LAST_3_DAYS' },
  { label: 'Last 7 Days', value: 'LAST_7_DAYS' },
  { label: 'This Month', value: 'THIS_MONTH' },
  { label: 'Last Month', value: 'LAST_MONTH' },
  { label: 'All Time', value: 'ALL' },
  { label: 'Custom Range', value: 'CUSTOM' },
];

export default function TimelineFilter() {
  const { selectedTimeline, setTimeline, dateRange, setCustomRange } = useTimeline();
  const [showCustomPicker, setShowCustomPicker] = useState(false);
  const [tempRange, setTempRange] = useState({
    startDate: dateRange.startDate || '',
    endDate: dateRange.endDate || '',
  });

  const handleSelect = (option: TimelineOption) => {
    if (option === 'CUSTOM') {
      setShowCustomPicker(!showCustomPicker);
    } else {
      setTimeline(option);
      setShowCustomPicker(false);
    }
  };

  const applyCustomRange = () => {
    if (tempRange.startDate && tempRange.endDate) {
      setCustomRange(tempRange);
      setShowCustomPicker(false);
    }
  };

  return (
    <div className="relative z-20">
      <div className="flex items-center gap-1 bg-white/40 backdrop-blur-md p-1 rounded-2xl border border-white/20 shadow-sm overflow-x-auto no-scrollbar max-w-full">
        {options.map((option) => (
          <button
            key={option.value}
            onClick={() => handleSelect(option.value)}
            className={cn(
              "px-3 py-1.5 text-[9px] font-bold uppercase tracking-widest rounded-xl transition-all duration-300 whitespace-nowrap flex items-center gap-2",
              selectedTimeline === option.value
                ? "bg-black text-white shadow-lg"
                : "text-text-muted hover:text-text-primary hover:bg-white/60"
            )}
          >
            {option.value === 'CUSTOM' && (
              <Calendar className={cn("w-3 h-3", selectedTimeline === 'CUSTOM' ? "text-white" : "text-text-placeholder")} />
            )}
            {option.label}
          </button>
        ))}
      </div>

      <AnimatePresence>
        {showCustomPicker && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="absolute top-full mt-3 right-0 bg-white/80 backdrop-blur-xl border border-border p-6 rounded-3xl shadow-2xl z-50 w-80 space-y-6"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-[10px] font-black uppercase tracking-widest text-text-primary">Custom Range</h4>
              <button 
                onClick={() => setShowCustomPicker(false)}
                className="text-text-placeholder hover:text-error transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5 text-left">
                <label className="text-[9px] font-bold text-text-muted uppercase tracking-widest ml-1">Start Date</label>
                <input 
                  type="date" 
                  value={tempRange.startDate}
                  onChange={(e) => setTempRange({ ...tempRange, startDate: e.target.value })}
                  className="input h-11 w-full bg-white/50 border-border text-xs px-3 rounded-xl focus:bg-white transition-colors"
                />
              </div>
              <div className="space-y-1.5 text-left">
                <label className="text-[9px] font-bold text-text-muted uppercase tracking-widest ml-1">End Date</label>
                <input 
                  type="date" 
                  value={tempRange.endDate}
                  onChange={(e) => setTempRange({ ...tempRange, endDate: e.target.value })}
                  className="input h-11 w-full bg-white/50 border-border text-xs px-3 rounded-xl focus:bg-white transition-colors"
                />
              </div>
            </div>

            <button
              onClick={applyCustomRange}
              disabled={!tempRange.startDate || !tempRange.endDate}
              className="btn-primary w-full h-12 text-[10px] font-black uppercase tracking-widest disabled:opacity-30"
            >
              Apply Filter
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
