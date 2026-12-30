import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, LogIn } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useBooking } from '../../context/BookingContext';
import { PasswordInput } from '../../components/ui/PasswordInput';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { login, backendOnline } = useAuth();
  const { notify } = useBooking();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from || '/dashboard';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login({ email, password });
      notify('Welcome back! You have successfully signed in.', 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="section shell" style={{ display: 'grid', placeItems: 'center', minHeight: '72svh' }}>
      <div className="glass-panel animate-rise" style={{ width: 'min(470px, 100%)', padding: '30px', display: 'grid', gap: '18px' }}>
        <div>
          <span className="pill-badge">
            <span className={`pill-dot ${backendOnline ? 'live' : 'coral'}`} />
            {backendOnline ? 'Backend authentication online' : 'Backend connection offline'}
          </span>
          <h1 style={{ margin: '14px 0 6px', fontFamily: 'var(--serif)', fontSize: '30px', color: 'var(--cloud)' }}>
            Sign in to MakeMyTrip
          </h1>
          <p className="muted" style={{ margin: 0, fontSize: '14px' }}>
            Access your bookings, search history, notifications, and traveler preferences.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            style={{
              padding: '12px',
              borderRadius: '12px',
              border: '1px solid rgba(244,78,43,0.55)',
              background: 'var(--danger-soft)',
              color: 'var(--danger-text)',
              fontSize: '14px',
              fontWeight: 500,
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '14px' }}>
          <div className="field">
            <label htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="traveler@example.com"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="login-password">Password</label>
            <PasswordInput
              id="login-password"
              autoComplete="current-password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
          </div>
          <button type="submit" className="button button-coral" disabled={submitting}>
            <LogIn size={16} /> {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <div style={{ display: 'grid', gap: '10px', fontSize: '13.5px', color: 'var(--silver)', paddingTop: '6px', borderTop: '1px solid var(--line)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <span>
              New traveler?{' '}
              <Link to="/auth/signup" style={{ color: 'var(--accent-text)', fontWeight: 700 }}>
                Sign Up
              </Link>
            </span>
            <Link to="/auth/forgot-password" style={{ color: 'var(--accent-text)', fontWeight: 700 }}>
              Forgot password?
            </Link>
          </div>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', justifyContent: 'flex-end', fontSize: '12px' }}>
            <Lock size={12} /> HttpOnly JWT + CSRF Token Protection
          </span>
        </div>
      </div>
    </section>
  );
};
