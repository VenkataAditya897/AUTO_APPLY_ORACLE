import React, { createContext, useContext, useState, ReactNode } from 'react';

export type TimelineOption = 'TODAY' | 'YESTERDAY' | 'LAST_3_DAYS' | 'LAST_7_DAYS' | 'THIS_MONTH' | 'LAST_MONTH' | 'ALL' | 'CUSTOM';

interface DateRange {
  startDate: string | null;
  endDate: string | null;
}

interface TimelineContextType {
  selectedTimeline: TimelineOption;
  dateRange: DateRange;
  setTimeline: (option: TimelineOption) => void;
  setCustomRange: (range: DateRange) => void;
}

const TimelineContext = createContext<TimelineContextType | undefined>(undefined);

export function TimelineProvider({ children }: { children: ReactNode }) {
  const [selectedTimeline, setSelectedTimeline] = useState<TimelineOption>('THIS_MONTH');
  const [dateRange, setDateRange] = useState<DateRange>({ startDate: null, endDate: null });

  const setTimeline = (option: TimelineOption) => {
    setSelectedTimeline(option);
  };

  const setCustomRange = (range: DateRange) => {
    setDateRange(range);
    setSelectedTimeline('CUSTOM');
  };

  return (
    <TimelineContext.Provider value={{ selectedTimeline, dateRange, setTimeline, setCustomRange }}>
      {children}
    </TimelineContext.Provider>
  );
}

export function useTimeline() {
  const context = useContext(TimelineContext);
  if (context === undefined) {
    throw new Error('useTimeline must be used within a TimelineProvider');
  }
  return context;
}
