import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  LayoutDashboard,
  MapPin,
  Plane,
  Train,
  Bus,
  Car,
  Building2,
  Utensils,
  Ticket,
  Users,
  ShieldCheck,
  FileText,
  LogOut,
  Menu,
  X,
  DollarSign,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export type AdminTab =
  | 'dashboard'
  | 'destinations'
  | 'flights'
  | 'trains'
  | 'buses'
  | 'cabs'
  | 'hotels'
  | 'restaurants'
  | 'bookings'
  | 'users'
  | 'audit-logs'
  | 'pricing-config'
  | 'payments';

interface AdminLayoutProps {
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  children: React.ReactNode;
}

const navItems: Array<{ key: AdminTab; label: string; Icon: React.ElementType }> = [
  { key: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { key: 'destinations', label: 'Destinations', Icon: MapPin },
  { key: 'flights', label: 'Flights', Icon: Plane },
  { key: 'trains', label: 'Trains', Icon: Train },
  { key: 'buses', label: 'Buses', Icon: Bus },
  { key: 'cabs', label: 'Cabs', Icon: Car },
  { key: 'hotels', label: 'Hotels', Icon: Building2 },
  { key: 'restaurants', label: 'Restaurants', Icon: Utensils },
  { key: 'bookings', label: 'Bookings', Icon: Ticket },
  { key: 'users', label: 'Users', Icon: Users },
  { key: 'pricing-config', label: 'Pricing Config', Icon: DollarSign },
  { key: 'payments', label: 'Payments', Icon: FileText },
  { key: 'audit-logs', label: 'Audit Logs', Icon: ShieldCheck },
];

export const AdminLayout: React.FC<AdminLayoutProps> = ({ activeTab, onTabChange, children }) => {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
  };

  return (
    <div className="admin-shell">
      {/* Sidebar */}
      <aside className={`glass-panel admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div style={{ marginBottom: '18px', paddingBottom: '14px', borderBottom: '1px solid var(--line)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
              <ShieldCheck size={22} color="var(--coral)" />
              <span style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--serif)' }}>
                Admin Console
              </span>
            </div>
            <p className="muted" style={{ fontSize: '12px', margin: 0, wordBreak: 'break-all' }}>
              {user?.email}
            </p>
          </div>
          <button
            type="button"
            className="icon-button admin-sidebar-close"
            aria-label="Close admin menu"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={16} />
          </button>
        </div>

        <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px', overflowY: 'auto' }}>
          {navItems.map(({ key, label, Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                onTabChange(key);
                setSidebarOpen(false);
              }}
              className={activeTab === key ? 'button button-coral' : 'button button-quiet'}
              style={{
                width: '100%',
                minHeight: '40px',
                justifyContent: 'flex-start',
                gap: '12px',
                padding: '8px 14px',
                borderRadius: '10px',
                fontSize: '13.5px',
                textAlign: 'left',
              }}
            >
              <Icon size={17} />
              {label}
            </button>
          ))}
        </nav>

        <div style={{ paddingTop: '14px', marginTop: '12px', borderTop: '1px solid var(--line)', display: 'grid', gap: '8px' }}>
          <Link
            to="/dashboard"
            className="button button-quiet"
            style={{
              width: '100%',
              minHeight: '40px',
              justifyContent: 'flex-start',
              gap: '10px',
              padding: '8px 14px',
              borderRadius: '10px',
              fontSize: '13.5px',
            }}
          >
            <ArrowLeft size={16} />
            Traveler Dashboard
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="button button-quiet"
            style={{
              width: '100%',
              minHeight: '40px',
              justifyContent: 'flex-start',
              gap: '12px',
              padding: '8px 14px',
              borderRadius: '10px',
              fontSize: '13.5px',
              color: 'var(--danger-text)',
            }}
          >
            <LogOut size={17} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="admin-main">
        <div className="admin-mobile-bar">
          <button
            type="button"
            className="button button-quiet"
            onClick={() => setSidebarOpen((prev) => !prev)}
            style={{ minHeight: '40px', padding: '0 14px', borderRadius: '10px', fontSize: '13.5px' }}
          >
            {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            {sidebarOpen ? 'Close Console Menu' : 'Admin Sections'}
          </button>
        </div>
        {children}
      </div>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="admin-mobile-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <style>{`
        .admin-shell {
          width: min(1380px, calc(100% - 32px));
          margin: 24px auto 48px;
          display: grid;
          grid-template-columns: 260px minmax(0, 1fr);
          gap: 20px;
          align-items: start;
        }
        .admin-sidebar {
          position: sticky;
          top: 96px;
          max-height: calc(100svh - 116px);
          padding: 18px 14px;
          display: flex;
          flex-direction: column;
          background: var(--glass-heavy);
        }
        .admin-sidebar-close {
          display: none;
        }
        .admin-main {
          min-width: 0;
        }
        .admin-mobile-bar {
          display: none;
          margin-bottom: 14px;
        }
        .admin-mobile-backdrop {
          display: none;
        }
        @media (max-width: 900px) {
          .admin-shell {
            width: calc(100% - 24px);
            grid-template-columns: 1fr;
          }
          .admin-mobile-bar {
            display: flex;
          }
          .admin-sidebar {
            display: none;
            position: fixed;
            top: 84px;
            left: 12px;
            bottom: 12px;
            width: min(290px, calc(100vw - 24px));
            max-height: none;
            z-index: 80;
          }
          .admin-sidebar.open {
            display: flex;
          }
          .admin-sidebar-close {
            display: inline-grid;
          }
          .admin-mobile-backdrop {
            display: block;
            position: fixed;
            inset: 0;
            background: rgba(0, 0, 0, 0.5);
            z-index: 75;
          }
        }
      `}</style>
    </div>
  );
};
