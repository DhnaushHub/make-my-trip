import React from 'react';
import { Link } from 'react-router-dom';
import { Bell, Globe, LocateFixed, Moon, Shield, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useBooking } from '../../context/BookingContext';

export const SettingsPage: React.FC = () => {
  const { theme, setTheme } = useTheme();
  const { user, isAuthenticated, updateProfile } = useAuth();
  const { detectLocation, isLocating, notify } = useBooking();

  const toggleLocationConsent = async () => {
    if (!isAuthenticated || !user) return;
    try {
      await updateProfile({
        name: user.name,
        phone: user.phone,
        locationConsent: !user.locationConsent,
      });
      notify(`Location personalization ${!user.locationConsent ? 'enabled' : 'paused'}.`, 'info');
    } catch {
      notify('Unable to update location setting.', 'error');
    }
  };

  return (
    <section className="section shell" style={{ display: 'grid', gap: '24px' }}>
      <div>
        <span className="eyebrow">Platform Preferences</span>
        <h1 className="display" style={{ marginTop: '10px', fontSize: 'clamp(2rem, 4vw, 3rem)' }}>
          Settings &amp; Appearance
        </h1>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '18px' }}>
        <div className="glass-panel" style={{ padding: '22px', display: 'grid', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {theme === 'light' ? <Sun size={18} color="var(--coral)" /> : <Moon size={18} color="var(--accent-text)" />}
            <h2 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '20px' }}>Color Theme</h2>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: '14px' }}>
            Switch cleanly between crisp Daylight Coastal Light mode and Deep Coastal Dark mode across every card and map while keeping the 3D wave prominent.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <button
              type="button"
              className={`button ${theme === 'light' ? 'button-coral' : 'button-quiet'}`}
              onClick={() => setTheme('light')}
            >
              <Sun size={15} /> Light Mode
            </button>
            <button
              type="button"
              className={`button ${theme === 'dark' ? 'button-coral' : 'button-quiet'}`}
              onClick={() => setTheme('dark')}
            >
              <Moon size={15} /> Dark Mode
            </button>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '22px', display: 'grid', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Globe size={18} color="var(--accent-text)" />
            <h2 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '20px' }}>Location &amp; Privacy</h2>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: '14px' }}>
            Manage browser geolocation access for airport hub detection and nearby Tamil Nadu, Kerala &amp; Indian destination recommendations.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            <button type="button" className="button button-quiet" onClick={() => void detectLocation()} disabled={isLocating}>
              <LocateFixed size={15} /> {isLocating ? 'Detecting GPS...' : 'Detect Current Location'}
            </button>
            {isAuthenticated && user && (
              <button type="button" className="button button-quiet" onClick={toggleLocationConsent}>
                <Shield size={15} /> {user.locationConsent ? 'Disable Saved Consent' : 'Enable Saved Consent'}
              </button>
            )}
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '22px', display: 'grid', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Bell size={18} color="var(--accent-text)" />
            <h2 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '20px' }}>Account Controls</h2>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: '14px' }}>
            Manage email verification, mobile OTP, notifications, and stored search activity.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            <Link to="/dashboard" className="button button-quiet">Profile &amp; Verification</Link>
            <Link to="/notifications" className="button button-quiet">Notifications</Link>
          </div>
        </div>
      </div>
    </section>
  );
};
