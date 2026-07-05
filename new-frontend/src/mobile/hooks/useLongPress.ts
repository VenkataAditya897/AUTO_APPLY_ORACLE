import { useCallback, useRef } from 'react';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { isMobileApp } from '../utils/platform';

interface UseLongPressOptions {
  onLongPress: (e: any) => void;
  onClick?: (e: any) => void;
  ms?: number;
}

export function useLongPress({ onLongPress, onClick, ms = 500 }: UseLongPressOptions) {
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const isLongPress = useRef(false);
  const isMoved = useRef(false);
  const startPos = useRef({ x: 0, y: 0 });

  const start = useCallback(
    (e: any) => {
      if (!isMobileApp()) return;
      isLongPress.current = false;
      isMoved.current = false;
      
      if (e.touches && e.touches.length > 0) {
        startPos.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      } else if (e.clientX !== undefined) {
        startPos.current = { x: e.clientX, y: e.clientY };
      }

      timerRef.current = setTimeout(async () => {
        isLongPress.current = true;
        try {
          await Haptics.impact({ style: ImpactStyle.Heavy });
        } catch (e) {
          // Fallback if haptics fail or not supported natively
        }
        onLongPress(e);
      }, ms);
    },
    [onLongPress, ms]
  );

  const move = useCallback((e: any) => {
    let currentX = 0;
    let currentY = 0;
    
    if (e.touches && e.touches.length > 0) {
      currentX = e.touches[0].clientX;
      currentY = e.touches[0].clientY;
    } else if (e.clientX !== undefined) {
      currentX = e.clientX;
      currentY = e.clientY;
    } else {
      return;
    }

    const diffX = Math.abs(currentX - startPos.current.x);
    const diffY = Math.abs(currentY - startPos.current.y);

    // If moved more than 10 pixels, consider it a scroll/drag
    if (diffX > 10 || diffY > 10) {
      isMoved.current = true;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    }
  }, []);

  const clear = useCallback(
    (e: any) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    },
    []
  );

  const handleClick = useCallback((e: any) => {
    if (isLongPress.current) {
      e.preventDefault?.();
      e.stopPropagation?.();
      return;
    }
    if (isMoved.current) {
      e.preventDefault?.();
      e.stopPropagation?.();
      return;
    }
    if (onClick) {
      onClick(e);
    }
  }, [onClick]);

  return {
    onMouseDown: start,
    onMouseUp: clear,
    onMouseLeave: (e: any) => { isMoved.current = true; clear(e); },
    onTouchStart: start,
    onTouchEnd: clear,
    onTouchMove: move,
    onClick: handleClick
  };
}
