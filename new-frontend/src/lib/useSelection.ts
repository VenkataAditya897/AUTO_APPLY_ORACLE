import { useState, useCallback, useRef, useEffect } from 'react';

export function useSelection<T>(items: T[], itemIdExtractor: (item: T) => string) {
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const pressTimer = useRef<NodeJS.Timeout | null>(null);
  const lastActivationTime = useRef<number>(0);

  const toggleSelection = useCallback((id: string) => {
    // Prevent toggle if we just entered selection mode (e.g. from a long press that also triggered a click)
    if (Date.now() - lastActivationTime.current < 300) return;
    
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const selectAll = useCallback(() => {
    const allIds = new Set(items.map(itemIdExtractor));
    setSelectedIds(allIds);
  }, [items, itemIdExtractor]);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
    setSelectionMode(false);
  }, []);

  const handlePressStart = useCallback((id: string) => {
    pressTimer.current = setTimeout(() => {
      setSelectionMode(true);
      setSelectedIds(prev => new Set(prev).add(id));
      lastActivationTime.current = Date.now();
      
      // Also show hint if first time
      const seenHint = localStorage.getItem('seenSelectionHint');
      if (!seenHint) {
        localStorage.setItem('seenSelectionHint', 'true');
        // A hint will be shown by the component
      }
    }, 500); // 500ms long press
  }, []);

  const handlePressEnd = useCallback(() => {
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
  }, []);

  // Exit selection mode if no items are selected anymore
  useEffect(() => {
    if (selectionMode && selectedIds.size === 0) {
      setSelectionMode(false);
    }
  }, [selectedIds, selectionMode]);

  return {
    selectionMode,
    setSelectionMode,
    selectedIds,
    toggleSelection,
    selectAll,
    clearSelection,
    handlePressStart,
    handlePressEnd
  };
}
