import { useEffect, useState } from 'react';

interface ScrollProgressState {
  scrollY: number;
  progress: number;
}

/**
 * Tracks vertical scroll offset and 0–100% page scroll progress
 * using passive listeners and requestAnimationFrame throttling.
 */
export function useScrollProgress(): ScrollProgressState {
  const [state, setState] = useState<ScrollProgressState>({ scrollY: 0, progress: 0 });

  useEffect(() => {
    let rafId: number | null = null;

    const update = () => {
      rafId = null;
      const y = window.scrollY || window.pageYOffset || 0;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (y / docHeight) * 100)) : 0;

      setState((prev) => {
        if (Math.abs(prev.scrollY - y) < 1 && Math.abs(prev.progress - pct) < 0.25) {
          return prev;
        }
        return { scrollY: y, progress: pct };
      });
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return state;
}
