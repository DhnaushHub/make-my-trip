import React from 'react';
import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export const NotFoundPage: React.FC = () => (
  <section className="section shell" style={{ minHeight: '68svh', display: 'grid', placeItems: 'center', textAlign: 'center' }}>
    <div className="glass-panel animate-rise" style={{ width: 'min(560px, 100%)', padding: '38px 28px', display: 'grid', justifyItems: 'center', gap: '16px' }}>
      <Compass size={42} color="var(--coral)" />
      <div className="eyebrow">404 · Route not found</div>
      <h1 className="display" style={{ margin: 0, fontSize: 'clamp(2.2rem, 7vw, 4.2rem)' }}>Let’s get you back.</h1>
      <p className="muted" style={{ maxWidth: '420px', margin: 0 }}>The page may have moved or the address may be incomplete.</p>
      <Link to="/" className="button button-coral">Return to explore</Link>
    </div>
  </section>
);
