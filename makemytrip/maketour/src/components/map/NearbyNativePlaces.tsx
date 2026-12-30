import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass, ExternalLink, LocateFixed, MapPin, Sparkles, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useBooking } from '../../context/BookingContext';
import {
  fetchNearbyPlaces,
  NearbyCategory,
  NearbyPlace,
} from '../../services/location/nearbyPlacesService';
import { NearbyCardArt } from './NearbyCardArt';
import { useCardLimit, ViewMoreControl } from '../ui/ViewMoreControl';
import './NearbyNativePlaces.css';

const NATIVE_HUB_PRESETS = [
  { label: 'Mumbai', lat: 19.076, lon: 72.8777 },
  { label: 'New Delhi', lat: 28.6139, lon: 77.209 },
  { label: 'Bengaluru', lat: 12.9716, lon: 77.5946 },
  { label: 'Chennai', lat: 13.0827, lon: 80.2707 },
  { label: 'Kochi', lat: 9.9312, lon: 76.2673 },
];

export const NearbyNativePlaces: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const { geoLocation, detectLocation, isLocating } = useBooking();
  const navigate = useNavigate();

  const [category, setCategory] = useState<NearbyCategory>('all');
  const [selectedHub, setSelectedHub] = useState(NATIVE_HUB_PRESETS[0]);
  const [preferManualHub, setPreferManualHub] = useState(false);
  const [places, setPlaces] = useState<NearbyPlace[]>([]);
  const [loading, setLoading] = useState(false);

  const useLiveGeo = Boolean(geoLocation && !preferManualHub);
  const activeLat = useLiveGeo && geoLocation ? geoLocation.lat : selectedHub.lat;
  const activeLon = useLiveGeo && geoLocation ? geoLocation.lon : selectedHub.lon;
  const activeCity = useLiveGeo && geoLocation ? geoLocation.city : selectedHub.label;
  const nearbyLimit = useCardLimit(`${activeCity}|${category}`);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchNearbyPlaces(activeLat, activeLon, activeCity, category)
      .then((res) => {
        if (active) setPlaces(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeLat, activeLon, activeCity, category]);

  return (
    <div className="nearby-explorer glass-panel">
      <div className="nearby-header">
        <div>
          <span className="nearby-eyebrow">
            <Sparkles size={14} />
            Your city, a little closer
          </span>
          <h2 className="nearby-title">
            Explore Nearby <span>around {activeCity}</span>
          </h2>
          <p className="nearby-description">
            Find local landmarks, green escapes, stays and transit stops worth discovering.
          </p>
          <span className="pill-badge nearby-personalized">
            <User size={13} />
            {isAuthenticated && user
              ? `Personalized for ${user.name} · ${user.phone}`
              : 'Native Location Filter'}
          </span>
        </div>

        <div className="nearby-location-controls">
          <button
            type="button"
            className="button button-coral"
            onClick={() => {
              setPreferManualHub(false);
              detectLocation().catch(() => undefined);
            }}
            disabled={isLocating}
          >
            <LocateFixed size={15} />
            {isLocating ? 'Locating GPS...' : useLiveGeo && geoLocation ? `GPS: ${geoLocation.city}` : 'Use Live GPS'}
          </button>
          <select
            aria-label="Select native city preset"
            value={selectedHub.label}
            onChange={(e) => {
              const found = NATIVE_HUB_PRESETS.find((p) => p.label === e.target.value);
              if (found) {
                setSelectedHub(found);
                setPreferManualHub(true);
              }
            }}
            className="nearby-city-select"
          >
            {NATIVE_HUB_PRESETS.map((hub) => (
              <option key={hub.label} value={hub.label}>
                Native: {hub.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="nearby-categories">
        {(
          [
            { key: 'all', label: 'All Nearby' },
            { key: 'heritage', label: 'Heritage & Landmarks' },
            { key: 'nature', label: 'Nature & Parks' },
            { key: 'transit', label: 'Railway & Transit' },
            { key: 'stays', label: 'Local Stays' },
          ] as Array<{ key: NearbyCategory; label: string }>
        ).map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => setCategory(c.key)}
            className={`button nearby-category${category === c.key ? ' nearby-category-active button-coral' : ' button-quiet'}`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="nearby-place-grid">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton-shimmer nearby-place-skeleton" />
          ))}
        </div>
      ) : places.length === 0 ? (
        <div className="nearby-empty-state">
          <p className="muted">
            No places matched this filter around {activeCity}. Try switching to “All Nearby” or another native hub.
          </p>
        </div>
      ) : (
        <div className="nearby-place-grid">
          {places.slice(0, nearbyLimit.limit).map((p, index) => (
            <article
              key={p.id}
              className="nearby-place-card unique-ticket-card"
            >
              <div className="nearby-place-image">
                <NearbyCardArt category={p.category} variant={index} label={p.name} />
                <span className="nearby-distance">
                  {p.distanceKm} km away
                </span>
              </div>
              <div className="nearby-place-details">
                <span className="nearby-place-type">
                  {p.typeLabel}
                </span>
                <strong className="nearby-place-name">{p.name}</strong>
                <div className="nearby-place-actions">
                  <button
                    type="button"
                    className="button button-quiet"
                    onClick={() => navigate(`/cabs?from=${encodeURIComponent(activeCity)}&to=${encodeURIComponent(p.name)}`)}
                  >
                    <Compass size={12} /> Book Cab
                  </button>
                  <a
                    href={p.googleMapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="button button-quiet"
                  >
                    <MapPin size={12} /> Map <ExternalLink size={11} />
                  </a>
                </div>
              </div>
            </article>
          ))}
          <div style={{ gridColumn: '1 / -1' }}>
            <ViewMoreControl
              total={places.length}
              visible={nearbyLimit.limit}
              onViewMore={nearbyLimit.showMore}
              onShowLess={nearbyLimit.showLess}
              label="places"
            />
          </div>
        </div>
      )}
    </div>
  );
};
