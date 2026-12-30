import React, { useEffect, useState } from 'react';
import { AdminLayout, AdminTab } from '../../components/admin/AdminLayout';
import { formatCurrency } from '../../utils/format';
import {
  fetchAdminStats,
  fetchAdminUsersList,
  fetchAdminAllBookings,
  fetchAdminAuditLogs,
  updateAdminUserRole,
  deactivateAdminUser,
  reactivateAdminUser,
  updateAdminBookingStatus,
  type AdminStats,
  type AdminUserListItem,
  type AdminBookingListItem,
  type AdminAuditLogItem,
} from '../../services/tourism/tourismService';
import { useBooking } from '../../context/BookingContext';
import { TicketSlotLoader } from '../../components/loaders/TravelLoaders';
import { AdminCatalogManager } from '../../components/admin/AdminCatalogManager';
import { AdminPricingConfigManager } from '../../components/admin/AdminPricingConfigManager';
import { AdminPagination } from '../../components/admin/AdminPagination';
import { AdminConfirmDialog } from '../../components/admin/AdminConfirmDialog';
import { AdminPaymentMonitoring } from '../../components/admin/AdminPaymentMonitoring';
import { paymentService } from '../../services/payment/paymentService';
import { Payment } from '../../types/payment';
import {
  RefreshCw,
  Search,
  User as UserIcon,
  TrendingUp,
  Ticket,
  AlertTriangle,
  DollarSign,
} from 'lucide-react';

export const NewAdminDashboardPage: React.FC = () => {
  const { notify } = useBooking();
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Dashboard stats
  const [stats, setStats] = useState<AdminStats | null>(null);

  // Bookings
  const [bookings, setBookings] = useState<AdminBookingListItem[]>([]);
  const [bookingPagination, setBookingPagination] = useState({ currentPage: 0, pageSize: 20, totalRecords: 0, totalPages: 0 });
  const [bookingFilter, setBookingFilter] = useState({ status: '', type: '' });

  // Users
  const [users, setUsers] = useState<AdminUserListItem[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [userPagination, setUserPagination] = useState({ currentPage: 0, pageSize: 20, totalRecords: 0, totalPages: 0 });
  const [userRoleConfirmation, setUserRoleConfirmation] = useState<AdminUserListItem | null>(null);
  const [userStatusConfirmation, setUserStatusConfirmation] = useState<AdminUserListItem | null>(null);

  // Audit logs
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogItem[]>([]);
  const [auditPagination, setAuditPagination] = useState({ currentPage: 0, pageSize: 20, totalRecords: 0, totalPages: 0 });

  // Payments
  const [payments, setPayments] = useState<Payment[]>([]);

  const loadDashboardData = async () => {
    setLoading(true);
    setError('');
    try {
      const [st] = await Promise.all([fetchAdminStats()]);
      setStats(st);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  const loadBookings = async () => {
    setLoading(true);
    try {
      const data = await fetchAdminAllBookings({
        page: bookingPagination.currentPage,
        size: bookingPagination.pageSize,
        status: bookingFilter.status || undefined,
        type: bookingFilter.type || undefined,
      });
      setBookings(data.items);
      setBookingPagination({
        currentPage: data.currentPage,
        pageSize: data.pageSize,
        totalRecords: data.totalRecords,
        totalPages: data.totalPages,
      });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load bookings.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await fetchAdminUsersList({
        page: userPagination.currentPage,
        size: userPagination.pageSize,
        search: userSearch || undefined,
      });
      setUsers(data.items);
      setUserPagination({
        currentPage: data.currentPage,
        pageSize: data.pageSize,
        totalRecords: data.totalRecords,
        totalPages: data.totalPages,
      });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load users.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadAuditLogs = async () => {
    setLoading(true);
    try {
      const data = await fetchAdminAuditLogs({
        page: auditPagination.currentPage,
        size: auditPagination.pageSize,
      });
      setAuditLogs(data.items);
      setAuditPagination({
        currentPage: data.currentPage,
        pageSize: data.pageSize,
        totalRecords: data.totalRecords,
        totalPages: data.totalPages,
      });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load audit logs.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadPayments = async () => {
    setLoading(true);
    try {
      const data = await paymentService.getAllPayments();
      setPayments(data);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load payments.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'dashboard') void loadDashboardData();
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'users') void loadUsers();
  }, [activeTab, userSearch, userPagination.currentPage, userPagination.pageSize]);

  useEffect(() => {
    if (activeTab === 'bookings') void loadBookings();
  }, [activeTab, bookingFilter.status, bookingFilter.type, bookingPagination.currentPage, bookingPagination.pageSize]);

  useEffect(() => {
    if (activeTab === 'audit-logs') void loadAuditLogs();
  }, [activeTab, auditPagination.currentPage, auditPagination.pageSize]);

  useEffect(() => {
    if (activeTab === 'payments') void loadPayments();
  }, [activeTab]);

  const handleBookingStatusChange = async (bookingId: string, newStatus: string) => {
    try {
      await updateAdminBookingStatus(bookingId, newStatus);
      await loadBookings();
      notify(`Booking status updated to ${newStatus}.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update booking status.', 'error');
    }
  };

  const handleUserRoleChange = async (userId: string, newRole: 'USER' | 'ADMIN') => {
    try {
      await updateAdminUserRole(userId, newRole);
      await loadUsers();
      notify(`User role updated to ${newRole}.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update user role.', 'error');
    } finally {
      setUserRoleConfirmation(null);
    }
  };

  const handleUserStatusChange = async (user: AdminUserListItem) => {
    try {
      if (user.active) await deactivateAdminUser(user.id);
      else await reactivateAdminUser(user.id);
      await loadUsers();
      notify(user.active ? 'User account deactivated.' : 'User account reactivated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update user status.', 'error');
    } finally {
      setUserStatusConfirmation(null);
    }
  };

  // Dashboard View
  const renderDashboard = () => {
    if (loading) return <TicketSlotLoader kind="FLIGHT" label="Loading dashboard statistics..." />;
    if (error) return <div className="glass-panel" style={{ padding: '20px', color: 'var(--danger-text)' }}>{error}</div>;
    if (!stats) return null;
    const cardTabs: Record<string, AdminTab> = {
      'Total Users': 'users',
      'Total Bookings': 'bookings',
      'Pending Bookings': 'bookings',
      'Confirmed Bookings': 'bookings',
      'Cancelled Bookings': 'bookings',
      'Demo Volume (INR)': 'payments',
      Destinations: 'destinations',
      Flights: 'flights',
      Trains: 'trains',
      Buses: 'buses',
      Cabs: 'cabs',
      Hotels: 'hotels',
      Restaurants: 'restaurants',
    };

    return (
      <div style={{ display: 'grid', gap: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 className="display" style={{ fontSize: 'clamp(1.8rem, 4vw, 2.5rem)' }}>Dashboard Overview</h1>
            <p className="muted">Platform statistics and metrics</p>
          </div>
          <button type="button" className="button button-quiet" onClick={() => void loadDashboardData()} disabled={loading}>
            <RefreshCw size={16} /> Refresh
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
          {[
            { label: 'Total Users', value: stats.users, icon: <UserIcon size={18} />, color: 'var(--accent-text)' },
            { label: 'Total Bookings', value: stats.bookings, icon: <Ticket size={18} />, color: 'var(--coral)' },
            { label: 'Pending Bookings', value: stats.pendingBookings || 0, icon: <AlertTriangle size={18} />, color: '#f59e0b' },
            { label: 'Confirmed Bookings', value: stats.confirmedBookings || 0, icon: <TrendingUp size={18} />, color: '#10b981' },
            { label: 'Cancelled Bookings', value: stats.cancelledBookings || 0, icon: <AlertTriangle size={18} />, color: '#ef4444' },
            { label: 'Demo Volume (INR)', value: formatCurrency(stats.totalDemoVolumeInr || 0), icon: <DollarSign size={18} />, color: '#8b5cf6' },
            { label: 'Destinations', value: stats.destinations, icon: <Search size={18} />, color: '#06b6d4' },
            { label: 'Flights', value: stats.flights, icon: <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M2 12h20"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6"/><path d="M12 2L2 7l10 5 10-5-10-5z"/></svg>, color: '#3b82f6' },
            { label: 'Trains', value: stats.trains, icon: <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><rect x="3" y="5" width="18" height="10" rx="2"/><path d="M7 15v4"/><path d="M17 15v4"/><path d="M3 15h18"/></svg>, color: '#f97316' },
            { label: 'Buses', value: stats.buses, icon: <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 19v2"/><path d="M18 19v2"/></svg>, color: '#14b8a6' },
            { label: 'Cabs', value: stats.cabs, icon: <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H5.24a2 2 0 0 0-1.8 1.1l-.8 1.63A6 6 0 0 0 2 12.42V16h2"/><circle cx="6.5" cy="16.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/></svg>, color: '#ec4899' },
            { label: 'Hotels', value: stats.hotels, icon: <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M3 21h18"/><path d="M5 21V7l8-4 8 4v14"/><path d="M17 21v-8.5a1.5 1.5 0 0 0-3 0V21"/><path d="M7 21v-8.5a1.5 1.5 0 0 0-3 0V21"/></svg>, color: '#a855f7' },
            { label: 'Restaurants', value: stats.restaurants, icon: <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>, color: '#f43f5e' },
          ].map((card) => (
            <button key={card.label} type="button" className="glass-panel" onClick={() => setActiveTab(cardTabs[card.label])} aria-label={`Open ${card.label} management`} style={{ padding: '20px', display: 'grid', gap: '8px', textAlign: 'left', cursor: 'pointer', border: '1px solid var(--line)', transition: 'transform 160ms ease, box-shadow 160ms ease' }} onMouseEnter={(event) => { event.currentTarget.style.transform = 'translateY(-3px)'; }} onMouseLeave={(event) => { event.currentTarget.style.transform = 'translateY(0)'; }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ color: card.color }}>{card.icon}</span>
                <span className="muted" style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>{card.label}</span>
              </div>
              <strong style={{ fontFamily: 'var(--serif)', fontSize: '28px', color: card.color }}>{card.value}</strong>
              <span className="muted" style={{ fontSize: '11px' }}>Open {cardTabs[card.label]} →</span>
            </button>
          ))}
        </div>

        {stats.bookingsByStatus && (
          <div className="glass-panel" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '16px', marginBottom: '16px' }}>Bookings by Status</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
              {Object.entries(stats.bookingsByStatus).map(([status, count]) => (
                <div key={status} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', borderRadius: '8px', background: 'var(--surface-soft)' }}>
                  <span>{status}</span>
                  <strong style={{ color: 'var(--coral)' }}>{count}</strong>
                </div>
              ))}
            </div>
          </div>
        )}

        {stats.bookingsByType && (
          <div className="glass-panel" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '16px', marginBottom: '16px' }}>Bookings by Travel Category</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
              {Object.entries(stats.bookingsByType).map(([type, count]) => (
                <div key={type} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', borderRadius: '8px', background: 'var(--surface-soft)' }}>
                  <span>{type}</span>
                  <strong style={{ color: 'var(--accent-text)' }}>{count}</strong>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  // Bookings View
  const renderBookings = () => {
    return (
      <div style={{ display: 'grid', gap: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <h1 className="display" style={{ fontSize: 'clamp(1.5rem, 3vw, 2rem)' }}>Bookings</h1>
          <div style={{ display: 'flex', gap: '8px' }}>
            <select
              value={bookingFilter.status}
              onChange={(e) => setBookingFilter({ ...bookingFilter, status: e.target.value })}
              style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--field-border)', background: 'var(--field-background)', color: 'var(--cloud)' }}
            >
              <option value="">All Statuses</option>
              <option value="REQUESTED">REQUESTED</option>
              <option value="PENDING">PENDING</option>
              <option value="CONFIRMED">CONFIRMED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
            <select
              value={bookingFilter.type}
              onChange={(e) => setBookingFilter({ ...bookingFilter, type: e.target.value })}
              style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--field-border)', background: 'var(--field-background)', color: 'var(--cloud)' }}
            >
              <option value="">All Types</option>
              <option value="FLIGHT">FLIGHT</option>
              <option value="HOTEL">HOTEL</option>
              <option value="TRAIN">TRAIN</option>
              <option value="BUS">BUS</option>
              <option value="CAB">CAB</option>
              <option value="RESTAURANT">RESTAURANT</option>
            </select>
          </div>
        </div>

        {loading ? (
          <TicketSlotLoader kind="FLIGHT" label="Loading bookings..." />
        ) : bookings.length === 0 ? (
          <div className="glass-panel" style={{ padding: '40px', textAlign: 'center' }}>
            <p className="muted">No bookings found.</p>
          </div>
        ) : (
          <div className="glass-panel" style={{ padding: '20px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '720px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--line)' }}>
                  <th style={{ textAlign: 'left', padding: '12px', fontSize: '13px', fontWeight: 700, color: 'var(--muted)' }}>Reference</th>
                  <th style={{ textAlign: 'left', padding: '12px', fontSize: '13px', fontWeight: 700, color: 'var(--muted)' }}>Type</th>
                  <th style={{ textAlign: 'left', padding: '12px', fontSize: '13px', fontWeight: 700, color: 'var(--muted)' }}>Route</th>
                  <th style={{ textAlign: 'left', padding: '12px', fontSize: '13px', fontWeight: 700, color: 'var(--muted)' }}>Date</th>
                  <th style={{ textAlign: 'left', padding: '12px', fontSize: '13px', fontWeight: 700, color: 'var(--muted)' }}>Price</th>
                  <th style={{ textAlign: 'left', padding: '12px', fontSize: '13px', fontWeight: 700, color: 'var(--muted)' }}>Status</th>
                  <th style={{ textAlign: 'right', padding: '12px', fontSize: '13px', fontWeight: 700, color: 'var(--muted)' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.id} style={{ borderBottom: '1px solid var(--line)' }}>
                    <td style={{ padding: '12px' }}>{b.bookingReference || b.id}</td>
                    <td style={{ padding: '12px' }}>{b.bookingType}</td>
                    <td style={{ padding: '12px' }}>{b.origin ? `${b.origin} → ` : ''}{b.destination}</td>
                    <td style={{ padding: '12px' }}>{b.travelDate}</td>
                    <td style={{ padding: '12px' }}>{formatCurrency(b.price)}</td>
                    <td style={{ padding: '12px' }}>
                      <span className={`status-badge ${b.status === 'CONFIRMED' ? 'status-badge--confirmed' : b.status === 'CANCELLED' ? 'status-badge--cancelled' : ''}`}>
                        {b.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px', textAlign: 'right' }}>
                      <select
                        value={b.status}
                        onChange={(e) => void handleBookingStatusChange(b.id, e.target.value)}
                        style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid var(--field-border)', background: 'var(--field-background)', color: 'var(--cloud)', fontSize: '13px' }}
                      >
                        <option value="REQUESTED">REQUESTED</option>
                        <option value="PENDING">PENDING</option>
                        <option value="CONFIRMED">CONFIRMED</option>
                        <option value="CANCELLED">CANCELLED</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <AdminPagination currentPage={bookingPagination.currentPage} pageSize={bookingPagination.pageSize} totalRecords={bookingPagination.totalRecords} onPageChange={(currentPage) => setBookingPagination((current) => ({ ...current, currentPage }))} onPageSizeChange={(pageSize) => setBookingPagination((current) => ({ ...current, currentPage: 0, pageSize }))} />
      </div>
    );
  };

  // Users View
  const renderUsers = () => {
    return (
      <div style={{ display: 'grid', gap: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <h1 className="display" style={{ fontSize: 'clamp(1.5rem, 3vw, 2rem)' }}>Users</h1>
          <div style={{ display: 'flex', gap: '8px', flex: 1, maxWidth: '400px' }}>
            <Search size={18} style={{ alignSelf: 'center', color: 'var(--muted)' }} />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              style={{ flex: 1, padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--field-border)', background: 'var(--field-background)', color: 'var(--cloud)' }}
            />
          </div>
        </div>

        {loading ? (
          <TicketSlotLoader kind="FLIGHT" label="Loading users..." />
        ) : users.length === 0 ? (
          <div className="glass-panel" style={{ padding: '40px', textAlign: 'center' }}>
            <p className="muted">No users found.</p>
          </div>
        ) : (
          <div className="glass-panel" style={{ padding: '20px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '760px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--line)' }}>
                  <th style={{ textAlign: 'left', padding: '12px', fontSize: '13px', fontWeight: 700, color: 'var(--muted)' }}>Name</th>
                  <th style={{ textAlign: 'left', padding: '12px', fontSize: '13px', fontWeight: 700, color: 'var(--muted)' }}>Email</th>
                  <th style={{ textAlign: 'left', padding: '12px', fontSize: '13px', fontWeight: 700, color: 'var(--muted)' }}>Phone</th>
                  <th style={{ textAlign: 'left', padding: '12px', fontSize: '13px', fontWeight: 700, color: 'var(--muted)' }}>Role</th>
                  <th style={{ textAlign: 'left', padding: '12px', fontSize: '13px', fontWeight: 700, color: 'var(--muted)' }}>Bookings</th>
                  <th style={{ textAlign: 'left', padding: '12px', fontSize: '13px', fontWeight: 700, color: 'var(--muted)' }}>Account status</th>
                  <th style={{ textAlign: 'right', padding: '12px', fontSize: '13px', fontWeight: 700, color: 'var(--muted)' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} style={{ borderBottom: '1px solid var(--line)' }}>
                    <td style={{ padding: '12px' }}>{u.name}</td>
                    <td style={{ padding: '12px' }}>{u.email}</td>
                    <td style={{ padding: '12px' }}>{u.countryCode} {u.phone}</td>
                    <td style={{ padding: '12px' }}>
                      <span className={`status-badge ${u.role === 'ADMIN' ? 'status-badge--confirmed' : ''}`}>{u.role}</span>
                    </td>
                    <td style={{ padding: '12px' }}>{u.bookingCount}</td>
                    <td style={{ padding: '12px' }}><span className={`status-badge ${u.active ? 'status-badge--confirmed' : 'status-badge--cancelled'}`}>{u.active ? 'Active' : 'Inactive'}</span></td>
                    <td style={{ padding: '12px', textAlign: 'right' }}>
                      <button type="button" className="button button-quiet" style={{ padding: '6px 10px', fontSize: '12px', marginRight: 6 }} onClick={() => setUserStatusConfirmation(u)}>{u.active ? 'Deactivate' : 'Reactivate'}</button>
                      <button
                        type="button"
                        className="button button-quiet"
                        style={{ padding: '6px 10px', fontSize: '12px' }}
                        onClick={() => setUserRoleConfirmation(u)}
                      >
                        Switch to {u.role === 'ADMIN' ? 'USER' : 'ADMIN'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <AdminPagination currentPage={userPagination.currentPage} pageSize={userPagination.pageSize} totalRecords={userPagination.totalRecords} onPageChange={(currentPage) => setUserPagination((current) => ({ ...current, currentPage }))} onPageSizeChange={(pageSize) => setUserPagination((current) => ({ ...current, currentPage: 0, pageSize }))} />
        <AdminConfirmDialog isOpen={Boolean(userRoleConfirmation)} title="Confirm role change" message={`Change ${userRoleConfirmation?.name ?? 'this user'} from ${userRoleConfirmation?.role ?? 'USER'} to ${userRoleConfirmation?.role === 'ADMIN' ? 'USER' : 'ADMIN'}? Role changes take effect on the next API request.`} confirmLabel="Confirm role change" variant="warning" onCancel={() => setUserRoleConfirmation(null)} onConfirm={() => userRoleConfirmation && void handleUserRoleChange(userRoleConfirmation.id, userRoleConfirmation.role === 'ADMIN' ? 'USER' : 'ADMIN')} />
        <AdminConfirmDialog isOpen={Boolean(userStatusConfirmation)} title={`${userStatusConfirmation?.active ? 'Deactivate' : 'Reactivate'} account?`} message={`This will ${userStatusConfirmation?.active ? 'deactivate' : 'reactivate'} ${userStatusConfirmation?.name ?? 'the account'}. Booking history will be preserved.`} confirmLabel={userStatusConfirmation?.active ? 'Deactivate' : 'Reactivate'} variant={userStatusConfirmation?.active ? 'danger' : 'info'} onCancel={() => setUserStatusConfirmation(null)} onConfirm={() => userStatusConfirmation && void handleUserStatusChange(userStatusConfirmation)} />
      </div>
    );
  };

  // Audit Logs View
  const renderAuditLogs = () => {
    return (
      <div style={{ display: 'grid', gap: '20px' }}>
        <h1 className="display" style={{ fontSize: 'clamp(1.5rem, 3vw, 2rem)' }}>Audit Logs</h1>

        {loading ? (
          <TicketSlotLoader kind="FLIGHT" label="Loading audit logs..." />
        ) : auditLogs.length === 0 ? (
          <div className="glass-panel" style={{ padding: '40px', textAlign: 'center' }}>
            <p className="muted">No audit logs found.</p>
          </div>
        ) : (
          <div className="glass-panel" style={{ padding: '20px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '760px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--line)' }}>
                  <th style={{ textAlign: 'left', padding: '12px', fontSize: '13px', fontWeight: 700, color: 'var(--muted)' }}>Timestamp</th>
                  <th style={{ textAlign: 'left', padding: '12px', fontSize: '13px', fontWeight: 700, color: 'var(--muted)' }}>Admin</th>
                  <th style={{ textAlign: 'left', padding: '12px', fontSize: '13px', fontWeight: 700, color: 'var(--muted)' }}>Action</th>
                  <th style={{ textAlign: 'left', padding: '12px', fontSize: '13px', fontWeight: 700, color: 'var(--muted)' }}>Entity</th>
                  <th style={{ textAlign: 'left', padding: '12px', fontSize: '13px', fontWeight: 700, color: 'var(--muted)' }}>Details</th>
                  <th style={{ textAlign: 'left', padding: '12px', fontSize: '13px', fontWeight: 700, color: 'var(--muted)' }}>Result</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((log) => (
                  <tr key={log.id} style={{ borderBottom: '1px solid var(--line)' }}>
                    <td style={{ padding: '12px', fontSize: '12px' }}>{new Date(log.timestamp).toLocaleString()}</td>
                    <td style={{ padding: '12px' }}>{log.adminUserEmail}</td>
                    <td style={{ padding: '12px' }}>{log.actionType}</td>
                    <td style={{ padding: '12px' }}>{log.entityType} ({log.entityName || log.entityId})</td>
                    <td style={{ padding: '12px', fontSize: '12px' }}>{log.changeSummary || '-'}</td>
                    <td style={{ padding: '12px' }}>
                      <span className={`status-badge ${log.actionResult === 'SUCCESS' ? 'status-badge--confirmed' : 'status-badge--cancelled'}`}>
                        {log.actionResult}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <AdminPagination currentPage={auditPagination.currentPage} pageSize={auditPagination.pageSize} totalRecords={auditPagination.totalRecords} onPageChange={(currentPage) => setAuditPagination((current) => ({ ...current, currentPage }))} onPageSizeChange={(pageSize) => setAuditPagination((current) => ({ ...current, currentPage: 0, pageSize }))} />
      </div>
    );
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return renderDashboard();
      case 'destinations': return <AdminCatalogManager kind="destinations" notify={notify} />;
      case 'flights': return <AdminCatalogManager kind="flights" notify={notify} />;
      case 'trains': return <AdminCatalogManager kind="trains" notify={notify} />;
      case 'buses': return <AdminCatalogManager kind="buses" notify={notify} />;
      case 'cabs': return <AdminCatalogManager kind="cabs" notify={notify} />;
      case 'hotels': return <AdminCatalogManager kind="hotels" notify={notify} />;
      case 'restaurants': return <AdminCatalogManager kind="restaurants" notify={notify} />;
      case 'bookings': return renderBookings();
      case 'users': return renderUsers();
      case 'pricing-config': return <AdminPricingConfigManager notify={notify} />;
      case 'payments': return <AdminPaymentMonitoring payments={payments} onRefresh={loadPayments} />;
      case 'audit-logs': return renderAuditLogs();
      default: return renderDashboard();
    }
  };

  return (
    <AdminLayout activeTab={activeTab} onTabChange={setActiveTab}>
      {renderContent()}
    </AdminLayout>
  );
};
