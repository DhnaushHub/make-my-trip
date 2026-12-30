import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface Scroll3DFrameProps {
  children: React.ReactNode;
  className?: string;
}

// Shared batched read/write scroll coordinator to prevent layout thrashing
const activeFrames = new Set<HTMLElement>();
let listenerAttached = false;
let rafPending = false;

function scheduleBatchUpdate() {
  if (rafPending) return;
  rafPending = true;
  window.requestAnimationFrame(() => {
    rafPending = false;
    if (window.innerWidth <= 768) {
      activeFrames.forEach((el) => {
        el.style.transform = '';
      });
      return;
    }
    const vh = window.innerHeight || 800;
    const reads: Array<{ el: HTMLElement; offset: number }> = [];

    // Phase 1: batch all DOM geometry reads together
    activeFrames.forEach((el) => {
      const rect = el.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      const offset = Math.max(-1, Math.min(1, (center - vh / 2) / vh));
      reads.push({ el, offset });
    });

    // Phase 2: batch all GPU transform writes together (gentle depth without text blur)
    reads.forEach(({ el, offset }) => {
      const ty = offset * 8;
      const rx = offset * 1.1;
      el.style.transform = `perspective(1200px) translate3d(0, ${ty.toFixed(1)}px, 0) rotateX(${rx.toFixed(2)}deg)`;
    });
  });
}

function registerFrame(el: HTMLElement) {
  activeFrames.add(el);
  if (!listenerAttached) {
    listenerAttached = true;
    window.addEventListener('scroll', scheduleBatchUpdate, { passive: true });
    window.addEventListener('resize', scheduleBatchUpdate, { passive: true });
  }
  scheduleBatchUpdate();
}

function unregisterFrame(el: HTMLElement) {
  activeFrames.delete(el);
  el.style.transform = '';
  if (activeFrames.size === 0 && listenerAttached) {
    listenerAttached = false;
    window.removeEventListener('scroll', scheduleBatchUpdate);
    window.removeEventListener('resize', scheduleBatchUpdate);
  }
}

/**
 * Applies smooth, batched GPU-only 3D scroll-depth motion only while visible in viewport.
 */
export const Scroll3DFrame: React.FC<Scroll3DFrameProps> = ({ children, className = '' }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;

    if (!('IntersectionObserver' in window)) {
      registerFrame(el);
      return () => unregisterFrame(el);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) registerFrame(el);
          else unregisterFrame(el);
        });
      },
      { rootMargin: '140px 0px' }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      unregisterFrame(el);
    };
  }, [reduced]);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        transform: reduced ? 'none' : 'perspective(1200px) translate3d(0, 0, 0) rotateX(0deg)',
        willChange: reduced ? 'auto' : 'transform',
      }}
    >
      {children}
    </div>
  );
};
