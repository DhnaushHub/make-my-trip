import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Copy, KeyRound, Mail } from 'lucide-react';
import { forgotPassword, resetPassword } from '../../services/auth/authService';
import { useBooking } from '../../context/BookingContext';
import { PasswordInput } from '../../components/ui/PasswordInput';

export const PasswordRecoveryPage: React.FC = () => {
  const [mode, setMode] = useState<'forgot' | 'reset'>('forgot');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [sandboxToken, setSandboxToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const { notify } = useBooking();
  const navigate = useNavigate();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setMessage('');
    try {
      if (mode === 'forgot') {
        const result = await forgotPassword(email);
        setMessage(result.message);
        if (result.resetToken) {
          setSandboxToken(result.resetToken);
          setToken(result.resetToken);
        }
        notify(result.resetToken ? 'Sandbox recovery token ready.' : result.message, 'info');
      } else {
        if (password !== confirmPassword) {
          setError('New password and confirmation do not match.');
          setSubmitting(false);
          return;
        }
        await resetPassword(token, password);
        notify('Password updated successfully. You can now sign in.', 'success');
        navigate('/auth/login', { replace: true });
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to complete password recovery.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="section shell" style={{ display: 'grid', placeItems: 'center', minHeight: '72svh' }}>
      <div className="glass-panel animate-rise" style={{ width: 'min(490px, 100%)', padding: '30px', display: 'grid', gap: '18px' }}>
        <div>
          <span className="pill-badge"><KeyRound size={14} /> Account Recovery</span>
          <h1 style={{ margin: '14px 0 6px', fontFamily: 'var(--serif)', fontSize: '30px', color: 'var(--cloud)' }}>
            Reset your password
          </h1>
          <p className="muted" style={{ margin: 0, fontSize: '14px' }}>
            Generate a time-limited reset token (sandbox mode without SMTP) and set a new strong password.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <button
            type="button"
            className={`button ${mode === 'forgot' ? 'button-coral' : 'button-quiet'}`}
            onClick={() => setMode('forgot')}
          >
            1. Request Token
          </button>
          <button
            type="button"
            className={`button ${mode === 'reset' ? 'button-coral' : 'button-quiet'}`}
            onClick={() => setMode('reset')}
          >
            2. Reset Password
          </button>
        </div>

        {message && (
          <div style={{ padding: '12px', borderRadius: '12px', background: 'var(--accent-soft)', color: 'var(--accent-text)', fontSize: '13.5px', fontWeight: 600 }}>
            {message}
          </div>
        )}

        {sandboxToken && (
          <div style={{ padding: '12px', borderRadius: '12px', border: '1px dashed var(--coral)', background: 'var(--surface-soft)', display: 'grid', gap: '8px' }}>
            <span style={{ fontSize: '12px', color: 'var(--silver)', fontWeight: 600 }}>DEMO SANDBOX TOKEN (Valid 30 min)</span>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <code style={{ fontSize: '12.5px', color: 'var(--cloud)', wordBreak: 'break-all' }}>{sandboxToken}</code>
              <button
                type="button"
                className="button button-quiet"
                style={{ minHeight: '32px', padding: '0 10px', fontSize: '12px' }}
                onClick={() => {
                  setToken(sandboxToken);
                  setMode('reset');
                }}
              >
                <Copy size={12} /> Use Code
              </button>
            </div>
          </div>
        )}

        {error && (
          <div role="alert" style={{ padding: '12px', borderRadius: '12px', border: '1px solid rgba(244,78,43,0.55)', background: 'var(--danger-soft)', color: 'var(--danger-text)', fontSize: '14px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '14px' }}>
          {mode === 'forgot' ? (
            <div className="field">
              <label htmlFor="recovery-email">Email address</label>
              <input
                id="recovery-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="traveler@example.com"
                required
              />
            </div>
          ) : (
            <>
              <div className="field">
                <label htmlFor="reset-token">Recovery token / code</label>
                <input
                  id="reset-token"
                  value={token}
                  onChange={(event) => setToken(event.target.value)}
                  placeholder="Paste recovery token"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="reset-password">New password (10+ characters)</label>
                <PasswordInput
                  id="reset-password"
                  minLength={10}
                  maxLength={72}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 10 characters"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="reset-confirm">Confirm new password</label>
                <PasswordInput
                  id="reset-confirm"
                  minLength={10}
                  maxLength={72}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Re-enter new password"
                  required
                />
              </div>
            </>
          )}
          <button type="submit" className="button button-coral" disabled={submitting}>
            {mode === 'forgot' ? <Mail size={16} /> : <KeyRound size={16} />}
            {submitting ? 'Processing...' : mode === 'forgot' ? 'Generate recovery token' : 'Update password'}
          </button>
        </form>

        <Link to="/auth/login" style={{ color: 'var(--accent-text)', fontSize: '13.5px', fontWeight: 700, textAlign: 'center' }}>
          Back to Sign In
        </Link>
      </div>
    </section>
  );
};
