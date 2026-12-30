import React from 'react';
import { NavLink } from 'react-router-dom';
import { Compass, Home, Plane, Ticket, Train } from 'lucide-react';

export const MobileDock: React.FC = () => (
  <nav
    aria-label="Quick mobile navigation"
    className="mobile-dock-bar"
    style={{
      position: 'fixed',
      zIndex: 35,
      right: '12px',
      bottom: 'max(10px, env(safe-area-inset-bottom))',
      left: '12px',
      display: 'none',
      justifyContent: 'space-around',
      padding: '9px 6px',
      border: '1px solid var(--line)',
      borderRadius: '18px',
      background: 'var(--glass-heavy)',
      backdropFilter: 'blur(20px)',
      boxShadow: '0 12px 36px rgba(34,57,63,0.14)',
      width: 'calc(100% - 24px)',
      maxWidth: '100%',
      boxSizing: 'border-box',
      color: 'var(--silver)',
    }}
  >
    <NavLink to="/" end style={{ display: 'grid', justifyItems: 'center', fontSize: '11px', gap: '3px' }}>
      <Home size={17} /> <span>Home</span>
    </NavLink>
    <NavLink to="/explore" style={{ display: 'grid', justifyItems: 'center', fontSize: '11px', gap: '3px' }}>
      <Compass size={17} /> <span>Explore</span>
    </NavLink>
    <NavLink to="/flights" style={{ display: 'grid', justifyItems: 'center', fontSize: '11px', gap: '3px' }}>
      <Plane size={17} /> <span>Flights</span>
    </NavLink>
    <NavLink to="/trains" style={{ display: 'grid', justifyItems: 'center', fontSize: '11px', gap: '3px' }}>
      <Train size={17} /> <span>Rail</span>
    </NavLink>
    <NavLink to="/bookings" style={{ display: 'grid', justifyItems: 'center', fontSize: '11px', gap: '3px' }}>
      <Ticket size={17} /> <span>Bookings</span>
    </NavLink>
    <style>{`
      @media (max-width: 768px) {
        .mobile-dock-bar { display: flex !important; }
        .mobile-dock-bar a.active { color: var(--coral); font-weight: 700; }
      }
    `}</style>
  </nav>
);
