import React from 'react';
import { Link } from 'react-router-dom';

export const TermsPage: React.FC = () => (
  <section className="section shell" style={{ display: 'grid', gap: '20px', maxWidth: '820px' }}>
    <div className="eyebrow">Legal & Compliance</div>
    <h1 className="display" style={{ fontSize: 'clamp(2rem, 4vw, 3.2rem)' }}>Terms of Service</h1>
    <div className="glass-panel" style={{ padding: '26px', display: 'grid', gap: '14px', lineHeight: 1.7 }}>
      <p className="muted" style={{ margin: 0 }}>
        Welcome to MakeMyTrip. By creating an account or submitting a supported booking request, you agree to these Terms of Service.
      </p>
      <h2 style={{ margin: '8px 0 0', fontFamily: 'var(--serif)', fontSize: '20px' }}>1. Account & Authorization</h2>
      <p className="muted" style={{ margin: 0 }}>
        Accounts use an HttpOnly JWT cookie, revocable server-side sessions, and CSRF double-submit protection. Users must supply a
        valid email address and 10-digit phone number. Administrative privileges are role-restricted (`ADMIN`) and cannot
        be self-assigned during signup.
      </p>
      <h2 style={{ margin: '8px 0 0', fontFamily: 'var(--serif)', fontSize: '20px' }}>2. Booking Requests & Cancellations</h2>
      <p className="muted" style={{ margin: 0 }}>
        Supported flight, train, bus, and hotel requests use listings stored in the app database. Requests are not reservations,
        provider availability is not checked, and no payment is processed. You may review or cancel requests from{' '}
        <Link to="/bookings" style={{ color: 'var(--accent-text)', fontWeight: 700 }}>My Bookings</Link>.
      </p>
    </div>
  </section>
);

export const PrivacyPage: React.FC = () => (
  <section className="section shell" style={{ display: 'grid', gap: '20px', maxWidth: '820px' }}>
    <div className="eyebrow">Privacy & Geolocation</div>
    <h1 className="display" style={{ fontSize: 'clamp(2rem, 4vw, 3.2rem)' }}>Privacy Policy</h1>
    <div className="glass-panel" style={{ padding: '26px', display: 'grid', gap: '14px', lineHeight: 1.7 }}>
      <p className="muted" style={{ margin: 0 }}>
        Browser geolocation is requested only when you use a location feature. Coordinates and place names may be sent to
        external place-lookup services to resolve a destination.
      </p>
      <h2 style={{ margin: '8px 0 0', fontFamily: 'var(--serif)', fontSize: '20px' }}>1. Data We Process</h2>
      <p className="muted" style={{ margin: 0 }}>
        Profile information, authenticated search history, and booking requests are sent to the Spring Boot backend using
        an HttpOnly authentication cookie. Passwords are BCrypt-hashed server-side and never returned in API responses.
      </p>
      <h2 style={{ margin: '8px 0 0', fontFamily: 'var(--serif)', fontSize: '20px' }}>2. External Place Lookups</h2>
      <p className="muted" style={{ margin: 0 }}>
        Destination photographs and coordinates may be retrieved from Wikipedia and OpenStreetMap Nominatim for a place you search.
        Non-account preferences may be stored in this browser; authentication credentials are not stored in local storage.
      </p>
    </div>
  </section>
);

export const AboutPage: React.FC = () => (
  <section className="section shell" style={{ display: 'grid', gap: '20px', maxWidth: '820px' }}>
    <div className="eyebrow">Architecture</div>
    <h1 className="display" style={{ fontSize: 'clamp(2rem, 4vw, 3.2rem)' }}>About MakeMyTrip</h1>
    <div className="glass-panel" style={{ padding: '26px', display: 'grid', gap: '14px', lineHeight: 1.7 }}>
      <p className="muted" style={{ margin: 0 }}>
        Built with React, TypeScript, Zustand, and Three.js, MakeMyTrip pairs a 3D interface with Spring Boot REST APIs,
        MongoDB-backed listings, and external place metadata.
      </p>
      <div>
        <Link to="/" className="button button-coral">Return to Home ↗</Link>
      </div>
    </div>
  </section>
);
