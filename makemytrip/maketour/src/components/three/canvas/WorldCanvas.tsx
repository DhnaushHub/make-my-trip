import React, { useEffect, useRef, useState } from 'react';
import { ScrollStageScene } from '../scenes/ScrollStageScene';
import { useScrollStore } from '../../../store/useScrollStore';
import { useThreeStore } from '../../../store/useThreeStore';
import { useReducedMotion } from '../../../hooks/useReducedMotion';
import { ThreeSceneMode } from '../../../types/travel';

const MODE_BACKDROPS: Record<ThreeSceneMode, { overlay: string }> = {
  hero: { overlay: 'linear-gradient(125deg, var(--world-overlay-start) 12%, var(--world-overlay-middle) 55%, rgba(244,78,43,0.08) 100%)' },
  flights: { overlay: 'linear-gradient(120deg, var(--world-overlay-start) 15%, var(--world-overlay-middle) 60%, rgba(138,216,230,0.12) 100%)' },
  trains: { overlay: 'linear-gradient(120deg, var(--world-overlay-start) 15%, var(--world-overlay-middle) 65%, rgba(244,78,43,0.10) 100%)' },
  hotels: { overlay: 'linear-gradient(120deg, var(--world-overlay-start) 18%, var(--world-overlay-middle) 65%, rgba(255,201,120,0.12) 100%)' },
  buses: { overlay: 'linear-gradient(120deg, var(--world-overlay-start) 18%, var(--world-overlay-middle) 65%, rgba(95,227,176,0.10) 100%)' },
  cabs: { overlay: 'linear-gradient(120deg, var(--world-overlay-start) 18%, var(--world-overlay-middle) 65%, rgba(244,78,43,0.12) 100%)' },
  globe: { overlay: 'linear-gradient(120deg, var(--world-overlay-start) 15%, var(--world-overlay-middle) 65%, rgba(138,216,230,0.12) 100%)' },
};

function resolveModeFromScroll(progress: number, routeOverride: ThreeSceneMode | null): ThreeSceneMode {
  if (routeOverride) return routeOverride;
  if (progress < 0.16) return 'hero';
  if (progress < 0.32) return 'flights';
  if (progress < 0.48) return 'trains';
  if (progress < 0.64) return 'globe';
  if (progress < 0.8) return 'hotels';
  if (progress < 0.9) return 'buses';
  return 'cabs';
}

export const WorldCanvas: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const bgParallaxRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();
  const sceneMode = useThreeStore((s) => s.sceneMode);
  const [activeBackdrop, setActiveBackdrop] = useState<ThreeSceneMode>('hero');

  useEffect(() => {
    setActiveBackdrop(sceneMode);
  }, [sceneMode]);

  // GPU-only translate3d parallax on scroll — zero React re-renders per scroll frame
  useEffect(() => {
    if (reducedMotion) return;
    return useScrollStore.subscribe((state) => {
      if (bgParallaxRef.current) {
        const offsetY = -(state.progress * 48);
        bgParallaxRef.current.style.transform = `translate3d(0, ${offsetY.toFixed(1)}px, 0) scale(1.08)`;
      }
    });
  }, [reducedMotion]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let stage: ScrollStageScene | null = null;
    try {
      stage = new ScrollStageScene(container);
      stage.start(() => {
        const progress = useScrollStore.getState().progress;
        const { routeOverride, sceneMode: current, setSceneMode } = useThreeStore.getState();
        const computedMode = resolveModeFromScroll(progress, routeOverride);
        if (computedMode !== current) {
          setSceneMode(computedMode);
        }
        return {
          progress,
          mode: computedMode,
          reducedMotion,
        };
      });

      const onResize = () => {
        if (stage) stage.resize(window.innerWidth, window.innerHeight);
      };
      window.addEventListener('resize', onResize, { passive: true });
      return () => {
        window.removeEventListener('resize', onResize);
        stage?.dispose();
      };
    } catch {
      return undefined;
    }
  }, [reducedMotion]);

  const backdrop = MODE_BACKDROPS[activeBackdrop] || MODE_BACKDROPS.hero;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
        transform: 'translateZ(0)',
      }}
    >
      {/* Pure GPU-composited travel background image layer */}
      <div
        ref={bgParallaxRef}
        style={{
          position: 'absolute',
          inset: '-6%',
          background: 'var(--world-background)',
          opacity: 0.78,
          transform: 'translate3d(0, 0, 0) scale(1.08)',
          transition: 'background-image 0.6s ease',
          willChange: 'transform',
        }}
      />

      {/* Lightweight dot pattern + color gradient overlay */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `${backdrop.overlay}, radial-gradient(rgba(138, 216, 230, 0.12) 1px, transparent 1px)`,
          backgroundSize: '100% 100%, 26px 26px',
        }}
      />

      {/* Three.js WebGL shader wave + particle stage */}
      <div
        ref={containerRef}
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.88,
        }}
      />
    </div>
  );
};
