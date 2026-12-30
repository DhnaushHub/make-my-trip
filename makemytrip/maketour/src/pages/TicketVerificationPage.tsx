import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle, XCircle, Clock, AlertTriangle } from 'lucide-react';

interface VerificationResponse {
  status: 'VALID' | 'CANCELLED' | 'INVALID' | 'PENDING';
  isDemo: boolean;
  bookingReference?: string;
  category?: string;
  travelDate?: string;
  bookingStatus?: string;
}

export const TicketVerificationPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [result, setResult] = useState<VerificationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const verifyToken = async () => {
      if (!token) {
        setError('No verification token provided.');
        setLoading(false);
        return;
      }
      try {
        const response = await fetch(`/api/tickets/verify/${token}`);
        const data = await response.json();
        setResult(data);
      } catch (err) {
        setError('Unable to verify ticket. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    void verifyToken();
  }, [token]);

  if (loading) {
    return (
      <section className="section shell" style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
        <div className="muted">Verifying ticket...</div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="section shell" style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', maxWidth: '500px' }}>
          <AlertTriangle size={48} style={{ color: 'var(--danger-text)', margin: '0 auto 16px' }} />
          <h2 style={{ color: 'var(--danger-text)' }}>Verification Error</h2>
          <p className="muted">{error}</p>
        </div>
      </section>
    );
  }

  const getStatusIcon = () => {
    if (!result) return null;
    switch (result.status) {
      case 'VALID':
        return <CheckCircle size={64} style={{ color: 'var(--success-text)' }} />;
      case 'CANCELLED':
        return <XCircle size={64} style={{ color: 'var(--danger-text)' }} />;
      case 'INVALID':
        return <XCircle size={64} style={{ color: 'var(--danger-text)' }} />;
      case 'PENDING':
        return <Clock size={64} style={{ color: 'var(--warning-text)' }} />;
      default:
        return <AlertTriangle size={64} style={{ color: 'var(--warning-text)' }} />;
    }
  };

  const getStatusMessage = () => {
    if (!result) return '';
    switch (result.status) {
      case 'VALID':
        return 'This ticket is VALID';
      case 'CANCELLED':
        return 'This ticket has been CANCELLED';
      case 'INVALID':
        return 'This ticket is INVALID';
      case 'PENDING':
        return 'This booking is PENDING confirmation';
      default:
        return 'Unknown status';
    }
  };

  const getStatusClass = () => {
    if (!result) return '';
    switch (result.status) {
      case 'VALID':
        return 'status-badge--confirmed';
      case 'CANCELLED':
      case 'INVALID':
        return 'status-badge--cancelled';
      case 'PENDING':
        return 'status-badge--pending';
      default:
        return '';
    }
  };

  return (
    <section className="section shell" style={{ display: 'grid', gap: '24px', maxWidth: '600px', margin: '0 auto' }}>
      <div style={{ textAlign: 'center' }}>
        <span className="eyebrow">TICKET VERIFICATION</span>
        <h1 className="display" style={{ marginTop: '8px' }}>Verify Demo Ticket</h1>
      </div>

      <div className="glass-panel" style={{ padding: '40px', textAlign: 'center' }}>
        {getStatusIcon()}
        <h2 style={{ marginTop: '16px', fontSize: '1.5rem' }}>{getStatusMessage()}</h2>
        <span className={`status-badge ${getStatusClass()}`} style={{ marginTop: '8px' }}>
          {result?.status}
        </span>

        {result && result.isDemo && (
          <div style={{ marginTop: '24px', padding: '12px', background: 'var(--warning-bg)', border: '1px solid rgba(154, 79, 0, 0.25)', borderRadius: '10px', fontSize: '14px' }}>
            <strong>⚠️ SAMPLE / DEMO TICKET</strong>
            <p className="muted" style={{ marginTop: '4px', marginBottom: 0 }}>
              This verification checks the platform's DEMO record, not a real provider's booking system.
            </p>
          </div>
        )}

        {result && result.bookingReference && (
          <div style={{ marginTop: '24px', textAlign: 'left' }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '12px' }}>Booking Details</h3>
            <div style={{ display: 'grid', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="muted">Reference:</span>
                <strong>{result.bookingReference}</strong>
              </div>
              {result.category && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span className="muted">Category:</span>
                  <strong>{result.category}</strong>
                </div>
              )}
              {result.travelDate && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span className="muted">Travel Date:</span>
                  <strong>{result.travelDate}</strong>
                </div>
              )}
              {result.bookingStatus && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span className="muted">Status:</span>
                  <strong>{result.bookingStatus}</strong>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="glass-panel" style={{ padding: '16px', fontSize: '13px', textAlign: 'center' }}>
        <p className="muted">
          This is a SAMPLE/DEMO verification for demonstration purposes only.
          It does not represent verification with real airlines, railways, bus operators, hotels, or restaurants.
        </p>
      </div>
    </section>
  );
};
