import React, { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { WorldCanvas } from '../../components/three/canvas/WorldCanvas';
import { Navbar } from '../../components/navigation/Navbar';
import { MobileDock } from '../../components/navigation/MobileDock';
import { Footer } from '../../components/layout/Footer';
import { GlobalLoadingOverlay } from '../../components/loaders/GlobalLoadingOverlay';
import { ErrorBoundary } from '../../components/ui/ErrorBoundary';
import { ToastRegion } from '../../components/ui/ToastRegion';
import { CommandPalette } from '../../components/ui/CommandPalette';
import { BookingDrawerModal } from '../../components/booking/BookingDrawerModal';
import { useCommandPalette } from '../../hooks/useCommandPalette';
import { useScrollStore } from '../../store/useScrollStore';
import { useThreeStore } from '../../store/useThreeStore';
import { ThreeSceneMode } from '../../types/travel';

function matchRouteToThreeMode(pathname: string): ThreeSceneMode | null {
  if (pathname === '/') return null;
  if (pathname.startsWith('/flights')) return 'flights';
  if (pathname.startsWith('/trains')) return 'trains';
  if (pathname.startsWith('/hotels')) return 'hotels';
  if (pathname.startsWith('/buses')) return 'buses';
  if (pathname.startsWith('/cabs')) return 'cabs';
  return 'globe';
}

export const MainLayout: React.FC = () => {
  const { pathname } = useLocation();
  const setRouteOverride = useThreeStore((s) => s.setRouteOverride);
  const { isOpen, open, close } = useCommandPalette();
  const [routeLoading, setRouteLoading] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    setRouteOverride(matchRouteToThreeMode(pathname));
    window.scrollTo({ top: 0, behavior: 'auto' });
    setRouteLoading(true);
    const t = window.setTimeout(() => setRouteLoading(false), 380);
    return () => window.clearTimeout(t);
  }, [pathname, setRouteOverride]);

  useEffect(() => {
    const syncTopVisibility = (y: number) => {
      const visible = y > 420;
      setShowBackToTop((prev) => (prev === visible ? prev : visible));
    };
    syncTopVisibility(useScrollStore.getState().scrollY);
    return useScrollStore.subscribe((state) => syncTopVisibility(state.scrollY));
  }, []);

  return (
    <div style={{ minHeight: '100svh', display: 'flex', flexDirection: 'column', position: 'relative', width: '100%' }}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <WorldCanvas />
      <GlobalLoadingOverlay isRouteLoading={routeLoading} />
      <Navbar onOpenCommandPalette={open} isRouteLoading={routeLoading} />
      <main id="main" className="app-main" style={{ flex: '1 0 auto', position: 'relative', zIndex: 2, paddingTop: '84px', width: '100%', minWidth: 0 }}>
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>
      <Footer />
      <MobileDock />
      {showBackToTop && (
        <button
          type="button"
          className="icon-button back-to-top-btn animate-fade"
          aria-label="Back to top"
          title="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <ArrowUp size={18} />
        </button>
      )}
      <BookingDrawerModal />
      <CommandPalette isOpen={isOpen} onClose={close} />
      <ToastRegion />
    </div>
  );
};
