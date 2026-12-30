import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  KeyRound,
  LocateFixed,
  LogOut,
  MailCheck,
  Shield,
  Smartphone,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useBooking } from '../../context/BookingContext';
import { NotificationsPanel } from '../../components/dashboard/NotificationsPanel';
import { PasswordInput } from '../../components/ui/PasswordInput';
import {
  changeUserPassword,
  sendEmailVerification,
  sendMobileOtp,
  verifyEmailCode,
  verifyMobileOtp,
} from '../../services/auth/authService';
import {
  COUNTRY_CODES,
  getDistrictsForState,
  INDIAN_STATES,
  TRAVEL_PREFERENCE_OPTIONS,
} from '../../data/indiaDistricts';
import { formatCurrency } from '../../utils/format';

export const DashboardPage: React.FC = () => {
  const { user, isAdmin, updateProfile, refreshProfile, logout, backendOnline } = useAuth();
  const { bookings, notify, detectLocation, isLocating } = useBooking();

  const [name, setName] = useState(user?.name || '');
  const [countryCode, setCountryCode] = useState(user?.countryCode || '+91');
  const [phone, setPhone] = useState(user?.phone || '');
  const [country, setCountry] = useState(user?.country || 'India');
  const [stateName, setStateName] = useState(user?.state || '');
  const [district, setDistrict] = useState(user?.district || '');
  const [cityOrVillage, setCityOrVillage] = useState(user?.cityOrVillage || '');
  const [preferredLanguage, setPreferredLanguage] = useState(user?.preferredLanguage || 'English');
  const [locationConsent, setLocationConsent] = useState(Boolean(user?.locationConsent));
  const [travelPreferences, setTravelPreferences] = useState<string[]>(user?.travelPreferences || []);

  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');

  const [emailCodeInput, setEmailCodeInput] = useState('');
  const [sandboxEmailCode, setSandboxEmailCode] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [sandboxOtp, setSandboxOtp] = useState('');

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setCountryCode(user.countryCode || '+91');
      setPhone(user.phone || '');
      setCountry(user.country || 'India');
      setStateName(user.state || '');
      setDistrict(user.district || '');
      setCityOrVillage(user.cityOrVillage || '');
      setPreferredLanguage(user.preferredLanguage || 'English');
      setLocationConsent(Boolean(user.locationConsent));
      setTravelPreferences(user.travelPreferences || []);
    }
  }, [user]);

  const districtsForState = useMemo(() => getDistrictsForState(stateName), [stateName]);

  const togglePref = (pref: string) => {
    setTravelPreferences((prev) => (prev.includes(pref) ? prev.filter((p) => p !== pref) : [...prev, pref]));
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProfile({
        name,
        phone,
        countryCode,
        country,
        state: stateName,
        district,
        cityOrVillage,
        locationConsent,
        preferredLanguage,
        travelPreferences,
      });
      notify('Traveler profile updated successfully.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update profile.', 'error');
    }
  };

  const handleDetectGps = async () => {
    try {
      const loc = await detectLocation();
      setLocationConsent(true);
      if (loc.city && !cityOrVillage) setCityOrVillage(loc.city);
      if (loc.country) setCountry(loc.country);
    } catch {
      // handled cleanly by detectLocation
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw !== confirmPw) {
      notify('New password and confirmation do not match.', 'error');
      return;
    }
    try {
      const msg = await changeUserPassword(oldPw, newPw);
      setOldPw('');
      setNewPw('');
      setConfirmPw('');
      notify(msg, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update password.', 'error');
    }
  };

  const handleSendEmailCode = async () => {
    try {
      const res = await sendEmailVerification();
      if (res.verificationCode) {
        setSandboxEmailCode(res.verificationCode);
        setEmailCodeInput(res.verificationCode);
      }
      notify(res.message, 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to send verification code.', 'error');
    }
  };

  const handleVerifyEmail = async () => {
    try {
      const res = await verifyEmailCode(emailCodeInput);
      await refreshProfile();
      setSandboxEmailCode('');
      notify(res.message, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Verification failed.', 'error');
    }
  };

  const handleSendOtp = async () => {
    try {
      const res = await sendMobileOtp();
      if (res.otpDemo) {
        setSandboxOtp(res.otpDemo);
        setOtpInput(res.otpDemo);
      }
      notify(res.message, 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to generate OTP.', 'error');
    }
  };

  const handleVerifyOtp = async () => {
    try {
      const res = await verifyMobileOtp(otpInput);
      await refreshProfile();
      setSandboxOtp('');
      notify(res.message, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'OTP verification failed.', 'error');
    }
  };

  return (
    <section className="section shell" style={{ display: 'grid', gap: '24px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
        <div>
          <span className="pill-badge">
            <span className={`pill-dot ${backendOnline ? 'live' : 'coral'}`} />
            Role: {user?.roll || user?.role || 'USER'} · {backendOnline ? 'Spring Boot Connected' : 'Session Ready'}
          </span>
          <h1 className="display" style={{ marginTop: '10px', fontSize: 'clamp(2rem, 4vw, 3rem)' }}>
            Hello, {user?.name}
          </h1>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          <Link to="/bookings" className="button button-coral">My Bookings ({bookings.length})</Link>
          {isAdmin && (
            <Link to="/admin" className="button button-quiet">
              <Shield size={16} color="var(--coral)" /> Admin Console
            </Link>
          )}
          <button type="button" className="button button-quiet" onClick={logout}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </div>

      {/* Email & Mobile OTP Verification Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '16px' }}>
        <div className="glass-panel" style={{ padding: '20px', display: 'grid', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MailCheck size={18} color="var(--accent-text)" />
              <strong style={{ fontSize: '16px' }}>Email Verification</strong>
            </div>
            <span className={`status-badge ${user?.emailVerified ? 'status-badge--confirmed' : 'status-badge--pending'}`}>
              {user?.emailVerified ? 'Verified' : 'Unverified'}
            </span>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: '13px' }}>{user?.email}</p>
          {!user?.emailVerified && (
            <div style={{ display: 'grid', gap: '8px' }}>
              {sandboxEmailCode && (
                <div style={{ padding: '8px 10px', borderRadius: '10px', background: 'var(--accent-soft)', color: 'var(--accent-text)', fontSize: '12px', fontWeight: 700 }}>
                  DEMO Sandbox Code: {sandboxEmailCode}
                </div>
              )}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button type="button" className="button button-quiet" style={{ minHeight: '38px', fontSize: '12.5px' }} onClick={handleSendEmailCode}>
                  Send Code
                </button>
                <input
                  value={emailCodeInput}
                  onChange={(e) => setEmailCodeInput(e.target.value)}
                  placeholder="Verification code"
                  style={{ flex: 1, minWidth: '120px', minHeight: '38px', padding: '0 10px', borderRadius: '10px', border: '1px solid var(--field-border)', background: 'var(--field-background)', color: 'var(--cloud)' }}
                />
                <button type="button" className="button button-coral" style={{ minHeight: '38px', fontSize: '12.5px' }} onClick={handleVerifyEmail} disabled={!emailCodeInput}>
                  Verify
                </button>
              </div>
            </div>
          )}
          {user?.emailVerified && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--mint-text)', fontSize: '13px', fontWeight: 600 }}>
              <CheckCircle2 size={15} /> Email verified for booking receipts
            </span>
          )}
        </div>

        <div className="glass-panel" style={{ padding: '20px', display: 'grid', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Smartphone size={18} color="var(--accent-text)" />
              <strong style={{ fontSize: '16px' }}>Mobile OTP Verification</strong>
            </div>
            <span className={`status-badge ${user?.mobileVerified ? 'status-badge--confirmed' : 'status-badge--pending'}`}>
              {user?.mobileVerified ? 'Verified' : 'Unverified'}
            </span>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: '13px' }}>
            {(user?.countryCode || '+91')} {user?.phone}
          </p>
          {!user?.mobileVerified && (
            <div style={{ display: 'grid', gap: '8px' }}>
              {sandboxOtp && (
                <div style={{ padding: '8px 10px', borderRadius: '10px', background: 'var(--accent-soft)', color: 'var(--accent-text)', fontSize: '12px', fontWeight: 700 }}>
                  DEMO Sandbox 6-digit OTP: {sandboxOtp}
                </div>
              )}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button type="button" className="button button-quiet" style={{ minHeight: '38px', fontSize: '12.5px' }} onClick={handleSendOtp}>
                  Send OTP
                </button>
                <input
                  value={otpInput}
                  maxLength={6}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="6-digit OTP"
                  style={{ flex: 1, minWidth: '110px', minHeight: '38px', padding: '0 10px', borderRadius: '10px', border: '1px solid var(--field-border)', background: 'var(--field-background)', color: 'var(--cloud)' }}
                />
                <button type="button" className="button button-coral" style={{ minHeight: '38px', fontSize: '12.5px' }} onClick={handleVerifyOtp} disabled={otpInput.length < 6}>
                  Verify OTP
                </button>
              </div>
            </div>
          )}
          {user?.mobileVerified && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--mint-text)', fontSize: '13px', fontWeight: 600 }}>
              <CheckCircle2 size={15} /> Mobile number verified
            </span>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))', gap: '18px' }}>
        {/* Full Profile Form */}
        <form onSubmit={handleProfileSave} className="glass-panel" style={{ padding: '22px', display: 'grid', gap: '13px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <UserCheck size={18} color="var(--accent-text)" />
              <h2 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '20px' }}>Traveler Profile</h2>
            </div>
            <button type="button" className="button button-quiet" style={{ minHeight: '34px', padding: '0 12px', fontSize: '12px' }} onClick={handleDetectGps} disabled={isLocating}>
              <LocateFixed size={13} /> {isLocating ? 'Locating...' : 'GPS'}
            </button>
          </div>
          <div className="field">
            <label htmlFor="pf-name">Full name</label>
            <input id="pf-name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))', gap: '10px' }}>
            <div className="field">
              <label htmlFor="pf-cc">Code</label>
              <select id="pf-cc" value={countryCode} onChange={(e) => setCountryCode(e.target.value)}>
                {COUNTRY_CODES.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="pf-phone">Phone (10 digits)</label>
              <input id="pf-phone" value={phone} maxLength={10} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} required />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 170px), 1fr))', gap: '10px' }}>
            <div className="field">
              <label htmlFor="pf-country">Country</label>
              <input id="pf-country" value={country} onChange={(e) => setCountry(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="pf-lang">Language</label>
              <select id="pf-lang" value={preferredLanguage} onChange={(e) => setPreferredLanguage(e.target.value)}>
                <option>English</option><option>Tamil</option><option>Malayalam</option><option>Hindi</option><option>Telugu</option><option>Kannada</option>
              </select>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 170px), 1fr))', gap: '10px' }}>
            <div className="field">
              <label htmlFor="pf-state">State / UT</label>
              <input id="pf-state" list="pf-states-list" value={stateName} onChange={(e) => { setStateName(e.target.value); setDistrict(''); }} />
              <datalist id="pf-states-list">
                {INDIAN_STATES.map((s) => <option key={s} value={s} />)}
              </datalist>
            </div>
            <div className="field">
              <label htmlFor="pf-district">District</label>
              {districtsForState.length > 0 ? (
                <select id="pf-district" value={district} onChange={(e) => setDistrict(e.target.value)}>
                  <option value="">Select district</option>
                  {districtsForState.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              ) : (
                <input id="pf-district" value={district} onChange={(e) => setDistrict(e.target.value)} />
              )}
            </div>
          </div>
          <div className="field">
            <label htmlFor="pf-city">City / Town / Village</label>
            <input id="pf-city" value={cityOrVillage} onChange={(e) => setCityOrVillage(e.target.value)} />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {TRAVEL_PREFERENCE_OPTIONS.map((pref) => {
              const active = travelPreferences.includes(pref);
              return (
                <button
                  key={pref}
                  type="button"
                  onClick={() => togglePref(pref)}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '999px',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: active ? '1px solid var(--coral)' : '1px solid var(--line)',
                    background: active ? 'var(--coral)' : 'var(--control-background)',
                    color: active ? '#ffffff' : 'var(--cloud)',
                  }}
                >
                  {pref}
                </button>
              );
            })}
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', color: 'var(--silver)', cursor: 'pointer' }}>
            <input type="checkbox" checked={locationConsent} onChange={(e) => setLocationConsent(e.target.checked)} style={{ accentColor: 'var(--coral)' }} />
            Enable personalized location recommendations
          </label>
          <button type="submit" className="button button-coral">Save Profile Changes</button>
        </form>

        {/* Change Password */}
        <form onSubmit={handlePasswordChange} className="glass-panel" style={{ padding: '22px', display: 'grid', gap: '14px', alignContent: 'start' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <KeyRound size={18} color="var(--accent-text)" />
            <h2 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '20px' }}>Security &amp; Password</h2>
          </div>
          <div className="field">
            <label htmlFor="pw-old">Current password</label>
            <PasswordInput id="pw-old" value={oldPw} onChange={(e) => setOldPw(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="pw-new">New password (10+ characters)</label>
            <PasswordInput id="pw-new" minLength={10} maxLength={72} value={newPw} onChange={(e) => setNewPw(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="pw-confirm">Confirm new password</label>
            <PasswordInput id="pw-confirm" minLength={10} maxLength={72} value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} required />
          </div>
          <button type="submit" className="button button-quiet">Update Password</button>
          <p className="muted" style={{ margin: 0, fontSize: '12px' }}>
            Changing password signs out your current session so you can re-authenticate cleanly.
          </p>
        </form>

        <NotificationsPanel />
      </div>

      {/* Recent Bookings Quick View */}
      <div className="glass-panel" style={{ padding: '22px', display: 'grid', gap: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '20px' }}>Recent Bookings</h2>
          <Link to="/bookings" style={{ color: 'var(--accent-text)', fontSize: '14px', fontWeight: 700 }}>Manage all</Link>
        </div>
        {bookings.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>No bookings yet. Search Flights, Trains, Buses, Cabs, Hotels, or Restaurants to begin.</p>
        ) : (
          bookings.slice(0, 5).map((b) => (
            <Link
              key={b.id}
              to={`/bookings/${b.id}`}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                padding: '12px',
                borderRadius: '14px',
                background: 'var(--surface-soft)',
                border: '1px solid var(--line)',
              }}
            >
              <div>
                <strong style={{ color: 'var(--cloud)' }}>{b.title || `${b.bookingType} · ${b.destination}`}</strong>
                <div className="muted" style={{ fontSize: '12.5px' }}>
                  {b.bookingReference || b.id} · {b.travelDate} · {b.status}
                </div>
              </div>
              <strong style={{ color: 'var(--accent-text)' }}>{b.price > 0 ? formatCurrency(b.price) : 'Table Reserve'}</strong>
            </Link>
          ))
        )}
      </div>
    </section>
  );
};
