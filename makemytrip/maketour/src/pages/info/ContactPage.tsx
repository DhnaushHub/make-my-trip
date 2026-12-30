import React, { useState } from 'react';
import { Mail, MapPin, Phone, Send } from 'lucide-react';
import { useBooking } from '../../context/BookingContext';

export const ContactPage: React.FC = () => {
  const { notify } = useBooking();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Booking / Cancellation Query');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    notify('Your inquiry has been logged in this demo support desk.', 'success');
    setMessage('');
  };

  return (
    <section className="section shell" style={{ display: 'grid', gap: '24px' }}>
      <div>
        <span className="eyebrow">Traveler Desk</span>
        <h1 className="display" style={{ marginTop: '10px', fontSize: 'clamp(2rem, 4vw, 3rem)' }}>
          Contact MakeMyTrip Studio
        </h1>
        <p className="muted" style={{ maxWidth: '640px', marginTop: '8px' }}>
          Need assistance with flight itineraries, rail PNR demos, bus seat maps, cab pickups, hotel reservations, or dataset coverage across Tamil Nadu &amp; Kerala?
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '18px' }}>
        <form onSubmit={handleSubmit} className="glass-panel" style={{ padding: '24px', display: 'grid', gap: '14px' }}>
          <h2 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '22px' }}>Send a Message</h2>
          {submitted && (
            <div style={{ padding: '12px', borderRadius: '12px', background: 'rgba(95, 227, 176, 0.16)', color: 'var(--mint-text)', fontSize: '13.5px', fontWeight: 600 }}>
              Note received cleanly in sandbox mode (no automated email server configured). For urgent demo cancellation tests, open My Bookings.
            </div>
          )}
          <div className="field">
            <label htmlFor="ct-name">Your name</label>
            <input id="ct-name" value={name} onChange={(e) => setName(e.target.value)} required placeholder="Traveler name" />
          </div>
          <div className="field">
            <label htmlFor="ct-email">Email</label>
            <input id="ct-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" />
          </div>
          <div className="field">
            <label htmlFor="ct-topic">Category</label>
            <select id="ct-topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
              <option>Booking / Cancellation Query</option>
              <option>Demo Pricing &amp; Refunds</option>
              <option>Destination Coverage (TN &amp; Kerala)</option>
              <option>Account &amp; OTP Help</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="ct-msg">Message</label>
            <textarea id="ct-msg" value={message} onChange={(e) => setMessage(e.target.value)} required placeholder="Describe your route or booking reference..." />
          </div>
          <button type="submit" className="button button-coral">
            <Send size={15} /> Submit Inquiry
          </button>
        </form>

        <div className="glass-panel" style={{ padding: '24px', display: 'grid', gap: '16px', alignContent: 'start' }}>
          <h2 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '22px' }}>Regional Hubs</h2>
          <div style={{ display: 'grid', gap: '12px', fontSize: '14px', color: 'var(--silver)' }}>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
              <MapPin size={18} color="var(--coral)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <span><strong style={{ color: 'var(--cloud)' }}>South India Operations Hub:</strong> Chennai · Madurai · Coimbatore · Kochi · Thiruvananthapuram</span>
            </div>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
              <Mail size={18} color="var(--accent-text)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <span><strong style={{ color: 'var(--cloud)' }}>Demo Desk:</strong> support-demo@maketour.local</span>
            </div>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
              <Phone size={18} color="var(--accent-text)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <span><strong style={{ color: 'var(--cloud)' }}>Platform Hours:</strong> 24×7 Automated Search · IST (Asia/Kolkata) Schedules</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
