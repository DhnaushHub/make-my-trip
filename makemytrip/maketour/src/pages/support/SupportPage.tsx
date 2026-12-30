import React from 'react';
import { useAuth } from '../../context/AuthContext';

export const SupportPage: React.FC = () => {
  const { backendOnline } = useAuth();

  return (
    <section className="section shell" style={{ display: 'grid', gap: '24px' }}>
      <div>
        <div className="eyebrow">24/7 Traveler Concierge</div>
        <h1 className="display" style={{ marginTop: '8px', fontSize: 'clamp(2rem, 4vw, 3.2rem)' }}>
          Support & Live Diagnostics
        </h1>
      </div>

      <div className="glass-panel" style={{ padding: '24px', display: 'grid', gap: '12px' }}>
        <span className="pill-badge">
          <span className={`pill-dot ${backendOnline ? 'live' : 'coral'}`} />
          Spring Boot API: {backendOnline ? 'Connected' : 'Offline'}
        </span>
        <p className="muted" style={{ margin: 0 }}>
          The app uses an HttpOnly authentication cookie, CSRF protection, and stores supported booking requests and notifications in MongoDB.
        </p>
      </div>

      <div className="glass-panel" style={{ padding: '24px', display: 'grid', gap: '12px', maxWidth: '640px' }}>
        <h2 style={{ margin: 0, fontFamily: 'var(--serif)' }}>Support workflow</h2>
        <p className="muted" style={{ margin: 0 }}>
          Live messaging and email delivery require an external support or SMTP provider. Until configured, do not submit sensitive payment or identity details here.
        </p>
      </div>
    </section>
  );
};
