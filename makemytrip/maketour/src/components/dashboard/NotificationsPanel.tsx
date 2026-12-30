import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Bell, CheckCheck, RefreshCw } from 'lucide-react';
import { useBooking } from '../../context/BookingContext';

type NotificationFilter = 'all' | 'unread' | 'wallet' | 'booking';

interface NotificationsPanelProps {
  /** Optional max items to display (defaults to showing all notifications). */
  limit?: number;
}

const FILTER_OPTIONS: Array<{ key: NotificationFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'wallet', label: 'Wallet' },
  { key: 'booking', label: 'Bookings' },
];

export const NotificationsPanel: React.FC<NotificationsPanelProps> = ({ limit }) => {
  const {
    notifications,
    notificationsLoading,
    notificationsError,
    unreadCount,
    markRead,
    markAllRead,
    refreshNotifications,
  } = useBooking();
  const [filter, setFilter] = useState<NotificationFilter>('all');

  useEffect(() => {
    void refreshNotifications();
  }, [refreshNotifications]);

  const filtered = useMemo(() => {
    const items = notifications.filter((n) => {
      const kind = (n.type || '').toUpperCase();
      if (filter === 'unread') return !n.read;
      if (filter === 'wallet') return kind.includes('WALLET') || /wallet|bonus|refund/i.test(`${n.title} ${n.message}`);
      if (filter === 'booking') return kind.includes('BOOKING') || kind.includes('PAYMENT') || /booking|reservation|payment|ticket/i.test(`${n.title} ${n.message}`);
      return true;
    });
    return typeof limit === 'number' ? items.slice(0, limit) : items;
  }, [filter, limit, notifications]);

  return (
    <div className="glass-panel" style={{ padding: '22px', borderRadius: '22px', display: 'grid', gap: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Bell size={18} color="var(--accent-text)" />
          <h3 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '19px' }}>
            Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
          </h3>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            className="button button-quiet"
            onClick={() => void refreshNotifications()}
            disabled={notificationsLoading}
            style={{ minHeight: '34px', padding: '0 12px', fontSize: '12px' }}
          >
            <RefreshCw size={14} className={notificationsLoading ? 'spin' : undefined} /> Refresh
          </button>
          {unreadCount > 0 && (
            <button
              type="button"
              className="button button-quiet"
              onClick={() => void markAllRead()}
              style={{ minHeight: '34px', padding: '0 12px', fontSize: '12px' }}
            >
              <CheckCheck size={14} /> Mark all read
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Pills */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.key}
            type="button"
            onClick={() => setFilter(opt.key)}
            className={filter === opt.key ? 'button button-coral' : 'button button-quiet'}
            style={{ minHeight: '32px', padding: '0 12px', fontSize: '12px' }}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {notificationsError && (
        <div
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
            padding: '12px 14px',
            borderRadius: '14px',
            background: 'var(--danger-soft)',
            color: 'var(--danger-text)',
            border: '1px solid var(--line-strong)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600 }}>
            <AlertCircle size={16} />
            {notificationsError}
          </span>
          <button
            type="button"
            className="button button-quiet"
            onClick={() => void refreshNotifications()}
            style={{ minHeight: '32px', padding: '0 12px', fontSize: '12px' }}
          >
            Retry
          </button>
        </div>
      )}

      {notificationsLoading && notifications.length === 0 ? (
        <div style={{ display: 'grid', gap: '10px' }}>
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="skeleton-shimmer" style={{ height: '74px', borderRadius: '14px' }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div
          style={{
            padding: '28px 18px',
            textAlign: 'center',
            borderRadius: '16px',
            border: '1px dashed var(--line)',
            background: 'var(--control-background)',
            display: 'grid',
            gap: '6px',
            justifyItems: 'center',
          }}
        >
          <Bell size={22} color="var(--silver)" />
          <strong style={{ fontSize: '14px' }}>
            {filter === 'all' ? 'You are all caught up.' : `No ${filter} notifications yet.`}
          </strong>
          <span className="muted" style={{ fontSize: '13px' }}>
            Wallet bonus claims, refunds, bookings, and payment updates will appear here.
          </span>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gap: '10px',
            maxHeight: 'min(380px, 52dvh)',
            overflowY: 'auto',
            paddingRight: '6px',
            overscrollBehavior: 'contain',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {filtered.map((n) => (
            <div
              key={n.id}
              onClick={() => {
                if (!n.read) void markRead(n.id);
              }}
              role={n.read ? undefined : 'button'}
              tabIndex={n.read ? undefined : 0}
              onKeyDown={(e) => {
                if (!n.read && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  void markRead(n.id);
                }
              }}
              style={{
                padding: '13px 15px',
                borderRadius: '14px',
                border: `1px solid ${n.read ? 'var(--line)' : 'var(--line-strong)'}`,
                background: n.read ? 'var(--control-background)' : 'var(--button-quiet-background)',
                cursor: n.read ? 'default' : 'pointer',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '14px' }}>{n.title}</strong>
                  {n.type && (
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 800,
                        letterSpacing: '0.08em',
                        padding: '2px 7px',
                        borderRadius: '999px',
                        background: 'var(--accent-soft)',
                        color: 'var(--accent-text)',
                        textTransform: 'uppercase',
                      }}
                    >
                      {n.type}
                    </span>
                  )}
                </div>
                {!n.read && (
                  <span
                    aria-label="Unread"
                    style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--coral)', flexShrink: 0 }}
                  />
                )}
              </div>
              <p className="muted" style={{ margin: '5px 0 0', fontSize: '13px' }}>{n.message}</p>
              {n.createdAt && (
                <div className="muted" style={{ marginTop: '6px', fontSize: '11px' }}>
                  {new Date(n.createdAt).toLocaleString()}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
