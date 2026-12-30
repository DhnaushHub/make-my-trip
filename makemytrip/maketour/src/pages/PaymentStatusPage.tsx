import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { paymentService } from '../services/payment/paymentService';
import { PaymentStatusResponse } from '../types/payment';

export const PaymentStatusPage: React.FC = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (bookingId) {
      loadPaymentStatus();
    }
  }, [bookingId]);

  const loadPaymentStatus = async () => {
    try {
      setLoading(true);
      const status = await paymentService.getPaymentStatus(bookingId!);
      setPaymentStatus(status);
    } catch (err: any) {
      setError('Failed to load payment status');
    } finally {
      setLoading(false);
    }
  };

  const getStatusMessage = (status: string) => {
    switch (status) {
      case 'TEST_VERIFIED':
        return {
          type: 'success',
          message: 'TEST PAYMENT SUCCESSFUL – NO REAL MONEY WAS CHARGED',
          description: 'Your payment has been verified and your booking is confirmed.',
        };
      case 'PAID':
      case 'VERIFIED':
        return {
          type: 'success',
          message: 'Payment Successful',
          description: 'Your payment has been verified and your booking is confirmed.',
        };
      case 'UNPAID':
        return {
          type: 'pending',
          message: 'Payment Pending',
          description: 'Payment has not been initiated for this booking.',
        };
      case 'FAILED':
        return {
          type: 'error',
          message: 'Payment Failed',
          description: 'Your payment could not be processed. Please try again.',
        };
      default:
        return {
          type: 'info',
          message: 'Payment Status: ' + status,
          description: 'Please check your booking details for more information.',
        };
    }
  };

  if (loading) {
    return (
      <section className="section shell">
        <div className="glass-panel" style={{ padding: '32px', textAlign: 'center' }}>
          Loading payment status...
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="section shell">
        <div className="glass-panel" style={{ padding: '32px', textAlign: 'center', color: 'var(--danger-text)' }}>
          {error}
        </div>
      </section>
    );
  }

  if (!paymentStatus) {
    return (
      <section className="section shell">
        <div className="glass-panel muted" style={{ padding: '32px', textAlign: 'center' }}>
          No payment information found.
        </div>
      </section>
    );
  }

  const statusInfo = getStatusMessage(paymentStatus.bookingPaymentStatus);
  const statusToneColor =
    statusInfo.type === 'success'
      ? 'var(--mint-text)'
      : statusInfo.type === 'error'
      ? 'var(--danger-text)'
      : statusInfo.type === 'pending'
      ? 'var(--amber-text)'
      : 'var(--accent-text)';

  return (
    <section className="payment-status-page section shell" style={{ maxWidth: '680px' }}>
      <div className={`glass-panel status-card ${statusInfo.type}`} style={{ padding: 'clamp(22px, 4vw, 32px)', display: 'grid', gap: '16px' }}>
        <div
          className="status-icon"
          style={{
            width: '52px',
            height: '52px',
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            fontSize: '24px',
            fontWeight: 800,
            background: 'var(--surface-soft)',
            border: '1px solid var(--line)',
            color: statusToneColor,
          }}
        >
          {statusInfo.type === 'success' && '✓'}
          {statusInfo.type === 'error' && '✗'}
          {statusInfo.type === 'pending' && '⏳'}
          {statusInfo.type === 'info' && 'ℹ'}
        </div>
        <div>
          <h1 className="display" style={{ fontSize: 'clamp(1.6rem, 3.2vw, 2.2rem)', margin: '0 0 8px' }}>
            {statusInfo.message}
          </h1>
          <p className="muted" style={{ margin: 0 }}>{statusInfo.description}</p>
        </div>

        <div className="payment-details" style={{ display: 'grid', gap: '10px', padding: '14px 16px', borderRadius: '14px', background: 'var(--surface-soft)', border: '1px solid var(--line)' }}>
          <div className="detail-row" style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <span className="muted">Booking Reference</span>
            <strong>{paymentStatus.bookingReference}</strong>
          </div>
          <div className="detail-row" style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <span className="muted">Payment Status</span>
            <strong style={{ textTransform: 'capitalize' }}>{paymentStatus.bookingPaymentStatus.replace('_', ' ')}</strong>
          </div>
          {paymentStatus.payment && (
            <>
              <div className="detail-row" style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                <span className="muted">Amount</span>
                <strong style={{ color: 'var(--accent-text)' }}>₹{paymentStatus.payment.amount.toFixed(2)}</strong>
              </div>
              <div className="detail-row" style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                <span className="muted">Payment Mode</span>
                <strong style={{ textTransform: 'capitalize' }}>{paymentStatus.payment.paymentMode || '-'}</strong>
              </div>
              <div className="detail-row" style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                <span className="muted">Provider Order ID</span>
                <strong style={{ wordBreak: 'break-all' }}>{paymentStatus.payment.providerOrderId}</strong>
              </div>
            </>
          )}
        </div>

        {paymentStatus.testMode && (
          <div
            className="test-mode-notice"
            style={{
              padding: '12px 14px',
              borderRadius: '12px',
              background: 'var(--warning-bg)',
              color: 'var(--warning-text)',
              fontSize: '13.5px',
              fontWeight: 600,
            }}
          >
            ⚠️ This is a TEST MODE payment. No real money was charged.
          </div>
        )}

        <div className="action-buttons" style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '4px' }}>
          <button
            type="button"
            className="button button-coral"
            onClick={() => navigate(`/bookings/${bookingId}`)}
          >
            View Booking Details
          </button>
          <button
            type="button"
            className="button button-quiet"
            onClick={() => navigate('/bookings')}
          >
            Back to Bookings
          </button>
        </div>
      </div>
    </section>
  );
};
