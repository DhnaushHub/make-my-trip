import React, { useEffect } from 'react';
import { useLoadingStore } from '../../store/useLoadingStore';

export const GlobalLoadingOverlay: React.FC<{ isRouteLoading?: boolean }> = ({ isRouteLoading = false }) => {
  const activeCount = useLoadingStore((s) => s.activeCount);
  const initialBootDone = useLoadingStore((s) => s.initialBootDone);
  const markBootDone = useLoadingStore((s) => s.markBootDone);

  useEffect(() => {
    if (initialBootDone) return;
    const t = window.setTimeout(() => markBootDone(), 520);
    return () => window.clearTimeout(t);
  }, [initialBootDone, markBootDone]);

  const busy = isRouteLoading || activeCount > 0;

  return (
    <>
      {/* Non-blocking top progress line */}
      {busy && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            height: '3px',
            zIndex: 999,
            background: 'rgba(138, 216, 230, 0.16)',
            overflow: 'hidden',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              width: '38%',
              height: '100%',
              background: 'linear-gradient(90deg, var(--accent-text), var(--coral))',
              animation: 'railGlide 1.15s infinite ease-in-out',
            }}
          />
        </div>
      )}

      {/* Brief animated boot curtain on initial launch, strictly bounded to < 600ms */}
      {!initialBootDone && (
        <div
          role="status"
          aria-label="Initializing travel platform"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 990,
            display: 'grid',
            placeItems: 'center',
            background: 'var(--page-background)',
            pointerEvents: 'none',
            animation: 'fadeIn 0.25s ease forwards',
          }}
        >
          <div style={{ textAlign: 'center', display: 'grid', gap: '12px', justifyItems: 'center' }}>
            <span
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, var(--coral), #ff7c52)',
                display: 'grid',
                placeItems: 'center',
                color: '#fff',
                fontWeight: 800,
                boxShadow: '0 14px 30px rgba(244, 78, 43, 0.35)',
              }}
            >
              M
            </span>
            <strong style={{ fontFamily: 'var(--serif)', fontSize: '20px', color: 'var(--cloud)' }}>
              MakeMyTrip Studio
            </strong>
            <span style={{ color: 'var(--silver)', fontSize: '13px' }}>Preparing coastal wave engine &amp; bookings...</span>
          </div>
        </div>
      )}
    </>
  );
};
