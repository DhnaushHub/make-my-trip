import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExternalLink, Globe, MapPin, Plane, Search, Train, Hotel, Bus, Car, X } from 'lucide-react';
import { resolvePlaceAndImage } from '../../services/search/googlePlaceSearch';
import { ResolvedPlace } from '../../types';
import { SafeImage } from './SafeImage';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [place, setPlace] = useState<ResolvedPlace | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  if (!isOpen) return null;

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    try {
      const resolved = await resolvePlaceAndImage(query.trim(), '', 'place');
      setPlace(resolved);
    } finally {
      setLoading(false);
    }
  };

  const quickNav = [
    { label: 'Flights', path: '/flights', icon: <Plane size={15} /> },
    { label: 'Rail & Trains', path: '/trains', icon: <Train size={15} /> },
    { label: 'Boutique Stays', path: '/hotels', icon: <Hotel size={15} /> },
    { label: 'Scenic Coaches', path: '/buses', icon: <Bus size={15} /> },
    { label: 'Electric Cabs', path: '/cabs', icon: <Car size={15} /> },
    { label: 'Curated Escapes', path: '/holidays', icon: <Globe size={15} /> },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global place search and command palette"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 85,
        display: 'grid',
        placeItems: 'center',
        padding: '18px',
        background: 'rgba(8,10,12,0.75)',
        backdropFilter: 'blur(14px)',
      }}
    >
      <div
        className="glass-panel animate-rise"
        style={{
          width: 'min(660px, 100%)',
          maxHeight: '90svh',
          overflowY: 'auto',
          padding: '22px',
          background: 'var(--night)',
          display: 'grid',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--mist)', fontSize: '13px', fontWeight: 700 }}>
            <Search size={15} /> LIVE PLACE & GOOGLE TRAVEL PALETTE (Ctrl+K)
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close search palette">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleLookup} style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type any city, island, or landmark (e.g., Kyoto, Munnar, Santorini)..."
            style={{
              flex: '1 1 220px',
              minWidth: 0,
              minHeight: '48px',
              padding: '0 14px',
              borderRadius: '13px',
              border: '1px solid var(--line)',
              background: 'var(--night-soft)',
              color: 'var(--cloud)',
            }}
          />
          <button type="submit" className="button button-coral" disabled={loading}>
            {loading ? 'Resolving...' : 'Search'}
          </button>
        </form>

        {place && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))',
              gap: '14px',
              padding: '14px',
              borderRadius: '16px',
              border: '1px solid var(--line)',
              background: 'var(--night-soft)',
              alignItems: 'center',
            }}
          >
            <SafeImage
              src={place.imageUrl}
              alt={place.displayName}
              fallbackLabel="Place"
              style={{ width: '100%', height: '130px', borderRadius: '12px' }}
            />
            <div style={{ display: 'grid', gap: '6px' }}>
              <strong style={{ fontFamily: 'var(--serif)', fontSize: '18px' }}>{place.displayName}</strong>
              <p className="muted" style={{ margin: 0, fontSize: '13px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                {place.summary}
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
                <button
                  type="button"
                  className="button button-coral"
                  style={{ minHeight: '34px', padding: '0 12px', fontSize: '12px' }}
                  onClick={() => {
                    navigate(`/flights?to=${encodeURIComponent(place.shortName)}`);
                    onClose();
                  }}
                >
                  Book Flight
                </button>
                <button
                  type="button"
                  className="button button-quiet"
                  style={{ minHeight: '34px', padding: '0 12px', fontSize: '12px' }}
                  onClick={() => {
                    navigate(`/hotels?city=${encodeURIComponent(place.shortName)}`);
                    onClose();
                  }}
                >
                  Find Hotels
                </button>
                <a
                  href={place.googleSearchUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="button button-quiet"
                  style={{ minHeight: '34px', padding: '0 12px', fontSize: '12px' }}
                >
                  Google Search <ExternalLink size={12} />
                </a>
                <a
                  href={place.googleMapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="button button-quiet"
                  style={{ minHeight: '34px', padding: '0 12px', fontSize: '12px' }}
                >
                  <MapPin size={12} /> Maps
                </a>
              </div>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {quickNav.map((item) => (
            <button
              key={item.path}
              type="button"
              className="button button-quiet"
              style={{ minHeight: '38px', padding: '0 14px', fontSize: '13px' }}
              onClick={() => {
                navigate(item.path);
                onClose();
              }}
            >
              {item.icon} {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
