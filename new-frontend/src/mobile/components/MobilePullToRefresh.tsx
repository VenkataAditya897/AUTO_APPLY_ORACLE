import React, { useState, useRef, useEffect } from 'react';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

interface PullToRefreshProps {
  onRefresh: () => void | Promise<void>;
  isRefreshing: boolean;
  children: React.ReactNode;
  /** Height of the fixed top navbar in px. Wave starts below this. Default 64 */
  navbarHeight?: number;
}

/**
 * Premium Native Pull-to-Refresh
 *
 * Behavior:
 *  - Touch listeners are on DOCUMENT so gesture is captured from anywhere on page.
 *  - Wave starts directly under the navbar (not at screen top).
 *  - Rubber-band physics while dragging.
 *  - On release >= threshold: haptic + hold spinner open until isRefreshing → false.
 *  - Spring-eased collapse when done. Never gets stuck.
 */
export default function MobilePullToRefresh({
  onRefresh,
  isRefreshing,
  children,
  navbarHeight = 64,
}: PullToRefreshProps) {
  // pullY: depth of the SVG curve centre-point (0 = hidden)
  const pullYRef  = useRef(0);            // live value – updated on every frame
  const [pullYDisplay, setPullYDisplay] = useState(0); // drives render
  
  const phaseRef  = useRef<'idle' | 'pulling' | 'hold' | 'collapsing'>('idle');
  const [phase, setPhase]       = useState<typeof phaseRef.current>('idle');
  
  const startYRef       = useRef(0);
  const armedRef        = useRef(false);   // true once we confirmed downward pull at top
  const hapticFiredRef  = useRef(false);
  const rafRef          = useRef<number>(0);

  const threshold = 85;   // px to trigger refresh
  const maxPull   = 150;  // asymptotic max

  // Rubber-band: logarithmic decay so it feels physical
  const rubberBand = (raw: number) => (raw * maxPull) / (raw + maxPull);

  // ─── commit pullY to state on next animation frame ────────────────────────
  const flushPull = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      setPullYDisplay(pullYRef.current);
    });
  };

  // ─── spring-ease collapse to 0 ────────────────────────────────────────────
  const collapse = () => {
    phaseRef.current = 'collapsing';
    setPhase('collapsing');
    pullYRef.current = 0;
    setPullYDisplay(0);
    const id = setTimeout(() => {
      phaseRef.current = 'idle';
      setPhase('idle');
    }, 380);
    return () => clearTimeout(id);
  };

  // ─── touch: start ─────────────────────────────────────────────────────────
  const onTouchStart = (e: TouchEvent) => {
    if (phaseRef.current === 'hold' || phaseRef.current === 'collapsing') return;
    armedRef.current = false;
    hapticFiredRef.current = false;
    startYRef.current = e.touches[0].clientY;
  };

  // ─── touch: move ──────────────────────────────────────────────────────────
  const onTouchMove = (e: TouchEvent) => {
    if (phaseRef.current === 'hold' || phaseRef.current === 'collapsing') return;
    if (isRefreshing) return;

    // Check that page is scrolled to the very top
    const scrollTop = document.documentElement.scrollTop || document.body.scrollTop || window.scrollY;
    if (scrollTop > 3) {
      if (armedRef.current) {
        armedRef.current = false;
        pullYRef.current = 0;
        phaseRef.current = 'idle';
        setPhase('idle');
        flushPull();
      }
      return;
    }

    const dy = e.touches[0].clientY - startYRef.current;
    if (dy <= 0) {
      if (armedRef.current) {
        armedRef.current = false;
        pullYRef.current = 0;
        phaseRef.current = 'idle';
        setPhase('idle');
        flushPull();
      }
      return;
    }

    armedRef.current = true;
    phaseRef.current = 'pulling';
    setPhase('pulling');
    pullYRef.current = rubberBand(dy);
    flushPull();
  };

  // ─── touch: end ───────────────────────────────────────────────────────────
  const onTouchEnd = async () => {
    if (!armedRef.current) return;
    armedRef.current = false;

    const py = pullYRef.current;

    if (py >= threshold && !isRefreshing) {
      // Trigger refresh
      if (!hapticFiredRef.current) {
        hapticFiredRef.current = true;
        try { await Haptics.impact({ style: ImpactStyle.Light }); } catch {}
      }
      // Hold the curve open at a comfortable depth while refreshing
      pullYRef.current = threshold * 0.72;
      setPullYDisplay(pullYRef.current);
      phaseRef.current = 'hold';
      setPhase('hold');
      onRefresh();
      // 10 s safety net – collapse even if onRefresh never finishes
      if (maxTimeoutRef.current) clearTimeout(maxTimeoutRef.current);
      maxTimeoutRef.current = setTimeout(() => {
        if (phaseRef.current === 'hold') collapse();
      }, 10000);
    } else {
      collapse();
    }
  };

  // ─── watch isRefreshing → when done, collapse ─────────────────────────────
  // We guard with a small delay so that a brief flicker of false doesn't collapse early.
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const maxTimeoutRef   = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isRefreshing) {
      // Clear any pending collapse if refresh restarted
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
      if (phaseRef.current !== 'hold') {
        phaseRef.current = 'hold';
        setPhase('hold');
      }
    } else {
      // Give a tiny grace period then collapse
      refreshTimerRef.current = setTimeout(() => {
        if (phaseRef.current === 'hold') {
          if (maxTimeoutRef.current) clearTimeout(maxTimeoutRef.current);
          collapse();
        }
      }, 120); // 120 ms grace – avoids collapsing if isRefreshing briefly flicks false
    }
    return () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    };
  }, [isRefreshing]);

  // Clean up max timeout on unmount
  useEffect(() => () => {
    if (maxTimeoutRef.current) clearTimeout(maxTimeoutRef.current);
  }, []);

  // ─── attach to document (captures gesture from anywhere on page) ──────────
  useEffect(() => {
    document.addEventListener('touchstart', onTouchStart, { passive: true });
    document.addEventListener('touchmove',  onTouchMove,  { passive: true });
    document.addEventListener('touchend',   onTouchEnd,   { passive: true });
    return () => {
      document.removeEventListener('touchstart', onTouchStart);
      document.removeEventListener('touchmove',  onTouchMove);
      document.removeEventListener('touchend',   onTouchEnd);
    };
  }); // no deps — always uses fresh closure values via refs

  // ─── visual derived values ────────────────────────────────────────────────
  const py = pullYDisplay;
  const progress    = Math.min(py / threshold, 1);
  const iconScale   = 0.25 + progress * 0.75;
  const iconOpacity = Math.min(progress * 2, 1);
  const iconRotation = py * 3.5;

  const isHold      = phase === 'hold';
  const isCollapsing = phase === 'collapsing';
  const showWave    = py > 1 || isHold || (isRefreshing && py > 0);
  const W = 400; // SVG coordinate space width
  const cx = W / 2;

  // Cubic bezier: corners pinned at y=navbarHeight, centre pulls down
  const waveDepth = navbarHeight + py;
  const buildPath = (depth: number) =>
    `M 0 ${navbarHeight} C ${cx * 0.3} ${navbarHeight}, ${cx * 0.3} ${depth}, ${cx} ${depth} C ${cx * 1.7} ${depth}, ${cx * 1.7} ${navbarHeight}, ${W} ${navbarHeight} L ${W} 0 L 0 0 Z`;

  // Animate spinner center vertically to the pull midpoint
  const spinnerTop = navbarHeight + py * 0.62;

  const springTransition = 'all 360ms cubic-bezier(0.34, 1.4, 0.64, 1)';
  const waveTransition   = isCollapsing ? springTransition : 'none';

  return (
    <>
      {/* ── Fixed SVG wave overlay (renders above everything) ── */}
      {showWave && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            zIndex: 9998,
            pointerEvents: 'none',
            height: `${waveDepth + 4}px`,
            overflow: 'visible',
            transition: waveTransition,
          }}
        >
          <svg
            viewBox={`0 0 ${W} ${waveDepth + 4}`}
            preserveAspectRatio="none"
            style={{ width: '100%', height: '100%', display: 'block' }}
          >
            <defs>
              <linearGradient id="ptr-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%"   stopColor="#2563EB" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.06" />
              </linearGradient>
            </defs>
            <path
              d={buildPath(waveDepth)}
              fill="url(#ptr-grad)"
            />
          </svg>

          {/* ── Spinner badge ── */}
          <div
            style={{
              position: 'absolute',
              top: spinnerTop,
              left: '50%',
              transform: `translateX(-50%) translateY(-50%) scale(${iconScale})`,
              opacity: isHold ? 1 : iconOpacity,
              transition: isCollapsing ? springTransition : 'opacity 80ms, transform 80ms',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 38,
              height: 38,
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.92)',
              boxShadow: '0 2px 14px rgba(37,99,235,0.20)',
              backdropFilter: 'blur(6px)',
            }}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#2563EB"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                transform: isHold ? 'none' : `rotate(${iconRotation}deg)`,
                animation: isHold ? 'ptr-spin 0.75s linear infinite' : 'none',
                transition: 'transform 80ms linear',
              }}
            >
              <path d="M21 12a9 9 0 1 1-6.219-8.56" />
            </svg>
          </div>
        </div>
      )}

      {/* ── Page content — translates down while pulling ── */}
      <div
        style={{
          transform: `translateY(${py}px)`,
          transition: isCollapsing ? `transform ${springTransition}` : 'none',
          willChange: 'transform',
          minHeight: '100vh',
        }}
      >
        {children}
      </div>

      <style>{`
        @keyframes ptr-spin {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
      `}</style>
    </>
  );
}
