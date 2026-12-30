import React, { useState, useEffect } from 'react';
import { paymentService } from '../services/payment/paymentService';
import { Payment } from '../types/payment';
import { formatCurrencyFixed } from '../utils/format';

export const PaymentHistoryPage: React.FC = () => {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadPaymentHistory();
  }, []);

  const loadPaymentHistory = async () => {
    try {
      setLoading(true);
      const history = await paymentService.getPaymentHistory();
      setPayments(history);
    } catch (err: any) {
      setError('Failed to load payment history');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusClass =
      status === 'TEST_CAPTURED' || status === 'TEST_AUTHORIZED'
        ? 'status-badge--confirmed'
        : status === 'TEST_FAILED' || status === 'TEST_CANCELLED'
        ? 'status-badge--cancelled'
        : 'status-badge--pending';

    return (
      <span className={`status-badge ${statusClass}`}>
        {status.replace('TEST_', '').replace('_', ' ')}
      </span>
    );
  };

  if (loading) {
    return (
      <section className="section shell">
        <div className="glass-panel" style={{ padding: '32px', textAlign: 'center' }}>
          Loading payment history...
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

  return (
    <section className="payment-history-page section shell" style={{ display: 'grid', gap: '20px' }}>
      <div>
        <span className="eyebrow">Payment Ledger</span>
        <h1 className="display" style={{ marginTop: '8px', fontSize: 'clamp(2rem, 4vw, 3.2rem)' }}>
          Payment History
        </h1>
      </div>

      <div
        className="test-mode-banner"
        style={{
          padding: '14px 18px',
          borderRadius: '14px',
          border: '1px solid rgba(154, 79, 0, 0.32)',
          background: 'var(--warning-bg)',
          color: 'var(--warning-text)',
          fontSize: '14px',
        }}
      >
        <strong>TEST MODE:</strong> All payments shown are test transactions. No real money was charged.
      </div>

      {payments.length === 0 ? (
        <div className="glass-panel muted" style={{ padding: '36px', textAlign: 'center' }}>
          No payment history found.
        </div>
      ) : (
        <div className="glass-panel" style={{ padding: '20px', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '640px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--line)' }}>
                <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', color: 'var(--silver)', textTransform: 'uppercase' }}>
                  Booking Reference
                </th>
                <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', color: 'var(--silver)', textTransform: 'uppercase' }}>
                  Amount
                </th>
                <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', color: 'var(--silver)', textTransform: 'uppercase' }}>
                  Status
                </th>
                <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', color: 'var(--silver)', textTransform: 'uppercase' }}>
                  Date
                </th>
                <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', color: 'var(--silver)', textTransform: 'uppercase' }}>
                  Payment Mode
                </th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment.id} style={{ borderBottom: '1px solid var(--line)' }}>
                  <td style={{ padding: '14px 12px', whiteSpace: 'nowrap', fontWeight: 600 }}>
                    {payment.bookingReference}
                  </td>
                  <td style={{ padding: '14px 12px', whiteSpace: 'nowrap', fontWeight: 700, color: 'var(--accent-text)' }}>
                    {formatCurrencyFixed(payment.amount)}
                  </td>
                  <td style={{ padding: '14px 12px', whiteSpace: 'nowrap' }}>
                    {getStatusBadge(payment.status)}
                  </td>
                  <td style={{ padding: '14px 12px', whiteSpace: 'nowrap', color: 'var(--silver)' }}>
                    {new Date(payment.createdAt).toLocaleDateString()}
                  </td>
                  <td style={{ padding: '14px 12px', whiteSpace: 'nowrap', textTransform: 'capitalize' }}>
                    {payment.paymentMode || '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
