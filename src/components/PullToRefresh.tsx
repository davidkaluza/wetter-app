import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
  onRefresh: () => void | Promise<void>;
  children: ReactNode;
}

const THRESHOLD = 72;
const MAX_PULL = 110;

/**
 * Non-passive touch-based pull-to-refresh. Attaches raw DOM listeners because
 * React's synthetic events cannot preventDefault the native iOS/Android
 * "pull overscroll" gesture.
 */
export function PullToRefresh({ onRefresh, children }: Props) {
  const { t } = useTranslation();
  const rootRef = useRef<HTMLDivElement>(null);
  const startY = useRef<number | null>(null);
  const pulling = useRef(false);
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    function atScrollTop(): boolean {
      return (document.scrollingElement?.scrollTop ?? window.scrollY) <= 0;
    }

    function onStart(e: TouchEvent) {
      if (!atScrollTop() || refreshing) return;
      startY.current = e.touches[0]?.clientY ?? null;
      pulling.current = false;
    }

    function onMove(e: TouchEvent) {
      if (startY.current === null) return;
      const y = e.touches[0]?.clientY ?? startY.current;
      const delta = y - startY.current;
      if (delta <= 0) return;
      if (!atScrollTop()) {
        startY.current = null;
        setPull(0);
        pulling.current = false;
        return;
      }
      pulling.current = true;
      e.preventDefault();
      setPull(Math.min(MAX_PULL, delta * 0.5));
    }

    async function onEnd() {
      if (!pulling.current) {
        startY.current = null;
        setPull(0);
        return;
      }
      const triggered = pull >= THRESHOLD;
      pulling.current = false;
      startY.current = null;
      if (triggered) {
        setRefreshing(true);
        setPull(THRESHOLD);
        try {
          await onRefresh();
        } finally {
          setRefreshing(false);
          setPull(0);
        }
      } else {
        setPull(0);
      }
    }

    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: false });
    el.addEventListener('touchend', onEnd);
    el.addEventListener('touchcancel', onEnd);
    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove', onMove);
      el.removeEventListener('touchend', onEnd);
      el.removeEventListener('touchcancel', onEnd);
    };
  }, [onRefresh, pull, refreshing]);

  const progress = Math.min(1, pull / THRESHOLD);

  return (
    <div ref={rootRef} className="relative">
      <div
        aria-hidden={!pull && !refreshing}
        className="absolute inset-x-0 -top-10 z-10 flex items-center justify-center pointer-events-none"
        style={{ transform: `translateY(${pull}px)`, opacity: refreshing ? 1 : progress }}
      >
        <div className="wx-card px-3 py-1 text-xs">
          {refreshing ? t('app.refreshing') : t('app.pullToRefresh')}
        </div>
      </div>
      <div
        style={{
          transform: `translateY(${pull * 0.6}px)`,
          transition: pulling.current ? 'none' : 'transform 220ms ease-out',
        }}
      >
        {children}
      </div>
    </div>
  );
}
