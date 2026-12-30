import React, { useMemo, useState } from 'react';
import { Activity, CheckCircle2, Clock3, CreditCard, RefreshCw, Search, XCircle } from 'lucide-react';
import { formatCurrencyFixed } from '../../utils/format';
import { Payment } from '../../types/payment';

interface AdminPaymentMonitoringProps {
  payments: Payment[];
  onRefresh: () => void;
}

function statusTone(status: string): { background: string; color: string } {
  const value = status.toUpperCase();
  if (value.includes('PENDING') || value.includes('AUTHORIZ')) {
    return { background: 'rgba(245, 158, 11, 0.16)', color: '#b45309' };
  }
  if (value.includes('CAPTURE') || value.includes('PAID') || value.includes('SUCCESS')) {
    return { background: 'rgba(16, 185, 129, 0.14)', color: 'var(--success-text, #059669)' };
  }
  if (value.includes('FAIL') || value.includes('ERROR')) {
    return { background: 'rgba(239, 68, 68, 0.14)', color: 'var(--danger-text, #dc2626)' };
  }
  if (value.includes('REFUND')) return { background: 'rgba(139, 92, 246, 0.14)', color: '#7c3aed' };
  return { background: 'var(--surface-soft)', color: 'var(--muted)' };
}

function hasStatus(payment: Payment, terms: string[]): boolean {
  const status = String(payment.status || '').toUpperCase();
  return terms.some((term) => status.includes(term));
}

export const AdminPaymentMonitoring: React.FC<AdminPaymentMonitoringProps> = ({ payments, onRefresh }) => {
  const [filter, setFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);

  const statusOptions = useMemo(
    () => [...new Set(payments.map((payment) => payment.status).filter(Boolean))].sort(),
    [payments]
  );
  const filteredPayments = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();
    return payments.filter((payment) => {
      const matchesFilter = filter === 'ALL' || payment.status === filter;
      const matchesSearch = !search || [
        payment.bookingReference,
        payment.providerOrderId,
        payment.providerPaymentId,
        payment.userId,
        payment.gateway,
      ].some((value) => String(value || '').toLowerCase().includes(search));
      return matchesFilter && matchesSearch;
    });
  }, [payments, filter, searchTerm]);

  const captured = payments.filter((payment) => hasStatus(payment, ['CAPTURE', 'PAID', 'SUCCESS']));
  const pendingCount = payments.filter((payment) => hasStatus(payment, ['PENDING', 'CREATED', 'AUTHORIZ'])).length;
  const failedCount = payments.filter((payment) => hasStatus(payment, ['FAIL', 'ERROR'])).length;
  const refunded = payments.filter((payment) => hasStatus(payment, ['REFUND']) && !hasStatus(payment, ['PENDING']));
  const capturedAmount = captured.reduce((total, payment) => total + Number(payment.amount || 0), 0);
  const refundedAmount = refunded.reduce((total, payment) => total + Number(payment.refundAmount || payment.amount || 0), 0);

  const summaryCards = [
    { label: 'Captured volume', value: formatCurrencyFixed(capturedAmount), hint: `${captured.length} successful`, Icon: CheckCircle2, tone: '#059669' },
    { label: 'In progress', value: String(pendingCount), hint: 'Awaiting final status', Icon: Clock3, tone: '#b45309' },
    { label: 'Failed', value: String(failedCount), hint: 'Needs review', Icon: XCircle, tone: '#dc2626' },
    { label: 'Refunded', value: formatCurrencyFixed(refundedAmount), hint: `${refunded.length} transactions`, Icon: Activity, tone: '#7c3aed' },
  ];

  return (
    <section style={{ display: 'grid', gap: '20px' }}>
      <header className="glass-panel" style={{
        padding: '22px 24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px',
        background: 'linear-gradient(125deg, var(--surface-soft), rgba(255, 96, 65, 0.10))',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: 46, height: 46, display: 'grid', placeItems: 'center', borderRadius: 14, color: 'var(--coral)', background: 'var(--surface)' }}>
            <CreditCard size={22} />
          </div>
          <div>
            <div className="eyebrow">Admin · Finance control</div>
            <h1 className="display" style={{ margin: '3px 0 0', fontSize: 'clamp(1.5rem, 3vw, 2rem)' }}>Payment activity</h1>
          </div>
        </div>
        <button type="button" className="button button-quiet" onClick={onRefresh}>
          <RefreshCw size={16} /> Refresh transactions
        </button>
      </header>

      <div role="note" style={{ padding: '12px 16px', borderRadius: 12, border: '1px solid rgba(245, 158, 11, 0.35)', background: 'rgba(245, 158, 11, 0.10)', color: 'var(--cloud)' }}>
        <strong>TEST / DEMO MODE</strong> · These figures summarize payment records returned by the backend. No live revenue is represented here.
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}>
        {summaryCards.map(({ label, value, hint, Icon, tone }) => (
          <article key={label} className="glass-panel" style={{ padding: '18px', display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="muted" style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase' }}>{label}</span>
              <Icon size={18} color={tone} />
            </div>
            <strong style={{ fontFamily: 'var(--serif)', fontSize: 25, color: tone }}>{value}</strong>
            <span className="muted" style={{ fontSize: 12 }}>{hint}</span>
          </article>
        ))}
      </div>

      <div className="glass-panel" style={{ padding: '18px', display: 'grid', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'end', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18 }}>Transactions</h2>
            <span className="muted" style={{ fontSize: 13 }}>{filteredPayments.length} of {payments.length} records · Select a row for details</span>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <label style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Search size={16} style={{ position: 'absolute', left: 10, color: 'var(--muted)' }} />
              <input
                aria-label="Search payments"
                placeholder="Reference, order, user..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                style={{ minWidth: 220, padding: '9px 12px 9px 34px', borderRadius: 9, border: '1px solid var(--field-border)', background: 'var(--field-background)', color: 'var(--cloud)' }}
              />
            </label>
            <select aria-label="Filter payment status" value={filter} onChange={(event) => setFilter(event.target.value)} style={{ padding: '9px 12px', borderRadius: 9, border: '1px solid var(--field-border)', background: 'var(--field-background)', color: 'var(--cloud)' }}>
              <option value="ALL">All statuses</option>
              {statusOptions.map((status) => <option key={status} value={status}>{status.replace(/^TEST_/, '').replace(/_/g, ' ')}</option>)}
            </select>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', minWidth: 850, borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--line)' }}>
                {['Booking reference', 'Order / payment', 'Amount', 'Status', 'Created', 'Mode'].map((heading) => (
                  <th key={heading} style={{ padding: '11px 10px', textAlign: 'left', color: 'var(--muted)', fontSize: 12, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredPayments.length === 0 ? (
                <tr><td colSpan={6} style={{ padding: '34px 12px', textAlign: 'center' }} className="muted">No payment records match these filters.</td></tr>
              ) : filteredPayments.map((payment) => {
                const tone = statusTone(payment.status);
                const selected = selectedPayment?.id === payment.id;
                return (
                  <tr
                    key={payment.id}
                    tabIndex={0}
                    aria-label={`View payment ${payment.bookingReference}`}
                    onClick={() => setSelectedPayment(payment)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setSelectedPayment(payment);
                      }
                    }}
                    style={{ borderBottom: '1px solid var(--line)', cursor: 'pointer', background: selected ? 'var(--surface-soft)' : undefined }}
                  >
                    <td style={{ padding: '13px 10px', fontWeight: 700 }}>{payment.bookingReference || '—'}<span className="muted" style={{ display: 'block', fontSize: 11 }}>{payment.userId || 'Unknown user'}</span></td>
                    <td style={{ padding: '13px 10px', fontFamily: 'monospace', fontSize: 12 }}>{payment.providerOrderId || '—'}<span className="muted" style={{ display: 'block' }}>{payment.providerPaymentId || 'Payment not captured'}</span></td>
                    <td style={{ padding: '13px 10px', fontWeight: 700 }}>{formatCurrencyFixed(Number(payment.amount || 0))}</td>
                    <td style={{ padding: '13px 10px' }}><span style={{ ...tone, display: 'inline-block', padding: '5px 9px', borderRadius: 999, fontSize: 11, fontWeight: 800 }}>{String(payment.status || 'UNKNOWN').replace(/^TEST_/, '').replace(/_/g, ' ')}</span></td>
                    <td style={{ padding: '13px 10px', whiteSpace: 'nowrap', fontSize: 12 }}>{payment.createdAt ? new Date(payment.createdAt).toLocaleString() : '—'}</td>
                    <td style={{ padding: '13px 10px' }}>{payment.paymentMode || payment.gateway || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {selectedPayment && (
        <aside className="glass-panel" aria-label="Payment details" style={{ padding: 20, display: 'grid', gap: 14, borderLeft: '4px solid var(--coral)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div>
              <span className="eyebrow">Transaction details</span>
              <h2 style={{ margin: '3px 0 0', fontSize: 18 }}>{selectedPayment.bookingReference || selectedPayment.id}</h2>
            </div>
            <button type="button" className="button button-quiet" aria-label="Close payment details" onClick={() => setSelectedPayment(null)} style={{ minHeight: 34, padding: '0 10px' }}>Close</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            {[
              ['Payment ID', selectedPayment.providerPaymentId || 'Not captured'],
              ['Order ID', selectedPayment.providerOrderId || '—'],
              ['User ID', selectedPayment.userId || '—'],
              ['Gateway', selectedPayment.gateway || '—'],
              ['Currency', selectedPayment.currency || 'INR'],
              ['Updated', selectedPayment.updatedAt ? new Date(selectedPayment.updatedAt).toLocaleString() : '—'],
              ['Refund status', selectedPayment.refundStatus || '—'],
              ['Refund amount', selectedPayment.refundAmount == null ? '—' : formatCurrencyFixed(Number(selectedPayment.refundAmount))],
            ].map(([label, value]) => (
              <div key={label} style={{ display: 'grid', gap: 4 }}>
                <span className="muted" style={{ fontSize: 11, textTransform: 'uppercase', fontWeight: 700 }}>{label}</span>
                <span style={{ overflowWrap: 'anywhere', fontSize: 13 }}>{value}</span>
              </div>
            ))}
          </div>
          {selectedPayment.failureReason && <p style={{ margin: 0, color: 'var(--danger-text)' }}>Failure reason: {selectedPayment.failureReason}</p>}
        </aside>
      )}
    </section>
  );
};
