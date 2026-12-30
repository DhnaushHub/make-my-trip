import React from 'react';
import { ExternalLink, MapPin, Navigation } from 'lucide-react';
import { GeoLocationState, ResolvedPlace } from '../../types';
import { haversineDistanceKm } from '../../utils/format';

interface LiveRouteMapProps {
  origin?: ResolvedPlace | null;
  destination?: ResolvedPlace | null;
  geoLocation?: GeoLocationState | null;
}

export const LiveRouteMap: React.FC<LiveRouteMapProps> = ({
  origin,
  destination,
  geoLocation,
}) => {
  const lat1 = origin?.lat ?? geoLocation?.lat ?? 28.6139;
  const lon1 = origin?.lon ?? geoLocation?.lon ?? 77.209;
  const lat2 = destination?.lat ?? 35.6762;
  const lon2 = destination?.lon ?? 139.6503;

  const distKm = haversineDistanceKm(lat1, lon1, lat2, lon2);
  const originName = origin?.shortName || geoLocation?.city || 'Your Hub';
  const destName = destination?.shortName || 'Destination';

  // Map lat/lon roughly onto SVG viewport for live vector route preview
  const toSvg = (lat: number, lon: number) => ({
    x: ((lon + 180) / 360) * 560 + 20,
    y: ((90 - lat) / 180) * 200 + 20,
  });
  const p1 = toSvg(lat1, lon1);
  const p2 = toSvg(lat2, lon2);
  const midX = (p1.x + p2.x) / 2;
  const midY = Math.min(p1.y, p2.y) - 42;

  return (
    <div
      className="glass-panel"
      style={{ padding: '18px', display: 'grid', gap: '12px', borderRadius: '20px' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
          <Navigation size={16} color="var(--accent-text)" />
          <strong>Live Geolocation Vector</strong>
          <span className="muted">· {originName} → {destName} ({distKm.toLocaleString()} km)</span>
        </div>
        {destination?.googleMapsUrl && (
          <a
            href={destination.googleMapsUrl}
            target="_blank"
            rel="noreferrer"
            className="button button-quiet"
            style={{ minHeight: '34px', padding: '0 12px', fontSize: '12px' }}
          >
            <MapPin size={14} /> Open Google Maps <ExternalLink size={12} />
          </a>
        )}
      </div>

      <svg
        viewBox="0 0 600 240"
        style={{
          width: '100%',
          height: '180px',
          borderRadius: '14px',
          background: 'radial-gradient(circle at 50% 45%, #23343d, #17191c)',
          border: '1px solid var(--line)',
        }}
        role="img"
        aria-label={`Route arc from ${originName} to ${destName}`}
      >
        {/* Subtle graticule lines */}
        {[60, 120, 180].map((y) => (
          <line key={y} x1="0" y1={y} x2="600" y2={y} stroke="rgba(184,221,225,0.08)" strokeDasharray="4 6" />
        ))}
        {[120, 240, 360, 480].map((x) => (
          <line key={x} x1={x} y1="0" x2={x} y2="240" stroke="rgba(184,221,225,0.08)" strokeDasharray="4 6" />
        ))}
        <path
          d={`M ${p1.x} ${p1.y} Q ${midX} ${midY} ${p2.x} ${p2.y}`}
          fill="none"
          stroke="#f36b4a"
          strokeWidth="2.4"
          strokeDasharray="6 4"
        />
        <circle cx={p1.x} cy={p1.y} r="5.5" fill="#b8dde1" />
        <text x={p1.x + 10} y={p1.y + 4} fill="#f7f8fa" fontSize="11">
          {originName}
        </text>
        <circle cx={p2.x} cy={p2.y} r="6.5" fill="#f36b4a" />
        <text x={Math.min(510, p2.x + 10)} y={p2.y + 4} fill="#f7f8fa" fontSize="11">
          {destName}
        </text>
      </svg>
    </div>
  );
};
