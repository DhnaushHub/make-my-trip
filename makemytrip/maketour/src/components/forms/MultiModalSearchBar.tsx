import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass, ExternalLink, LocateFixed, Search } from 'lucide-react';
import { useBooking } from '../../context/BookingContext';
import { formatDateWithWeekday, isoDateOffset } from '../../utils/format';
import { buildGoogleTravelLinks } from '../../utils/geoMath';
import { loadSearchHistory, saveSearchHistoryItem, SearchHistoryItem } from '../../services/search/travelPreferences';
import { LocationAutocomplete } from '../search/LocationAutocomplete';

export type SearchTabKey = 'flights' | 'hotels' | 'trains' | 'buses' | 'cabs' | 'restaurants' | 'holidays';

interface MultiModalSearchBarProps {
  initialTab?: SearchTabKey;
  onTabChange?: (tab: SearchTabKey) => void;
}

const TABS: Array<{ key: SearchTabKey; label: string; icon: string }> = [
  { key: 'flights', label: 'Flights', icon: '✈' },
  { key: 'hotels', label: 'Stays', icon: '⌂' },
  { key: 'trains', label: 'Rail', icon: '↗' },
  { key: 'buses', label: 'Road', icon: '▰' },
  { key: 'cabs', label: 'Cabs', icon: '⌖' },
  { key: 'restaurants', label: 'Dining', icon: '✦' },
  { key: 'holidays', label: 'Escapes', icon: '✧' },
];

export const MultiModalSearchBar: React.FC<MultiModalSearchBarProps> = ({
  initialTab = 'flights',
  onTabChange,
}) => {
  const [activeTab, setActiveTab] = useState<SearchTabKey>(initialTab);
  const [from, setFrom] = useState('Mumbai');
  const [to, setTo] = useState('Goa');
  const [date, setDate] = useState(isoDateOffset(1));
  const [checkout, setCheckout] = useState(isoDateOffset(3));
  const [returnDate, setReturnDate] = useState('');
  const [travellers, setTravellers] = useState('2');
  const [rooms, setRooms] = useState('1');
  const [travelClass, setTravelClass] = useState('');
  const [vehicleCategory, setVehicleCategory] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [pickupTime, setPickupTime] = useState('10:00');
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>(loadSearchHistory);

  const navigate = useNavigate();
  const { detectLocation, isLocating, geoLocation, notify } = useBooking();

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const handleTab = (tab: SearchTabKey) => {
    setActiveTab(tab);
    onTabChange?.(tab);
  };

  const handleUseLocation = async () => {
    try {
      const loc = await detectLocation();
      if (activeTab === 'hotels' || activeTab === 'restaurants') {
        setTo(loc.city);
      } else {
        setFrom(loc.city);
      }
    } catch {
      // handled by context toast
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((activeTab === 'hotels' || activeTab === 'flights') && checkout && activeTab === 'hotels' && checkout <= date) {
      notify('Check-out date must be after check-in date.', 'error');
      return;
    }
    if (activeTab !== 'hotels' && activeTab !== 'restaurants' && from.trim().toLowerCase() === to.trim().toLowerCase()) {
      notify('Origin and destination must be different.', 'error');
      return;
    }

    setSearchHistory(
      saveSearchHistoryItem({
        from: activeTab === 'hotels' || activeTab === 'restaurants' ? '' : from.trim(),
        to: to.trim(),
        mode: activeTab,
        date,
        checkout: activeTab === 'hotels' ? checkout : undefined,
      })
    );
    const params = new URLSearchParams();
    if (activeTab !== 'hotels' && activeTab !== 'restaurants') params.set('from', from.trim());
    params.set(activeTab === 'hotels' || activeTab === 'restaurants' ? 'city' : 'to', to.trim());
    params.set('date', date);
    if (activeTab === 'hotels') {
      params.set('checkout', checkout);
      params.set('rooms', rooms);
      params.set('guests', travellers);
    }
    if (activeTab === 'flights' && returnDate) params.set('returnDate', returnDate);
    if (travelClass && (activeTab === 'flights' || activeTab === 'trains')) params.set('class', travelClass);
    if (activeTab === 'cabs') {
      params.set('time', pickupTime);
      if (vehicleCategory) params.set('vehicle', vehicleCategory);
    }
    if (activeTab === 'restaurants' && cuisine) params.set('cuisine', cuisine);
    params.set('travellers', travellers);

    navigate(`/${activeTab}?${params.toString()}`);
  };

  const googleLinks = buildGoogleTravelLinks(
    to || from,
    from,
    activeTab === 'flights'
      ? 'flight'
      : activeTab === 'hotels'
      ? 'hotel'
      : activeTab === 'trains'
      ? 'train'
      : activeTab === 'buses'
      ? 'bus'
      : activeTab === 'cabs'
      ? 'cab'
      : 'holiday'
  );

  const restoreSearch = (item: SearchHistoryItem) => {
    const tab = TABS.find((candidate) => candidate.key === item.mode);
    if (tab) {
      setActiveTab(tab.key);
      onTabChange?.(tab.key);
    }
    if (item.from) setFrom(item.from);
    setTo(item.to);
    setDate(item.date);
    if (item.checkout) setCheckout(item.checkout);
  };

  const showFrom = activeTab !== 'hotels' && activeTab !== 'restaurants';

  return (
    <div
      className="glass-panel"
      style={{
        padding: '20px',
        borderRadius: '24px',
        background: 'var(--glass-heavy)',
        position: 'relative',
      }}
    >
      <div
        role="tablist"
        aria-label="Travel modes"
        style={{
          display: 'flex',
          gap: '8px',
          paddingBottom: '14px',
          overflowX: 'auto',
          borderBottom: '1px solid var(--line)',
        }}
      >
        {TABS.map((t) => {
          const selected = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => handleTab(t.key)}
              style={{
                display: 'inline-flex',
                minHeight: '42px',
                alignItems: 'center',
                gap: '8px',
                padding: '0 15px',
                borderRadius: '12px',
                border: `1px solid ${selected ? 'rgba(184,221,225,0.32)' : 'transparent'}`,
                background: selected ? 'rgba(184,221,225,0.12)' : 'transparent',
                color: selected ? 'var(--cloud)' : 'var(--silver)',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              <span>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      <form
        onSubmit={handleSubmit}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))',
          gap: '12px',
          alignItems: 'end',
          paddingTop: '16px',
        }}
      >
        {showFrom && (
          <LocationAutocomplete
            id="search-from"
            label={activeTab === 'cabs' ? 'Pick-up location' : 'Leaving from'}
            value={from}
            onChange={setFrom}
            required
          />
        )}

        <LocationAutocomplete
          id="search-to"
          label={
            activeTab === 'hotels'
              ? 'Destination'
              : activeTab === 'restaurants'
              ? 'City or destination'
              : activeTab === 'holidays'
              ? 'Dreaming of'
              : 'Going to'
          }
          value={to}
          onChange={setTo}
          required
        />

        <div className="field">
          <label htmlFor="search-date">
            {activeTab === 'hotels' ? 'Check in' : activeTab === 'restaurants' ? 'Reservation date' : 'Departure date'} ({formatDateWithWeekday(date).split(',')[0]})
          </label>
          <input
            id="search-date"
            type="date"
            min={isoDateOffset(0)}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>

        {activeTab === 'hotels' && (
          <div className="field">
            <label htmlFor="search-checkout">Check out</label>
            <input
              id="search-checkout"
              type="date"
              min={date}
              value={checkout}
              onChange={(e) => setCheckout(e.target.value)}
              required
            />
          </div>
        )}

        {activeTab === 'flights' && (
          <div className="field">
            <label htmlFor="search-return">Return (optional)</label>
            <input
              id="search-return"
              type="date"
              min={date}
              value={returnDate}
              onChange={(e) => setReturnDate(e.target.value)}
            />
          </div>
        )}

        {activeTab === 'cabs' && (
          <div className="field">
            <label htmlFor="search-time">Pick-up time</label>
            <input id="search-time" type="time" value={pickupTime} onChange={(e) => setPickupTime(e.target.value)} />
          </div>
        )}

        <div className="field">
          <label htmlFor="search-travellers">{activeTab === 'restaurants' ? 'Guests' : 'Travellers'}</label>
          <select id="search-travellers" value={travellers} onChange={(e) => setTravellers(e.target.value)}>
            {[1, 2, 3, 4, 5, 6].map((count) => (
              <option key={count} value={String(count)}>
                {count} {activeTab === 'restaurants' ? 'guest' : 'traveller'}{count > 1 ? 's' : ''}
              </option>
            ))}
          </select>
        </div>

        {activeTab === 'hotels' && (
          <div className="field">
            <label htmlFor="search-rooms">Rooms</label>
            <select id="search-rooms" value={rooms} onChange={(e) => setRooms(e.target.value)}>
              {[1, 2, 3, 4].map((count) => (
                <option key={count} value={String(count)}>{count} room{count > 1 ? 's' : ''}</option>
              ))}
            </select>
          </div>
        )}

        {(activeTab === 'flights' || activeTab === 'trains') && (
          <div className="field">
            <label htmlFor="search-class">Class</label>
            <select id="search-class" value={travelClass} onChange={(e) => setTravelClass(e.target.value)}>
              <option value="">Any class</option>
              {activeTab === 'flights' ? (
                <>
                  <option value="Economy">Economy</option>
                  <option value="Business">Business</option>
                  <option value="First">First</option>
                </>
              ) : (
                <>
                  <option value="SL">Sleeper</option>
                  <option value="3A">3A</option>
                  <option value="2A">2A</option>
                  <option value="CC">Chair car</option>
                </>
              )}
            </select>
          </div>
        )}

        {activeTab === 'cabs' && (
          <div className="field">
            <label htmlFor="search-vehicle">Vehicle</label>
            <select id="search-vehicle" value={vehicleCategory} onChange={(e) => setVehicleCategory(e.target.value)}>
              <option value="">Any</option>
              <option value="Hatchback">Hatchback</option>
              <option value="Sedan">Sedan</option>
              <option value="SUV">SUV</option>
            </select>
          </div>
        )}

        {activeTab === 'restaurants' && (
          <div className="field">
            <label htmlFor="search-cuisine">Cuisine or name</label>
            <input id="search-cuisine" value={cuisine} onChange={(e) => setCuisine(e.target.value)} placeholder="Optional" />
          </div>
        )}

        <div className="search-form-actions">
          <button type="submit" className="button button-coral search-submit-btn">
            <Search size={16} /> Search {activeTab}
          </button>
          <button
            type="button"
            onClick={handleUseLocation}
            disabled={isLocating}
            className="button button-quiet search-gps-btn"
          >
            <LocateFixed size={16} />
            {isLocating
              ? 'Detecting GPS...'
              : geoLocation
              ? `GPS: ${geoLocation.city} (${geoLocation.nearestAirportCode})`
              : 'Use GPS'}
          </button>
        </div>
      </form>

      {(searchHistory.length > 0 || Boolean(to || from)) && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            marginTop: '14px',
            paddingTop: '12px',
            borderTop: '1px solid var(--line)',
            fontSize: '13px',
            color: 'var(--silver)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
            {searchHistory.length > 0 && (
              <>
                <span className="muted" style={{ fontSize: '12px', marginRight: '2px' }}>Recent searches</span>
                {searchHistory.slice(0, 4).map((item, index) => (
                  <button
                    key={`${item.mode}-${item.from}-${item.to}-${index}`}
                    type="button"
                    className="button button-quiet"
                    onClick={() => restoreSearch(item)}
                    style={{ minHeight: '34px', padding: '0 11px', fontSize: '12px' }}
                  >
                    {item.from ? `${item.from} → ` : ''}{item.to} · {item.mode}
                  </button>
                ))}
              </>
            )}
          </div>

          <a
            href={googleLinks.googleSearchUrl}
            target="_blank"
            rel="noreferrer"
            className="button button-quiet"
            style={{ minHeight: '34px', padding: '0 12px', fontSize: '12px' }}
          >
            <Compass size={13} /> Google Search "{to || from}" <ExternalLink size={12} />
          </a>
        </div>
      )}
    </div>
  );
};
