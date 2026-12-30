import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import brandLogo from '../../assets/logos/skyluxe-logo.png';

export const Footer: React.FC = () => (
  <footer
    className="app-footer"
    style={{
      position: 'relative',
      zIndex: 2,
      padding: '54px 0 34px',
      borderTop: '1px solid var(--line)',
      background: 'var(--glass-heavy)',
      width: '100%',
    }}
  >
    <div className="shell">
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))',
          gap: '32px',
          paddingBottom: '36px',
        }}
      >
        <div style={{ display: 'grid', gap: '12px', alignContent: 'start' }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', width: 'fit-content' }}>
            <span
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '12px',
                background: 'rgba(255, 255, 255, 0.94)',
                padding: '3px',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <img
                src={brandLogo}
                alt="MakeMyTrip Logo"
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </span>
            <span style={{ fontFamily: 'var(--serif)', fontWeight: 800, letterSpacing: '0.13em' }}>
              MakeMyTrip
            </span>
          </Link>
          <p className="muted" style={{ margin: 0, fontSize: '14px', maxWidth: '280px' }}>
            Immersive destination discovery, nearby places, and travel options with local pricing.
          </p>
        </div>

        <div style={{ display: 'grid', gap: '8px', alignContent: 'start' }}>
          <h3 style={{ margin: '0 0 6px', fontSize: '15px' }}>Travel &amp; Discovery</h3>
          <Link className="footer-link" to="/explore">Explore India (TN &amp; Kerala)</Link>
          <Link className="footer-link" to="/map">Interactive Map</Link>
          <Link className="footer-link" to="/flights">Flights</Link>
          <Link className="footer-link" to="/trains">Rail &amp; Trains</Link>
          <Link className="footer-link" to="/buses">Scenic Coaches</Link>
          <Link className="footer-link" to="/cabs">Electric &amp; City Cabs</Link>
          <Link className="footer-link" to="/hotels">Boutique Stays</Link>
          <Link className="footer-link" to="/restaurants">Restaurants</Link>
        </div>

        <div style={{ display: 'grid', gap: '8px', alignContent: 'start' }}>
          <h3 style={{ margin: '0 0 6px', fontSize: '15px' }}>Account</h3>
          <Link className="footer-link" to="/dashboard">Profile &amp; Verification</Link>
          <Link className="footer-link" to="/bookings">My Bookings</Link>
          <Link className="footer-link" to="/wishlist">Saved Wishlist</Link>
          <Link className="footer-link" to="/notifications">Notifications</Link>
          <Link className="footer-link" to="/settings">Preferences &amp; Theme</Link>
          <Link className="footer-link" to="/auth/login">Sign in</Link>
          <Link className="footer-link" to="/auth/signup">Create account</Link>
        </div>

        <div style={{ display: 'grid', gap: '8px', alignContent: 'start' }}>
          <h3 style={{ margin: '0 0 6px', fontSize: '15px' }}>Legal &amp; Support</h3>
          <Link className="footer-link" to="/contact">Contact Us</Link>
          <Link className="footer-link" to="/info/terms">Terms of Service</Link>
          <Link className="footer-link" to="/info/privacy">Privacy Policy</Link>
          <Link className="footer-link" to="/info/about">About MakeMyTrip</Link>
          <Link className="footer-link" to="/support">Support Center</Link>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          paddingTop: '20px',
          borderTop: '1px solid var(--line)',
          color: 'var(--silver)',
          fontSize: '13px',
        }}
      >
        <span>© {new Date().getFullYear()} MakeMyTrip · Full-Stack DEMO Booking Platform</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '14px' }}>
          <span>
            Spring Boot 3 · MongoDB Atlas · Three.js · OpenStreetMap
          </span>
          <button
            type="button"
            className="button button-quiet"
            style={{ minHeight: '34px', padding: '0 12px', fontSize: '12px' }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <ArrowUp size={13} /> Back to top
          </button>
        </div>
      </div>
    </div>
  </footer>
);
