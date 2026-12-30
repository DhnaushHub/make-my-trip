import { useEffect } from 'react';
import { useScrollStore } from '../store/useScrollStore';

/**
 * Tracks scroll position with a single passive listener + requestAnimationFrame
 * without forcing consumers to re-render on every pixel when they subscribe selectively.
 */
export function useScrollProgress() {
  const setScroll = useScrollStore((s) => s.setScroll);

  useEffect(() => {
    let lastY = window.scrollY;
    let lastPct = -1;
    let ticking = false;

    const update = () => {
      ticking = false;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;

      // Skip redundant store writes if nothing changed meaningfully
      if (Math.abs(pct - lastPct) < 0.0005 && y === lastY) return;

      const dir = y >= lastY ? 'down' : 'up';
      lastY = y;
      lastPct = pct;
      setScroll(y, pct, dir);
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [setScroll]);
}
