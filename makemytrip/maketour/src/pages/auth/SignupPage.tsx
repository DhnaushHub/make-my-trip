import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LocateFixed, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useBooking } from '../../context/BookingContext';
import { PasswordInput } from '../../components/ui/PasswordInput';
import {
  COUNTRY_CODES,
  getDistrictsForState,
  INDIAN_STATES,
  TRAVEL_PREFERENCE_OPTIONS,
} from '../../data/indiaDistricts';

export const SignupPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [country, setCountry] = useState('India');
  const [stateName, setStateName] = useState('Tamil Nadu');
  const [district, setDistrict] = useState('');
  const [cityOrVillage, setCityOrVillage] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('English');
  const [travelPreferences, setTravelPreferences] = useState<string[]>(['Temples & Heritage']);
  const [locationConsent, setLocationConsent] = useState(false);
  const [coords, setCoords] = useState<{ lat: number | null; lon: number | null }>({ lat: null, lon: null });
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { signup } = useAuth();
  const { notify, detectLocation, isLocating } = useBooking();
  const navigate = useNavigate();

  const districtsForState = useMemo(() => getDistrictsForState(stateName), [stateName]);

  const togglePreference = (pref: string) => {
    setTravelPreferences((prev) =>
      prev.includes(pref) ? prev.filter((item) => item !== pref) : [...prev, pref]
    );
  };

  const handleDetectGps = async () => {
    try {
      const loc = await detectLocation();
      setLocationConsent(true);
      setCoords({ lat: loc.lat, lon: loc.lon });
      if (loc.city && !cityOrVillage) setCityOrVillage(loc.city);
      if (loc.country) setCountry(loc.country);
    } catch {
      // Notification handled cleanly by detectLocation
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!acceptedTerms) {
      setError('Please accept the Terms of Service and Privacy Policy to continue.');
      return;
    }
    if (!/^[0-9]{10}$/.test(phone.trim())) {
      setError('Mobile number must be exactly 10 digits.');
      return;
    }
    if (password.length < 10) {
      setError('Password must be at least 10 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await signup({
        name,
        email,
        phone,
        countryCode,
        password,
        country,
        state: stateName,
        district,
        cityOrVillage,
        locationConsent,
        latitude: locationConsent ? coords.lat : null,
        longitude: locationConsent ? coords.lon : null,
        preferredLanguage,
        travelPreferences,
      });
      notify('Account created! Welcome to MakeMyTrip.', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="section shell" style={{ display: 'grid', placeItems: 'center', minHeight: '78svh' }}>
      <div className="glass-panel animate-rise" style={{ width: 'min(620px, 100%)', padding: '30px', display: 'grid', gap: '18px' }}>
        <div>
          <span className="pill-badge"><span className="pill-dot live" /> Create Traveler Account</span>
          <h1 style={{ margin: '14px 0 6px', fontFamily: 'var(--serif)', fontSize: '30px', color: 'var(--cloud)' }}>
            Sign Up
          </h1>
          <p className="muted" style={{ margin: 0, fontSize: '14px' }}>
            Create your account to manage flights, trains, buses, cabs, boutique stays, restaurant reservations, and personalized Tamil Nadu, Kerala &amp; All-India suggestions.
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
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '12px' }}>
            <div className="field">
              <label htmlFor="su-name">Full name</label>
              <input id="su-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Aravind Natarajan" required />
            </div>
            <div className="field">
              <label htmlFor="su-email">Email address</label>
              <input id="su-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap: '12px' }}>
            <div className="field">
              <label htmlFor="su-cc">Country code</label>
              <select id="su-cc" value={countryCode} onChange={(e) => setCountryCode(e.target.value)}>
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>{c.label}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="su-phone">Mobile number (10 digits)</label>
              <input
                id="su-phone"
                type="tel"
                pattern="[0-9]{10}"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="9876543210"
                required
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '12px' }}>
            <div className="field">
              <label htmlFor="su-country">Country</label>
              <input id="su-country" value={country} onChange={(event) => setCountry(event.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="su-language">Preferred language</label>
              <select id="su-language" value={preferredLanguage} onChange={(event) => setPreferredLanguage(event.target.value)}>
                <option>English</option>
                <option>Tamil</option>
                <option>Malayalam</option>
                <option>Hindi</option>
                <option>Telugu</option>
                <option>Kannada</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 170px), 1fr))', gap: '12px' }}>
            <div className="field">
              <label htmlFor="su-state">State / UT</label>
              <input
                id="su-state"
                list="india-states-list"
                value={stateName}
                onChange={(event) => {
                  setStateName(event.target.value);
                  setDistrict('');
                }}
                placeholder="Tamil Nadu / Kerala"
              />
              <datalist id="india-states-list">
                {INDIAN_STATES.map((st) => <option key={st} value={st} />)}
              </datalist>
            </div>
            <div className="field">
              <label htmlFor="su-district">District {districtsForState.length > 0 ? `(${districtsForState.length})` : ''}</label>
              {districtsForState.length > 0 ? (
                <select id="su-district" value={district} onChange={(e) => setDistrict(e.target.value)}>
                  <option value="">Select {stateName} district</option>
                  {districtsForState.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              ) : (
                <input id="su-district" value={district} onChange={(event) => setDistrict(event.target.value)} placeholder="District name" />
              )}
            </div>
            <div className="field">
              <label htmlFor="su-city">City / Town / Village</label>
              <input id="su-city" value={cityOrVillage} onChange={(event) => setCityOrVillage(event.target.value)} placeholder="Thanjavur / Kochi" />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '12px' }}>
            <div className="field">
              <label htmlFor="su-pw">Password (10–72 characters)</label>
              <PasswordInput
                id="su-pw"
                autoComplete="new-password"
                minLength={10}
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 10 characters"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="su-cpw">Confirm Password</label>
              <PasswordInput
                id="su-cpw"
                autoComplete="new-password"
                minLength={10}
                maxLength={72}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                required
              />
            </div>
          </div>

          <div className="field">
            <label>Travel interests (optional)</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {TRAVEL_PREFERENCE_OPTIONS.map((pref) => {
                const selected = travelPreferences.includes(pref);
                return (
                  <button
                    key={pref}
                    type="button"
                    onClick={() => togglePreference(pref)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '999px',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      border: selected ? '1px solid var(--coral)' : '1px solid var(--line)',
                      background: selected ? 'var(--coral)' : 'var(--control-background)',
                      color: selected ? '#ffffff' : 'var(--cloud)',
                    }}
                  >
                    {pref}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px', padding: '10px 12px', borderRadius: '12px', border: '1px solid var(--line)', background: 'var(--surface-soft)' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--cloud)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={locationConsent}
                onChange={(event) => setLocationConsent(event.target.checked)}
                style={{ accentColor: 'var(--coral)' }}
              />
              <span>Share location for personalized nearby suggestions</span>
            </label>
            <button type="button" className="button button-quiet" style={{ minHeight: '34px', padding: '0 12px', fontSize: '12px' }} onClick={handleDetectGps} disabled={isLocating}>
              <LocateFixed size={13} /> {isLocating ? 'Locating...' : 'Detect GPS'}
            </button>
          </div>

          <label style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '13px', color: 'var(--silver)', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(event) => setAcceptedTerms(event.target.checked)}
              style={{ marginTop: '3px', accentColor: 'var(--coral)' }}
            />
            <span>
              I agree to the{' '}
              <Link to="/info/terms" style={{ color: 'var(--accent-text)', textDecoration: 'underline', fontWeight: 600 }}>Terms of Service</Link> and{' '}
              <Link to="/info/privacy" style={{ color: 'var(--accent-text)', textDecoration: 'underline', fontWeight: 600 }}>Privacy Policy</Link>.
            </span>
          </label>

          <button type="submit" className="button button-coral" disabled={submitting}>
            <UserPlus size={16} /> {submitting ? 'Creating account...' : 'Sign Up'}
          </button>
        </form>

        <div style={{ fontSize: '13.5px', color: 'var(--silver)', paddingTop: '6px', borderTop: '1px solid var(--line)' }}>
          Already have an account?{' '}
          <Link to="/auth/login" style={{ color: 'var(--accent-text)', fontWeight: 700 }}>Sign In</Link>
        </div>
      </div>
    </section>
  );
};
