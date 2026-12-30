import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  BusFront,
  CarFront,
  CheckCheck,
  ChevronDown,
  Compass,
  Heart,
  History,
  Home,
  Hotel,
  LogOut,
  Mail,
  Menu,
  Moon,
  Plane,
  Search,
  Settings,
  Shield,
  Sun,
  Ticket,
  TrainFront,
  User,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react';
import brandLogo from '../../assets/logos/skyluxe-logo.png';
import { useAuth } from '../../context/AuthContext';
import { useBooking } from '../../context/BookingContext';
import { useTheme } from '../../context/ThemeContext';
import { useScrollProgress } from '../../hooks/useScrollProgress';
import { useScrollStore } from '../../store/useScrollStore';
import { useWishlistStore } from '../../store/useWishlistStore';
import { useWallet } from '../../hooks/useWallet';

interface NavbarProps {
  onOpenCommandPalette: () => void;
  isRouteLoading?: boolean;
}

const NAV_LINKS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/explore', label: 'Explore', icon: Compass },
  { to: '/flights', label: 'Flights', icon: Plane },
  { to: '/trains', label: 'Trains', icon: TrainFront },
  { to: '/buses', label: 'Buses', icon: BusFront },
  { to: '/cabs', label: 'Cabs', icon: CarFront },
  { to: '/hotels', label: 'Hotels', icon: Hotel },
  { to: '/restaurants', label: 'Dining', icon: UtensilsCrossed },
  { to: '/bookings', label: 'My Bookings', icon: Ticket },
];

export const Navbar: React.FC<NavbarProps> = ({
  onOpenCommandPalette,
  isRouteLoading = false,
}) => {
  useScrollProgress();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [scrolled, setScrolled] = useState(() => (typeof window !== 'undefined' ? window.scrollY > 24 : false));
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);

  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { notifications, unreadCount, notify, markRead, markAllRead } = useBooking();
  const { theme, cycleTheme } = useTheme();
  const wishlistCount = useWishlistStore((s) => s.items.length);
  const { walletSummary } = useWallet();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    const syncBar = (progress: number, y: number) => {
      const nextScrolled = y > 24;
      setScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));
      if (progressBarRef.current && !isRouteLoading) {
        progressBarRef.current.style.transform = `scaleX(${Math.max(0, Math.min(1, progress))})`;
      }
    };

    const initial = useScrollStore.getState();
    syncBar(initial.progress, initial.scrollY);

    return useScrollStore.subscribe((state) => {
      syncBar(state.progress, state.scrollY);
    });
  }, [isRouteLoading]);

  useEffect(() => {
    setMobileOpen(false);
    setBellOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        setBellOpen(false);
        setAccountOpen(false);
      }
    };
    const onClickOutside = (event: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setMobileOpen(false);
        setBellOpen(false);
        setAccountOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const handleLogout = async () => {
    setBellOpen(false);
    setAccountOpen(false);
    setMobileOpen(false);
    await logout();
    notify('You have successfully logged out.', 'info');
    navigate('/');
  };

  const recentNotifications = notifications.slice(0, 6);

  return (
    <header
      ref={headerRef}
      style={{
        position: 'fixed',
        zIndex: 40,
        inset: '0 0 auto',
        padding: scrolled ? '8px 0' : '14px 0',
        transition: 'padding 0.22s ease-out',
      }}
    >
      <div
        className="site-nav-container"
        style={{
          width: 'min(1380px, calc(100% - 28px))',
          minHeight: '64px',
          margin: '0 auto',
          padding: '0 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          border: '1px solid var(--nav-border)',
          borderRadius: '20px',
          background: 'var(--nav-background)',
          backdropFilter: 'blur(14px)',
          boxShadow: scrolled ? 'var(--nav-shadow)' : 'none',
          transition: 'background 0.22s ease-out, border-color 0.22s ease-out',
          position: 'relative',
          overflow: 'visible',
        }}
      >
        <Link
          to="/"
          className="site-nav-brand"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}
        >
          <span
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '13px',
              background: 'rgba(255, 255, 255, 0.96)',
              padding: '3px',
              display: 'grid',
              placeItems: 'center',
              boxShadow: '0 6px 16px rgba(244, 78, 43, 0.22)',
            }}
          >
            <img
              src={brandLogo}
              alt="MakeMyTrip Logo"
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          </span>
          <span className="site-nav-wordmark-wrap">
            <span
              className="site-nav-wordmark"
              style={{ display: 'block', fontFamily: 'var(--serif)', fontSize: '17px', fontWeight: 800, letterSpacing: '0.11em', color: 'var(--nav-text)' }}
            >
              MakeMyTrip
            </span>
            <span
              className="site-nav-tagline"
              style={{ display: 'block', fontSize: '10px', fontWeight: 700, color: 'var(--accent-text)', letterSpacing: '0.1em' }}
            >
              TRAVEL, YOUR WAY
            </span>
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
          }}
          className="desktop-nav"
        >
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              style={({ isActive }) => ({
                fontSize: '13.5px',
                color: isActive ? 'var(--coral)' : 'var(--nav-text)',
                fontWeight: isActive ? 700 : 500,
                borderBottom: isActive ? '2px solid var(--coral)' : '2px solid transparent',
                paddingBottom: '3px',
                whiteSpace: 'nowrap',
                transition: 'color 0.2s ease, border-color 0.2s ease',
              })}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="site-nav-actions" style={{ display: 'flex', alignItems: 'center', gap: '8px', position: 'relative' }}>
          <button
            type="button"
            className="icon-button nav-search-button"
            onClick={onOpenCommandPalette}
            title="Quick Destination & Search Palette (Ctrl+K)"
            aria-label="Open quick place search"
          >
            <Search size={16} />
          </button>

          <button
            type="button"
            className="icon-button nav-theme-button"
            onClick={cycleTheme}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
          >
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>

          <Link
            to="/wishlist"
            className="icon-button nav-wishlist-link"
            title="Saved places"
            aria-label={`Saved places (${wishlistCount})`}
            style={{ position: 'relative' }}
          >
            <Heart size={16} />
            {wishlistCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '-2px',
                  right: '-2px',
                  minWidth: '17px',
                  height: '17px',
                  borderRadius: '999px',
                  background: 'var(--coral)',
                  color: '#ffffff',
                  fontSize: '10px',
                  fontWeight: 700,
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                {wishlistCount}
              </span>
            )}
          </Link>

          {isAuthenticated && (
            <div style={{ position: 'relative' }} className="nav-bell-wrap">
              <button
                type="button"
                className="icon-button"
                aria-label={`Notifications (${unreadCount} unread)`}
                aria-expanded={bellOpen}
                onClick={() => {
                  setBellOpen((prev) => !prev);
                  setAccountOpen(false);
                }}
                style={{ position: 'relative' }}
              >
                <Bell size={16} />
                {unreadCount > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '-2px',
                      right: '-2px',
                      minWidth: '18px',
                      height: '18px',
                      padding: '0 4px',
                      borderRadius: '999px',
                      background: 'var(--coral)',
                      color: '#ffffff',
                      fontSize: '10px',
                      fontWeight: 700,
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div
                  role="dialog"
                  aria-label="Recent notifications"
                  className="glass-panel animate-rise"
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 12px)',
                    right: 0,
                    width: 'min(90vw, 360px)',
                    padding: '14px',
                    background: 'var(--glass-heavy)',
                    zIndex: 60,
                    display: 'grid',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: '14px', color: 'var(--cloud)' }}>
                      Notifications {unreadCount > 0 ? `(${unreadCount} unread)` : ''}
                    </strong>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => void markAllRead()}
                        style={{
                          border: 0,
                          background: 'transparent',
                          color: 'var(--accent-text)',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <CheckCheck size={13} /> Mark all read
                      </button>
                    )}
                  </div>

                  {recentNotifications.length === 0 ? (
                    <p className="muted" style={{ margin: '8px 0', fontSize: '13px' }}>
                      No account notifications yet.
                    </p>
                  ) : (
                    <div style={{ display: 'grid', gap: '8px', maxHeight: '280px', overflowY: 'auto' }}>
                      {recentNotifications.map((item) => (
                        <div
                          key={item.id}
                          style={{
                            padding: '10px',
                            borderRadius: '12px',
                            border: item.read ? '1px solid var(--line)' : '1px solid var(--line-strong)',
                            background: item.read ? 'var(--surface-soft)' : 'var(--surface-elevated)',
                            display: 'grid',
                            gap: '4px',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'start' }}>
                            <strong style={{ fontSize: '12.5px', color: 'var(--cloud)' }}>{item.title}</strong>
                            {!item.read && (
                              <button
                                type="button"
                                onClick={() => void markRead(item.id)}
                                style={{
                                  border: 0,
                                  background: 'var(--accent-soft)',
                                  color: 'var(--accent-text)',
                                  borderRadius: '6px',
                                  padding: '2px 7px',
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  flexShrink: 0,
                                }}
                              >
                                Read
                              </button>
                            )}
                          </div>
                          <span style={{ fontSize: '12px', color: 'var(--silver)' }}>{item.message}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <Link
                    to="/notifications"
                    onClick={() => setBellOpen(false)}
                    className="button button-quiet"
                    style={{ minHeight: '36px', fontSize: '12.5px', width: '100%' }}
                  >
                    Open full notification center
                  </Link>
                </div>
              )}
            </div>
          )}

          {isAuthenticated ? (
            <div style={{ position: 'relative' }} className="nav-account-wrap">
              <button
                type="button"
                className="button button-quiet nav-account-link"
                aria-expanded={accountOpen}
                aria-label="Account navigation menu"
                onClick={() => {
                  setAccountOpen((prev) => !prev);
                  setBellOpen(false);
                }}
                style={{ minHeight: '40px', padding: '0 12px', fontSize: '13.5px', gap: '7px' }}
              >
                {isAdmin ? <Shield size={15} color="var(--coral)" /> : <User size={15} />}
                <span>{user?.name?.split(' ')[0] || 'Account'}</span>
                <ChevronDown size={14} />
              </button>

              {accountOpen && (
                <div
                  role="menu"
                  aria-label="Account menu"
                  className="glass-panel animate-rise"
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 12px)',
                    right: 0,
                    width: '250px',
                    padding: '12px',
                    background: 'var(--glass-heavy)',
                    zIndex: 60,
                    display: 'grid',
                    gap: '4px',
                  }}
                >
                  <div style={{ padding: '6px 8px 10px', borderBottom: '1px solid var(--line)', marginBottom: '4px' }}>
                    <strong style={{ display: 'block', fontSize: '14px', color: 'var(--cloud)' }}>
                      {user?.name || 'Traveler'}
                    </strong>
                    <span style={{ display: 'block', fontSize: '12px', color: 'var(--silver)', wordBreak: 'break-word' }}>
                      {user?.email}
                    </span>
                    {walletSummary && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px', padding: '4px 8px', background: 'var(--accent-soft)', borderRadius: '8px' }}>
                        <Wallet size={14} style={{ color: 'var(--accent-text)' }} />
                        <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--accent-text)' }}>
                          ₹{walletSummary.balanceInRupees.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                        <span style={{ fontSize: '10px', color: 'var(--silver)' }}>DEMO</span>
                      </div>
                    )}
                    <span className="pill-badge" style={{ marginTop: '6px', padding: '3px 8px', fontSize: '10px' }}>
                      {isAdmin ? 'ADMIN ACCESS' : 'TRAVELER'}
                    </span>
                  </div>

                  <Link className="nav-dropdown-item" to="/dashboard" onClick={() => setAccountOpen(false)}>
                    <User size={15} /> Profile &amp; Verification
                  </Link>
                  <Link className="nav-dropdown-item" to="/bookings" onClick={() => setAccountOpen(false)}>
                    <Ticket size={15} /> My Bookings
                  </Link>
                  <Link className="nav-dropdown-item" to="/wallet" onClick={() => setAccountOpen(false)}>
                    <Wallet size={15} /> Demo Wallet
                  </Link>
                  <Link className="nav-dropdown-item" to="/search-history" onClick={() => setAccountOpen(false)}>
                    <History size={15} /> Search History
                  </Link>
                  <Link className="nav-dropdown-item" to="/notifications" onClick={() => setAccountOpen(false)}>
                    <Bell size={15} /> Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
                  </Link>
                  <Link className="nav-dropdown-item" to="/settings" onClick={() => setAccountOpen(false)}>
                    <Settings size={15} /> Settings &amp; Theme
                  </Link>
                  <Link className="nav-dropdown-item" to="/contact" onClick={() => setAccountOpen(false)}>
                    <Mail size={15} /> Contact &amp; Support
                  </Link>
                  {isAdmin && (
                    <Link
                      className="nav-dropdown-item"
                      to="/admin"
                      onClick={() => setAccountOpen(false)}
                      style={{ color: 'var(--coral)', fontWeight: 700 }}
                    >
                      <Shield size={15} /> Admin Dashboard
                    </Link>
                  )}
                  <button
                    type="button"
                    className="nav-dropdown-item"
                    onClick={handleLogout}
                    style={{ width: '100%', border: 0, cursor: 'pointer', color: 'var(--danger-text)', marginTop: '4px' }}
                  >
                    <LogOut size={15} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }} className="nav-auth-group">
              <Link
                to="/auth/login"
                className="button button-quiet nav-auth-link"
                style={{ minHeight: '38px', padding: '0 13px', fontSize: '13px' }}
              >
                Sign in
              </Link>
              <Link
                to="/auth/signup"
                className="button button-coral nav-auth-link"
                style={{ minHeight: '38px', padding: '0 14px', fontSize: '13px' }}
              >
                Sign Up
              </Link>
            </div>
          )}

          <button
            type="button"
            className="icon-button mobile-menu-btn"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close mobile menu' : 'Open mobile menu'}
            aria-expanded={mobileOpen}
            aria-controls="premium-mobile-menu"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        {/* GPU-composited scroll progress bar inside rounded bottom edge */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '16px',
            right: '16px',
            bottom: 0,
            height: '2.5px',
            overflow: 'hidden',
            borderRadius: '999px',
            pointerEvents: 'none',
          }}
        >
          <div
            ref={progressBarRef}
            style={{
              height: '100%',
              width: '100%',
              transformOrigin: 'left center',
              transform: isRouteLoading ? 'scaleX(1)' : 'scaleX(0)',
              background: 'linear-gradient(90deg, var(--accent-text), var(--coral))',
              backgroundSize: '200% 100%',
              animation: isRouteLoading ? 'shimmerSweep 0.9s linear infinite' : 'none',
              willChange: 'transform',
            }}
          />
        </div>
      </div>

      {mobileOpen && (
        <div
          id="premium-mobile-menu"
          className="glass-panel premium-mobile-menu animate-rise"
          style={{
            width: 'calc(100% - 28px)',
            margin: '10px auto 0',
            padding: '14px',
            display: 'grid',
            gap: '8px',
            background: 'var(--glass-heavy)',
            maxHeight: 'calc(100svh - 110px)',
            overflowY: 'auto',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {NAV_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className="premium-mobile-link"
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
          <button
            type="button"
            className="premium-mobile-link premium-mobile-action"
            onClick={() => {
              setMobileOpen(false);
              onOpenCommandPalette();
            }}
          >
            <Search size={17} /> <span>Quick Place Search</span>
          </button>
          <Link className="premium-mobile-link" to="/wishlist" onClick={() => setMobileOpen(false)}>
            <Heart size={17} /> <span>Saved Wishlist {wishlistCount > 0 ? `(${wishlistCount})` : ''}</span>
          </Link>
          <Link className="premium-mobile-link" to="/map" onClick={() => setMobileOpen(false)}>
            <Compass size={17} /> <span>Interactive Map</span>
          </Link>
          {isAuthenticated ? (
            <>
              <Link className="premium-mobile-link" to="/dashboard" onClick={() => setMobileOpen(false)}>
                <User size={17} /> <span>{user?.name || 'Profile'}</span>
              </Link>
              <Link className="premium-mobile-link" to="/wallet" onClick={() => setMobileOpen(false)}>
                <Wallet size={17} /> <span>Demo Wallet</span>
              </Link>
              <Link className="premium-mobile-link" to="/search-history" onClick={() => setMobileOpen(false)}>
                <History size={17} /> <span>Search History</span>
              </Link>
              <Link className="premium-mobile-link" to="/notifications" onClick={() => setMobileOpen(false)}>
                <Bell size={17} /> <span>Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}</span>
              </Link>
              <Link className="premium-mobile-link" to="/settings" onClick={() => setMobileOpen(false)}>
                <Settings size={17} /> <span>Settings</span>
              </Link>
              {isAdmin && (
                <Link className="premium-mobile-link" to="/admin" onClick={() => setMobileOpen(false)}>
                  <Shield size={17} color="var(--coral)" /> <span>Admin Dashboard</span>
                </Link>
              )}
              <button type="button" className="premium-mobile-link premium-mobile-action" onClick={handleLogout}>
                <LogOut size={17} /> <span>Logout</span>
              </button>
            </>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <Link className="premium-mobile-link" to="/auth/login" onClick={() => setMobileOpen(false)}>
                <User size={17} /> <span>Sign in</span>
              </Link>
              <Link className="premium-mobile-link" to="/auth/signup" onClick={() => setMobileOpen(false)}>
                <User size={17} /> <span>Sign Up</span>
              </Link>
            </div>
          )}
          <Link className="premium-mobile-link" to="/contact" onClick={() => setMobileOpen(false)}>
            <Mail size={17} /> <span>Contact &amp; Support</span>
          </Link>
        </div>
      )}

      <style>{`
        .mobile-menu-btn { display: none; }
        .premium-mobile-menu { max-height: calc(100svh - 110px); overflow-y: auto; border-radius: 18px; -webkit-overflow-scrolling: touch; }
        .premium-mobile-link { display: flex; align-items: center; gap: 10px; min-height: 44px; padding: 10px 12px; border: 1px solid transparent; border-radius: 10px; background: var(--control-background); color: var(--cloud); }
        .premium-mobile-link.active { border-color: var(--line-strong); color: var(--coral); background: var(--button-quiet-background); }
        .premium-mobile-action { width: 100%; cursor: pointer; text-align: left; }
        .nav-dropdown-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 9px 10px;
          border-radius: 10px;
          font-size: 13.5px;
          color: var(--cloud);
          background: transparent;
          transition: background 0.16s ease, color 0.16s ease;
        }
        .nav-dropdown-item:hover {
          background: var(--accent-soft);
          color: var(--accent-text);
        }
        @media (max-width: 1260px) {
          .desktop-nav { display: none !important; }
          .mobile-menu-btn { display: inline-grid !important; }
        }
        @media (max-width: 1260px) and (min-width: 560px) {
          .nav-wishlist-link { display: none; }
        }
        @media (max-width: 559px) {
          .site-nav-container { min-height: 58px !important; padding: 0 12px !important; gap: 8px !important; }
          .site-nav-brand { gap: 8px !important; }
          .site-nav-actions { flex-shrink: 0; gap: 4px !important; }
          .nav-search-button, .nav-wishlist-link, .nav-account-wrap, .nav-auth-group { display: none !important; }
          .site-nav-actions .icon-button { width: 38px; height: 38px; }
        }
        @media (max-width: 380px) {
          .site-nav-container { padding: 0 8px !important; gap: 4px !important; }
          .site-nav-brand > span:first-child { width: 36px !important; height: 36px !important; border-radius: 11px !important; }
          .site-nav-wordmark { font-size: 14px !important; letter-spacing: 0.06em !important; }
          .site-nav-tagline { display: none !important; }
        }
        @media (max-width: 768px) {
          header {
            width: 100% !important;
            max-width: 100vw !important;
            overflow: visible !important;
          }
          .site-nav-container {
            width: calc(100% - 24px) !important;
            max-width: 100% !important;
          }
        }
      `}</style>
    </header>
  );
};
