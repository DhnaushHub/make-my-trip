import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CreditCard, Download, Printer, RefreshCw, Trash2, QrCode, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import { useBooking } from '../../context/BookingContext';
import { Booking } from '../../types';
import {
  CancellationPreview,
  CancellationRecordResponse,
  fetchBookingById,
  fetchCancellationPreview,
  fetchCancellationRecord,
  fetchPaymentForBooking,
  PaymentRecord,
  generateQrToken,
  fetchQrCodeImage,
  downloadTicketPdf,
  fetchCancellationReasons,
} from '../../services/booking/bookingService';
import { formatCurrency } from '../../utils/format';

interface CancellationReason {
  key: string;
  label: string;
  description: string;
}

export const BookingDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { bookings, cancelBooking, completeDemoPayment, notify } = useBooking();

  const [booking, setBooking] = useState<Booking | null>(() => bookings.find((b) => b.id === id) || null);
  const [payment, setPayment] = useState<PaymentRecord | null>(null);
  const [cancellation, setCancellation] = useState<CancellationRecordResponse | null>(null);
  const [preview, setPreview] = useState<CancellationPreview | null>(null);
  const [cancellationReasons, setCancellationReasons] = useState<CancellationReason[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reason, setReason] = useState('other');
  const [working, setWorking] = useState(false);
  const [qrToken, setQrToken] = useState<string | null>(null);
  const [qrImage, setQrImage] = useState<string | null>(null);
  const [loadingQr, setLoadingQr] = useState(false);

  const loadDetails = async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const b = await fetchBookingById(id);
      setBooking(b);
      const [pay, canc, prev, reasons] = await Promise.all([
        fetchPaymentForBooking(id),
        b.status === 'CANCELLED' ? fetchCancellationRecord(id) : Promise.resolve(null),
        !['CANCELLED', 'COMPLETED'].includes(b.status) ? fetchCancellationPreview(id).catch(() => null) : Promise.resolve(null),
        fetchCancellationReasons().catch(() => []),
      ]);
      setPayment(pay);
      setCancellation(canc);
      setPreview(prev);
      setCancellationReasons(reasons);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load booking details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDetails();
  }, [id]);

  const handlePayNow = async () => {
    if (!booking) return;
    setWorking(true);
    try {
      const updated = await completeDemoPayment(booking.id, false);
      setBooking(updated);
      await loadDetails();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Payment verification failed.', 'error');
    } finally {
      setWorking(false);
    }
  };

  const handleCancel = async () => {
    if (!booking) return;
    setWorking(true);
    try {
      const cancelled = await cancelBooking(booking.id, reason);
      setBooking(cancelled);
      await loadDetails();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Cancellation failed.', 'error');
    } finally {
      setWorking(false);
    }
  };

  const handleGenerateQr = async () => {
    if (!booking) return;
    setLoadingQr(true);
    try {
      const result = await generateQrToken(booking.id);
      setQrToken(result.token);
      // Load QR image
      const blob = await fetchQrCodeImage(booking.id);
      const imageUrl = URL.createObjectURL(blob);
      setQrImage(imageUrl);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to generate QR code.', 'error');
    } finally {
      setLoadingQr(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!booking) return;
    try {
      const blob = await downloadTicketPdf(booking.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ticket_${booking.bookingReference || booking.id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to download ticket PDF.', 'error');
    }
  };

  const handleDownloadReceipt = () => {
    if (!booking) return;
    const lines = [
      'MAKEMYTRIP STUDIO — DEMO BOOKING RECEIPT',
      '========================================',
      `Booking Reference : ${booking.bookingReference || booking.id}`,
      `Category          : ${booking.bookingType}`,
      `Title             : ${booking.title || booking.destination}`,
      `Route / City      : ${booking.origin ? `${booking.origin} -> ` : ''}${booking.destination}`,
      `Travel Date       : ${booking.travelDate}`,
      booking.reservationTime ? `Reservation Time  : ${booking.reservationTime}` : '',
      booking.seatOrRoom ? `Seat / Table /Rm  : ${booking.seatOrRoom}` : '',
      booking.pnrDemo ? `Demo PNR          : ${booking.pnrDemo}` : '',
      `Travellers/Guests : ${booking.passengers}`,
      `Booking Status    : ${booking.status}`,
      `Payment Status    : ${booking.paymentStatus || 'UNPAID'}`,
      '----------------------------------------',
      `Base Amount       : INR ${(booking.baseAmount ?? booking.price ?? 0).toFixed(2)}`,
      `Taxes             : INR ${(booking.taxAmount ?? 0).toFixed(2)}`,
      `Demo Fees         : INR ${(booking.feeAmount ?? booking.chargesAmount ?? 0).toFixed(2)}`,
      `Total Payable     : INR ${(booking.price ?? 0).toFixed(2)}`,
      booking.status === 'CANCELLED'
        ? `Cancellation Fee  : INR ${(booking.cancellationCharge ?? 0).toFixed(2)}\nDemo Refund       : INR ${(booking.refundAmount ?? 0).toFixed(2)} (${booking.refundStatus || 'INITIATED'})`
        : '',
      '========================================',
      'NOTE: SAMPLE / DEMO BOOKING RECORD FOR PLATFORM SIMULATION.',
    ].filter(Boolean);
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${booking.bookingReference || booking.id}-demo-receipt.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getRefundStatusIcon = (status: string) => {
    switch (status?.toUpperCase()) {
      case 'COMPLETED':
        return <CheckCircle size={16} style={{ color: 'var(--mint-text)' }} />;
      case 'FAILED':
        return <AlertCircle size={16} style={{ color: 'var(--danger-text)' }} />;
      default:
        return <Clock size={16} style={{ color: 'var(--accent-text)' }} />;
    }
  };

  const getRefundStatusColor = (status: string) => {
    switch (status?.toUpperCase()) {
      case 'COMPLETED':
        return 'var(--mint-text)';
      case 'FAILED':
        return 'var(--danger-text)';
      default:
        return 'var(--accent-text)';
    }
  };

  return (
    <section className="section shell" style={{ display: 'grid', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <Link to="/bookings" className="button button-quiet" style={{ minHeight: '38px' }}>
          <ArrowLeft size={15} /> Back to My Bookings
        </Link>
        {booking && (
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button type="button" className="button button-quiet" style={{ minHeight: '38px' }} onClick={() => window.print()}>
              <Printer size={15} /> Print Receipt
            </button>
            <button type="button" className="button button-quiet" style={{ minHeight: '38px' }} onClick={handleDownloadReceipt}>
              <Download size={15} /> Download Receipt
            </button>
            {(booking.status === 'CONFIRMED' || booking.status === 'DEMO_CONFIRMED' || booking.status === 'COMPLETED') && (
              <>
                <button type="button" className="button button-quiet" style={{ minHeight: '38px' }} onClick={handleGenerateQr} disabled={loadingQr}>
                  <QrCode size={15} /> {loadingQr ? 'Generating...' : 'Show QR Code'}
                </button>
                <button type="button" className="button button-coral" style={{ minHeight: '38px' }} onClick={handleDownloadPdf}>
                  <Download size={15} /> Download Ticket PDF
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <div className="glass-panel" style={{ padding: '28px' }}>Loading booking receipt...</div>
      ) : error || !booking ? (
        <div className="glass-panel" style={{ padding: '28px', display: 'grid', gap: '12px' }}>
          <p style={{ color: 'var(--danger-text)', margin: 0 }}>{error || 'Booking record could not be found.'}</p>
          <button type="button" className="button button-quiet" onClick={() => void loadDetails()} style={{ width: 'fit-content' }}>
            <RefreshCw size={15} /> Retry
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '18px' }}>
          {/* Main Demo Receipt Card */}
          <div className="glass-panel" style={{ padding: '24px', display: 'grid', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <span className="pill-badge">{booking.bookingType} · SAMPLE / DEMO RECEIPT</span>
              <span className={`status-badge ${booking.status === 'CONFIRMED' ? 'status-badge--confirmed' : booking.status === 'CANCELLED' || booking.status === 'FAILED' ? 'status-badge--cancelled' : 'status-badge--pending'}`}>
                {booking.status}
              </span>
            </div>
            <h1 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '26px', color: 'var(--cloud)' }}>
              {booking.title || booking.destination}
            </h1>
            <div style={{ display: 'grid', gap: '8px', fontSize: '14px', color: 'var(--silver)', padding: '12px 0', borderTop: '1px solid var(--line)', borderBottom: '1px solid var(--line)' }}>
              <div><strong style={{ color: 'var(--cloud)' }}>Reference:</strong> {booking.bookingReference || booking.id}</div>
              {booking.origin && <div><strong style={{ color: 'var(--cloud)' }}>Route:</strong> {booking.origin} → {booking.destination}</div>}
              <div><strong style={{ color: 'var(--cloud)' }}>Travel Date:</strong> {booking.travelDate}{booking.checkOutDate ? ` to ${booking.checkOutDate}` : ''}</div>
              {booking.reservationTime && <div><strong style={{ color: 'var(--cloud)' }}>Time Slot:</strong> {booking.reservationTime}</div>}
              {booking.seatOrRoom && <div><strong style={{ color: 'var(--cloud)' }}>Assigned Slot/Seat/Table:</strong> {booking.seatOrRoom}</div>}
              {booking.pnrDemo && <div><strong style={{ color: 'var(--cloud)' }}>Demo PNR:</strong> {booking.pnrDemo}</div>}
              {booking.driverName && <div><strong style={{ color: 'var(--cloud)' }}>Cab Driver:</strong> {booking.driverName} ({booking.vehicleNumber})</div>}
              <div><strong style={{ color: 'var(--cloud)' }}>Lead Guest:</strong> {booking.leadPassengerName || 'Primary Account Holder'} · {booking.passengers} pax</div>
            </div>

            <div style={{ display: 'grid', gap: '6px', fontSize: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="muted">Base Fare</span>
                <span>{formatCurrency(booking.baseAmount ?? booking.price ?? 0)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="muted">Taxes (DEMO)</span>
                <span>{formatCurrency(booking.taxAmount ?? 0)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="muted">Service & Platform Fee (DEMO)</span>
                <span>{formatCurrency(booking.feeAmount ?? booking.chargesAmount ?? 0)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '8px', borderTop: '1px solid var(--line)', fontSize: '18px' }}>
                <strong>Total (INR)</strong>
                <strong style={{ color: 'var(--accent-text)' }}>{booking.price > 0 ? formatCurrency(booking.price) : 'No prepayment'}</strong>
              </div>
            </div>
          </div>

          {/* Payment, Refund & Actions Card */}
          <div style={{ display: 'grid', gap: '16px', alignContent: 'start' }}>
            <div className="glass-panel" style={{ padding: '22px', display: 'grid', gap: '12px' }}>
              <h2 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '20px' }}>Payment & Verification</h2>
              <div style={{ fontSize: '14px', color: 'var(--silver)', display: 'grid', gap: '6px' }}>
                <div><strong style={{ color: 'var(--cloud)' }}>Payment Status:</strong> {booking.paymentStatus || 'UNPAID'}</div>
                {payment && (
                  <>
                    <div><strong style={{ color: 'var(--cloud)' }}>Order ID:</strong> {payment.orderId}</div>
                    <div><strong style={{ color: 'var(--cloud)' }}>Gateway Mode:</strong> {payment.gateway}</div>
                    {payment.paymentId && <div><strong style={{ color: 'var(--cloud)' }}>Transaction Ref:</strong> {payment.paymentId}</div>}
                  </>
                )}
              </div>
              {(booking.status === 'REQUESTED' || booking.status === 'PENDING' || booking.status === 'FAILED') && booking.price > 0 && (
                <button type="button" className="button button-coral" onClick={() => void handlePayNow()} disabled={working}>
                  <CreditCard size={16} /> {working ? 'Verifying...' : 'Complete Demo Sandbox Payment'}
                </button>
              )}
            </div>

            {booking.status === 'CANCELLED' ? (
              <div className="glass-panel" style={{ padding: '22px', display: 'grid', gap: '12px', borderColor: 'rgba(244,78,43,0.4)' }}>
                <h2 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '20px', color: 'var(--danger-text)' }}>
                  Cancellation & Refund Status
                </h2>
                <div style={{ fontSize: '14px', color: 'var(--silver)', display: 'grid', gap: '8px' }}>
                  <div><strong style={{ color: 'var(--cloud)' }}>Reason:</strong> {cancellation?.reason || booking.cancellationReason}</div>
                  <div><strong style={{ color: 'var(--cloud)' }}>Cancellation Fee:</strong> {formatCurrency(booking.cancellationCharge ?? cancellation?.cancellationFee ?? 0)}</div>
                  <div><strong style={{ color: 'var(--mint-text)' }}>Refund Amount:</strong> {formatCurrency(booking.refundAmount ?? cancellation?.refundAmount ?? 0)}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <strong style={{ color: 'var(--cloud)' }}>Refund Status:</strong>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: getRefundStatusColor(booking.refundStatus || cancellation?.refundStatus || 'REFUND_INITIATED') }}>
                      {getRefundStatusIcon(booking.refundStatus || cancellation?.refundStatus || 'REFUND_INITIATED')}
                      {booking.refundStatus || cancellation?.refundStatus || 'REFUND_INITIATED'}
                    </span>
                  </div>
                  {(preview?.expectedCompletionDate || cancellation?.expectedCompletionDate) && (
                    <div><strong style={{ color: 'var(--cloud)' }}>Expected Completion:</strong> {
                      new Date(preview?.expectedCompletionDate || cancellation?.expectedCompletionDate || '').toLocaleDateString()
                    }</div>
                  )}
                </div>
              </div>
            ) : booking.status !== 'COMPLETED' && (
              <div className="glass-panel" style={{ padding: '22px', display: 'grid', gap: '12px' }}>
                <h2 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '20px' }}>Cancel Reservation</h2>
                {preview && (
                  <>
                    <p className="muted" style={{ margin: 0, fontSize: '13px' }}>
                      <strong>Time-Based Refund Policy:</strong> Based on {preview.hoursSinceBooking} hours since booking
                    </p>
                    <div style={{ display: 'grid', gap: '6px', fontSize: '14px', padding: '12px', backgroundColor: 'rgba(244,78,43,0.1)', borderRadius: '8px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Refund Percentage:</span>
                        <strong>{preview.refundPercent}%</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Cancellation Fee:</span>
                        <strong style={{ color: 'var(--danger-text)' }}>{formatCurrency(preview.cancellationCharge)}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Estimated Refund:</span>
                        <strong style={{ color: 'var(--mint-text)' }}>{formatCurrency(preview.estimatedRefund)}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Processing Time:</span>
                        <strong>{preview.processingDays} days</strong>
                      </div>
                    </div>
                  </>
                )}
                <div className="field">
                  <label htmlFor="detail-cancel-reason">Reason for Cancellation</label>
                  <select id="detail-cancel-reason" value={reason} onChange={(e) => setReason(e.target.value)}>
                    {cancellationReasons.length > 0 ? (
                      cancellationReasons.map((r) => (
                        <option key={r.key} value={r.key}>{r.label}</option>
                      ))
                    ) : (
                      <>
                        <option value="schedule_change">Schedule Change</option>
                        <option value="emergency">Emergency</option>
                        <option value="health_issue">Health Issue</option>
                        <option value="double_booking">Double Booking</option>
                        <option value="price_change">Price Change</option>
                        <option value="service_issue">Service Issue</option>
                        <option value="weather">Weather Conditions</option>
                        <option value="work_commitment">Work Commitment</option>
                        <option value="other">Other</option>
                      </>
                    )}
                  </select>
                  {cancellationReasons.find(r => r.key === reason)?.description && (
                    <p className="muted" style={{ margin: '4px 0 0', fontSize: '12px' }}>
                      {cancellationReasons.find(r => r.key === reason)?.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  className="button button-quiet"
                  style={{ color: 'var(--danger-text)', borderColor: 'rgba(244,78,43,0.4)' }}
                  disabled={working}
                  onClick={() => void handleCancel()}
                >
                  <Trash2 size={15} /> {working ? 'Cancelling...' : 'Cancel Booking Now'}
                </button>
              </div>
            )}

            {/* QR Code Display */}
            {qrImage && (
              <div className="glass-panel" style={{ padding: '22px', display: 'grid', gap: '12px', textAlign: 'center' }}>
                <h2 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '20px' }}>DEMO Ticket QR Code</h2>
                <img src={qrImage} alt="QR Code" style={{ width: '200px', height: '200px', margin: '0 auto' }} />
                <p className="muted" style={{ margin: '8px 0 0', fontSize: '13px' }}>
                  Scan to verify this DEMO ticket at demo.makemytrip.studio/verify/{qrToken}
                </p>
                <p className="muted" style={{ margin: 0, fontSize: '12px' }}>
                  This QR code contains only a verification token and does not expose personal information.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
