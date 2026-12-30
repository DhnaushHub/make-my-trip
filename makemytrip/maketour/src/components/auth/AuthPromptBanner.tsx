import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export const AuthPromptBanner: React.FC<{ message?: string }> = ({
  message = 'Sign in to sync your live bookings, seat slots, and notifications with the Spring Boot backend.',
}) => (
  <div
    className="glass-panel"
    style={{
      padding: '16px 20px',
      borderRadius: '18px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: '12px',
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
      <ShieldCheck size={20} color="var(--accent-text)" />
      <span style={{ fontSize: '14px' }}>{message}</span>
    </div>
    <div style={{ display: 'flex', gap: '10px' }}>
      <Link to="/auth/login" className="button button-quiet" style={{ minHeight: '38px', padding: '0 16px' }}>
        Sign in
      </Link>
      <Link to="/auth/signup" className="button button-coral" style={{ minHeight: '38px', padding: '0 16px' }}>
        Sign up
      </Link>
    </div>
  </div>
);
