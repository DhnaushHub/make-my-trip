import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, FileText, Trash2, X } from 'lucide-react';
import { useBooking } from '../../context/BookingContext';
import { Booking } from '../../types';
import { CancellationPreview, fetchCancellationPreview } from '../../services/booking/bookingService';
import { formatCurrency } from '../../utils/format';
import { useCardLimit, ViewMoreControl } from '../../components/ui/ViewMoreControl';

const CANCELLATION_REASONS = [
  'Change in travel plans',
  'Schedule conflict',
  'Booked another option',
  'Medical or family emergency',
  'Weather concerns',
  'Other',
];

function getStatusClass(status: string): string {
  if (status === 'CONFIRMED' || status === 'DEMO_CONFIRMED' || status === 'COMPLETED') return 'status-badge--confirmed';
  if (status === 'CANCELLED' || status === 'FAILED') return 'status-badge--cancelled';
  return 'status-badge--pending';
}

function formatStatusLabel(status: string): string {
  if (status === 'REQUESTED' || status === 'PENDING') return 'PENDING PAYMENT';
  return status.replace('_', ' ');
}

export const BookingsPage: React.FC = () => {
  const { bookings, cancelBooking, completeDemoPayment, notify } = useBooking();
  const [filter, setFilter] = useState('ALL');
  const bookingLimit = useCardLimit(filter);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelPreview, setCancelPreview] = useState<CancellationPreview | null>(null);
  const [cancelReason, setCancelReason] = useState(CANCELLATION_REASONS[0]);
  const [customReason, setCustomReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [payingId, setPayingId] = useState<string | null>(null);

  const visibleBookings = useMemo(() => bookings.filter((booking) => {
    if (filter === 'ALL') return true;
    if (filter === 'PENDING') return booking.status === 'PENDING' || booking.status === 'REQUESTED';
    if (['CONFIRMED', 'DEMO_CONFIRMED', 'CANCELLED', 'COMPLETED', 'FAILED'].includes(filter)) {
      return booking.status === filter;
    }
    return booking.bookingType === filter;
  }), [bookings, filter]);

  const openCancelDialog = async (booking: Booking) => {
    setCancelTarget(booking);
    setCancelReason(CANCELLATION_REASONS[0]);
    setCustomReason('');
    setCancelPreview(null);
    try {
      const preview = await fetchCancellationPreview(booking.id);
      setCancelPreview(preview);
    } catch {
      // Fallback UI works even if preview call cannot complete
    }
  };

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const reason = cancelReason === 'Other' && customReason.trim() ? customReason.trim() : cancelReason;
      await cancelBooking(cancelTarget.id, reason);
      setCancelTarget(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to cancel booking.', 'error');
    } finally {
      setCancelling(false);
    }
  };

  const handlePayNow = async (bookingId: string) => {
    setPayingId(bookingId);
    try {
      await completeDemoPayment(bookingId, false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Payment failed.', 'error');
    } finally {
      setPayingId(null);
    }
  };

  return (
    <section className="section shell" style={{ display: 'grid', gap: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', width: '100%' }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <span className="eyebrow">Reservation Ledger</span>
          <h1 className="display" style={{ marginTop: '8px', fontSize: 'clamp(2rem, 4vw, 3.2rem)' }}>
            My Bookings
          </h1>
        </div>
        <Link to="/flights" className="button button-coral" style={{ flexShrink: 0 }}>Book New Trip</Link>
      </div>

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', width: '100%' }}>
        {['ALL', 'FLIGHT', 'TRAIN', 'BUS', 'CAB', 'RESTAURANT', 'HOTEL', 'PENDING', 'CONFIRMED', 'CANCELLED', 'FAILED'].map((option) => (
          <button
            key={option}
            type="button"
            className={filter === option ? 'button button-coral' : 'button button-quiet'}
            onClick={() => setFilter(option)}
            style={{ minHeight: '36px', padding: '0 12px', fontSize: '12px', flexShrink: 0 }}
          >
            {option === 'ALL' ? 'All bookings' : option.charAt(0) + option.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {visibleBookings.length === 0 ? (
        <div className="glass-panel" style={{ padding: '36px', textAlign: 'center', display: 'grid', gap: '12px' }}>
          <p className="muted" style={{ margin: 0 }}>No bookings match the selected filter.</p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <Link to="/flights" className="button button-coral">Explore Flights</Link>
            <Link to="/trains" className="button button-quiet">Explore Trains</Link>
            <Link to="/buses" className="button button-quiet">Explore Buses</Link>
            <Link to="/cabs" className="button button-quiet">Explore Cabs</Link>
            <Link to="/restaurants" className="button button-quiet">Explore Dining</Link>
            <Link to="/hotels" className="button button-quiet">Explore Stays</Link>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '14px', width: '100%', maxWidth: '100%' }}>
          {visibleBookings.slice(0, bookingLimit.limit).map((b) => {
            const awaitingPay = b.status === 'REQUESTED' || b.status === 'PENDING' || b.status === 'FAILED';
            const canCancel = !['CANCELLED', 'COMPLETED'].includes(b.status);
            return (
              <article
                key={b.id}
                className="glass-panel"
                style={{
                  padding: 'clamp(16px, 3vw, 20px)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px',
                  width: '100%',
                  maxWidth: '100%',
                  boxSizing: 'border-box',
                }}
              >
                <div style={{ display: 'grid', gap: '6px', width: '100%', minWidth: 0 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                    <span className="pill-badge" style={{ fontSize: '11px', padding: '4px 10px' }}>{b.bookingType}</span>
                    <span className={`status-badge ${getStatusClass(b.status)}`}>
                      {formatStatusLabel(b.status)}
                    </span>
                    {b.paymentStatus && (
                      <span style={{ fontSize: '11.5px', color: 'var(--silver)', fontWeight: 600 }}>
                        Payment: {b.paymentStatus}
                      </span>
                    )}
                  </div>
                  <h2 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: 'clamp(16px, 4vw, 20px)', color: 'var(--cloud)', wordBreak: 'break-word' }}>
                    {b.title || `${b.origin ? `${b.origin} → ` : ''}${b.destination}`}
                  </h2>
                  <div className="muted" style={{ fontSize: 'clamp(12px, 2vw, 13px)', wordBreak: 'break-word' }}>
                    Ref: <strong>{b.bookingReference || b.id}</strong> · Date: {b.travelDate} · {b.passengers} traveller(s)
                    {b.seatOrRoom ? ` · ${b.seatOrRoom}` : ''}
                    {b.pnrDemo ? ` · PNR: ${b.pnrDemo}` : ''}
                  </div>
                  {b.status === 'CANCELLED' && (
                    <div style={{ fontSize: '12.5px', color: 'var(--danger-text)', wordBreak: 'break-word' }}>
                      Cancelled ({b.cancellationReason || 'Customer request'})
                      {typeof b.cancellationCharge === 'number' && ` · Fee: ${formatCurrency(b.cancellationCharge)}`}
                      {typeof b.refundAmount === 'number' && ` · Demo Refund: ${formatCurrency(b.refundAmount)} (${b.refundStatus || 'INITIATED'})`}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', justifyContent: 'space-between', width: '100%' }}>
                  <strong style={{ fontSize: 'clamp(18px, 4vw, 22px)', color: 'var(--accent-text)', marginRight: '4px' }}>
                    {b.price > 0 ? formatCurrency(b.price) : 'Table Reserve'}
                  </strong>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    {awaitingPay && b.price > 0 && (
                      <button
                        type="button"
                        className="button button-coral"
                        disabled={payingId === b.id}
                        onClick={() => void handlePayNow(b.id)}
                        style={{ minHeight: '38px', padding: '0 14px', fontSize: '13px', flexShrink: 0 }}
                      >
                        <CreditCard size={14} /> {payingId === b.id ? 'Paying...' : 'Pay & Confirm (DEMO)'}
                      </button>
                    )}
                    <Link
                      to={`/bookings/${b.id}`}
                      className="button button-quiet"
                      style={{ minHeight: '38px', padding: '0 14px', fontSize: '13px', flexShrink: 0 }}
                    >
                      <FileText size={14} /> Details
                    </Link>
                    {canCancel && (
                      <button
                        type="button"
                        className="button button-quiet"
                        onClick={() => void openCancelDialog(b)}
                        style={{ minHeight: '38px', padding: '0 14px', fontSize: '13px', color: 'var(--danger-text)', flexShrink: 0 }}
                      >
                        <Trash2 size={14} /> Cancel
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
          <ViewMoreControl
            total={visibleBookings.length}
            visible={bookingLimit.limit}
            onViewMore={bookingLimit.showMore}
            onShowLess={bookingLimit.showLess}
            label="bookings"
          />
        </div>
      )}

      {/* Interactive Cancellation Fee & Reason Dialog */}
      {cancelTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cancel booking confirmation"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 92,
            display: 'grid',
            placeItems: 'center',
            padding: 'clamp(12px, 3vw, 18px)',
            background: 'rgba(8,12,18,0.72)',
            backdropFilter: 'blur(10px)',
            overflowY: 'auto',
          }}
        >
          <div className="glass-panel animate-rise" style={{ width: 'min(480px, calc(100% - 24px))', padding: 'clamp(16px, 4vw, 24px)', background: 'var(--night)', display: 'grid', gap: '14px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
              <h2 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: 'clamp(18px, 4vw, 22px)', color: 'var(--cloud)', wordBreak: 'break-word' }}>
                Cancel Booking?
              </h2>
              <button type="button" className="icon-button" onClick={() => setCancelTarget(null)} aria-label="Close cancel modal" style={{ flexShrink: 0 }}>
                <X size={16} />
              </button>
            </div>
            <p className="muted" style={{ margin: 0, fontSize: 'clamp(12px, 2vw, 13.5px)', wordBreak: 'break-word' }}>
              {cancelTarget.title || cancelTarget.destination} ({cancelTarget.bookingReference || cancelTarget.id})
            </p>

            {cancelPreview && (
              <div style={{ padding: '12px', borderRadius: '12px', border: '1px solid var(--line)', background: 'var(--surface-soft)', display: 'grid', gap: '6px', fontSize: 'clamp(12px, 2vw, 13px)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', wordBreak: 'break-word' }}>
                  <span>Booking Total</span>
                  <strong>{formatCurrency(cancelPreview.totalAmount)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Hours Since Booking</span>
                  <strong>{cancelPreview.hoursSinceBooking}h</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Refund Percentage</span>
                  <strong>{cancelPreview.refundPercent}%</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Cancellation Fee</span>
                  <strong style={{ color: 'var(--danger-text)' }}>-{formatCurrency(cancelPreview.cancellationCharge)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '6px', borderTop: '1px solid var(--line)' }}>
                  <span>Estimated Refund</span>
                  <strong style={{ color: 'var(--mint-text)' }}>{formatCurrency(cancelPreview.estimatedRefund)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Processing Time</span>
                  <strong>{cancelPreview.processingDays} days</strong>
                </div>
                <span style={{ fontSize: '11.5px', color: 'var(--silver)', wordBreak: 'break-word' }}>{cancelPreview.note}</span>
              </div>
            )}

            <div className="field">
              <label htmlFor="cancel-reason">Cancellation reason</label>
              <select id="cancel-reason" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} style={{ width: '100%' }}>
                {CANCELLATION_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>

            {cancelReason === 'Other' && (
              <div className="field">
                <label htmlFor="cancel-custom">Additional details</label>
                <input id="cancel-custom" value={customReason} onChange={(e) => setCustomReason(e.target.value)} placeholder="Optional explanation..." style={{ width: '100%' }} />
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '4px', flexWrap: 'wrap' }}>
              <button type="button" className="button button-quiet" onClick={() => setCancelTarget(null)} disabled={cancelling} style={{ flexShrink: 0 }}>
                Keep Booking
              </button>
              <button type="button" className="button button-coral" onClick={() => void confirmCancel()} disabled={cancelling} style={{ flexShrink: 0 }}>
                {cancelling ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
