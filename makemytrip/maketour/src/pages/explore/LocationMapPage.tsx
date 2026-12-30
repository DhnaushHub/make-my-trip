import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, List, Loader2, MapPin, Navigation, RefreshCw, Search } from 'lucide-react';
import { locationApi, type MapDestination, type NearbyItem } from '../../services/location/locationApi';

// Leaflet's default marker icon paths break under Vite bundling — use inline SVG.
const pinIcon = (color: string) => L.divIcon({
  className: 'custom-pin',
  html: `<div style="width:14px;height:14px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${color};border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4)"></div>`,
  iconSize: [14, 14],
  iconAnchor: [7, 14],
});
const DEST_ICON = pinIcon('#0d9488');
const USER_ICON = pinIcon('#2563eb');
const ITEM_COLORS: Record<string, string> = { HOTEL: '#b45309', RESTAURANT: '#be123c', DESTINATION: '#0d9488' };

type Category = 'all' | 'destinations' | 'hotels' | 'restaurants';
type GeoState = 'idle' | 'locating' | 'granted' | 'denied' | 'unavailable' | 'timeout';

function FlyTo({ lat, lon }: { lat: number; lon: number }) {
  const map = useMap();
  useEffect(() => { map.flyTo([lat, lon], Math.max(map.getZoom(), 11), { duration: 0.6 }); }, [lat, lon, map]);
  return null;
}

function MapClickHandler({ onPick }: { onPick: (lat: number, lon: number) => void }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

export function LocationMapPage() {
  const [destinations, setDestinations] = useState<MapDestination[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<MapDestination | null>(null);
  const [center, setCenter] = useState<{ lat: number; lon: number } | null>(null);
  const [userLoc, setUserLoc] = useState<{ lat: number; lon: number } | null>(null);
  const [geoState, setGeoState] = useState<GeoState>('idle');
  const [geoNote, setGeoNote] = useState('');
  const [address, setAddress] = useState('');
  const [category, setCategory] = useState<Category>('all');
  const [radiusKm, setRadiusKm] = useState(100);
  const [nearby, setNearby] = useState<NearbyItem[]>([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [view, setView] = useState<'map' | 'list'>('map');
  const [query, setQuery] = useState('');
  const [routeInfo, setRouteInfo] = useState<{ km: number; mins?: number; type: string } | null>(null);

  useEffect(() => {
    locationApi.mapDestinations()
      .then(setDestinations)
      .catch(() => setError('Could not load destination coordinates.'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return destinations.filter((d) => !q || d.name.toLowerCase().includes(q)
      || (d.state ?? '').toLowerCase().includes(q));
  }, [destinations, query]);

  const pickDestination = useCallback((d: MapDestination) => {
    setSelected(d);
    setCenter({ lat: d.latitude, lon: d.longitude });
    setAddress(`${d.name}${d.state ? `, ${d.state}` : ''}`);
    setRouteInfo(null);
  }, []);

  const requestLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoState('unavailable');
      setGeoNote('Geolocation is not supported by this browser. You can still search destinations or click the map.');
      return;
    }
    setGeoState('locating');
    setGeoNote('Requesting location permission…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        setUserLoc(loc);
        setCenter(loc);
        setGeoState('granted');
        setGeoNote('Location access granted. Nearby places are shown for your area.');
        locationApi.reverseGeocode(loc.lat, loc.lon).then((r) => {
          const addr = (r.formattedAddress ?? r.placeName) as string | undefined;
          if (addr) setAddress(addr);
        });
      },
      (err) => {
        const state: GeoState = err.code === err.PERMISSION_DENIED ? 'denied'
          : err.code === err.POSITION_UNAVAILABLE ? 'unavailable' : 'timeout';
        setGeoState(state);
        setGeoNote(state === 'denied'
          ? 'Location permission was denied. Allow it in browser settings, search a destination, or click the map to pick a point.'
          : state === 'unavailable'
            ? 'Your location is unavailable. Try again or pick a location manually.'
            : 'Location request timed out. Try again or pick a location manually.');
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  }, []);

  const pickOnMap = useCallback(async (lat: number, lon: number) => {
    setCenter({ lat, lon });
    setSelected(null);
    setRouteInfo(null);
    const r = await locationApi.reverseGeocode(lat, lon);
    const addr = (r.formattedAddress ?? r.placeName) as string | undefined;
    setAddress(addr ?? `${lat.toFixed(4)}, ${lon.toFixed(4)}`);
    if (!addr) setGeoNote('Showing coordinates — address lookup unavailable.');
  }, []);

  const activeCenter = center ?? userLoc;
  useEffect(() => {
    if (!activeCenter) { setNearby([]); return; }
    setNearbyLoading(true);
    locationApi.nearby(activeCenter.lat, activeCenter.lon, radiusKm, category, 60)
      .then((r) => setNearby(r.items))
      .catch(() => setNearby([]))
      .finally(() => setNearbyLoading(false));
  }, [activeCenter?.lat, activeCenter?.lon, radiusKm, category]); // eslint-disable-line react-hooks/exhaustive-deps

  const computeRoute = async () => {
    if (!selected || !activeCenter) return;
    const r = await locationApi.routeDistance(activeCenter.lat, activeCenter.lon, selected.latitude, selected.longitude);
    if (r.available && r.distanceKm != null) {
      setRouteInfo({ km: r.distanceKm, mins: r.durationMinutes, type: 'ROAD_ROUTE' });
    } else {
      setRouteInfo({ km: r.straightLineKm ?? 0, mins: undefined, type: 'STRAIGHT_LINE_ESTIMATE_ONLY' });
    }
  };

  const categories: { id: Category; label: string }[] = [
    { id: 'all', label: 'All' }, { id: 'destinations', label: 'Destinations' },
    { id: 'hotels', label: 'Hotels' }, { id: 'restaurants', label: 'Restaurants' },
  ];

  return (
    <section className="section shell" style={{ display: 'grid', gap: '20px' }}>
      <div>
        <div className="eyebrow">OpenStreetMap &amp; Geolocation · SAMPLE / DEMO</div>
        <h1 className="display" style={{ marginTop: '10px', fontSize: 'clamp(2rem, 4vw, 3.2rem)', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <MapPin size={30} color="var(--accent-text)" /> Explore on Map
        </h1>
        <p className="muted" style={{ margin: '8px 0 0', maxWidth: '680px' }}>
          Interactive map of {destinations.length} Indian destinations with stored coordinates. Nearby listings are SAMPLE/DEMO catalogue data.
        </p>
      </div>

      <div className="location-map-layout">
        {/* Controls */}
        <aside className="glass-panel location-map-sidebar">
          <div className="field" style={{ position: 'relative' }}>
            <label htmlFor="map-dest-search">Filter map destinations</label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Search size={16} style={{ position: 'absolute', left: '12px', color: 'var(--silver)', pointerEvents: 'none' }} />
              <input
                id="map-dest-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search destination or state…"
                style={{ paddingLeft: '36px' }}
              />
            </div>
          </div>

          {query.trim() && (
            <div style={{ display: 'grid', gap: '6px', maxHeight: '160px', overflowY: 'auto' }}>
              {filtered.slice(0, 8).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => pickDestination(d)}
                  className="button button-quiet"
                  style={{ minHeight: '36px', padding: '6px 12px', justifyContent: 'space-between', fontSize: '12.5px', borderRadius: '10px' }}
                >
                  <span>{d.name}</span>
                  <span className="muted" style={{ fontSize: '11px' }}>{d.state}</span>
                </button>
              ))}
              {filtered.length === 0 && (
                <span className="muted" style={{ fontSize: '12px' }}>No matching destinations found.</span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={requestLocation}
            disabled={geoState === 'locating'}
            className="button button-coral"
            style={{ width: '100%' }}
          >
            {geoState === 'locating' ? <Loader2 size={16} style={{ animation: 'radarSpin 1s linear infinite' }} /> : <Crosshair size={16} />}
            Use My Location
          </button>

          {geoNote && <p className="muted" style={{ margin: 0, fontSize: '12.5px' }}>{geoNote}</p>}
          {address && (
            <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--accent-text)', fontWeight: 600, wordBreak: 'break-word' }}>
              📍 {address}
            </p>
          )}

          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={category === c.id ? 'button button-coral' : 'button button-quiet'}
                style={{ minHeight: '34px', padding: '0 12px', fontSize: '12px' }}
              >
                {c.label}
              </button>
            ))}
          </div>

          <label style={{ display: 'grid', gap: '6px', fontSize: '13px', color: 'var(--silver)' }}>
            <span style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Search radius</span>
              <strong style={{ color: 'var(--cloud)' }}>{radiusKm} km</strong>
            </span>
            <input
              type="range"
              min={10}
              max={500}
              step={10}
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--coral)' }}
            />
          </label>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setView('map')}
              className={view === 'map' ? 'button button-coral' : 'button button-quiet'}
              style={{ minHeight: '38px', fontSize: '13px' }}
            >
              Map
            </button>
            <button
              type="button"
              onClick={() => setView('list')}
              className={view === 'list' ? 'button button-coral' : 'button button-quiet'}
              style={{ minHeight: '38px', fontSize: '13px' }}
            >
              <List size={14} /> List ({nearby.length})
            </button>
          </div>

          {activeCenter && (
            <button
              type="button"
              onClick={() => setCenter({ ...activeCenter })}
              className="button button-quiet"
              style={{ minHeight: '36px', fontSize: '12.5px' }}
            >
              <RefreshCw size={13} /> Re-center map
            </button>
          )}
        </aside>

        {/* Map / list */}
        <div className="glass-panel location-map-stage">
          {loading ? (
            <div style={{ height: '100%', minHeight: '520px', display: 'grid', placeItems: 'center' }}>
              <Loader2 size={32} color="var(--accent-text)" style={{ animation: 'radarSpin 1s linear infinite' }} />
            </div>
          ) : error ? (
            <div style={{ height: '100%', minHeight: '520px', display: 'grid', placeItems: 'center', color: 'var(--danger-text)', padding: '20px', textAlign: 'center' }}>
              {error}
            </div>
          ) : view === 'map' ? (
            <MapContainer center={[22.5, 79]} zoom={5} style={{ width: '100%', height: '100%', minHeight: '520px' }} scrollWheelZoom>
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {center && <FlyTo lat={center.lat} lon={center.lon} />}
              <MapClickHandler onPick={pickOnMap} />
              {activeCenter && (
                <Circle
                  center={[activeCenter.lat, activeCenter.lon]}
                  radius={radiusKm * 1000}
                  pathOptions={{ color: '#0d9488', weight: 1, dashArray: '4 4', fillOpacity: 0.05 }}
                />
              )}
              {userLoc && (
                <Marker position={[userLoc.lat, userLoc.lon]} icon={USER_ICON}>
                  <Popup>You are here (browser location)</Popup>
                </Marker>
              )}
              {filtered.map((d) => (
                <Marker
                  key={d.id}
                  position={[d.latitude, d.longitude]}
                  icon={DEST_ICON}
                  eventHandlers={{ click: () => pickDestination(d) }}
                >
                  <Popup>
                    <div style={{ fontSize: '13px', color: '#18313b' }}>
                      <strong>{d.name}</strong>{d.state ? `, ${d.state}` : ''}
                      <br />{d.category ?? ''}{d.bestSeason ? ` · Best: ${d.bestSeason}` : ''}
                      <br /><Link to={`/destinations/${d.id}`} style={{ color: '#0b6d7c', fontWeight: 700, textDecoration: 'underline' }}>View details</Link>
                    </div>
                  </Popup>
                </Marker>
              ))}
              {nearby.map((n) => (
                <Marker
                  key={`${n.kind}-${n.id}`}
                  position={[n.lat, n.lon]}
                  icon={pinIcon(ITEM_COLORS[n.kind] ?? '#0d9488')}
                >
                  <Popup>
                    <div style={{ fontSize: '13px', color: '#18313b' }}>
                      <strong>{n.name}</strong><br />
                      {n.kind} · {n.distanceKm} km · <em>SAMPLE/DEMO</em>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          ) : (
            <div style={{ height: '100%', maxHeight: '620px', overflowY: 'auto', padding: '16px', display: 'grid', gap: '10px', alignContent: 'start' }}>
              {nearbyLoading && (
                <p className="muted" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
                  <Loader2 size={16} style={{ animation: 'radarSpin 1s linear infinite' }} /> Loading nearby…
                </p>
              )}
              {!nearbyLoading && nearby.length === 0 && (
                <p className="muted" style={{ margin: 0, fontSize: '14px' }}>
                  No listings with resolvable coordinates within {radiusKm} km. Pick a location or widen the radius.
                </p>
              )}
              {nearby.map((n) => (
                <button
                  key={`${n.kind}-${n.id}`}
                  type="button"
                  onClick={() => {
                    setCenter({ lat: n.lat, lon: n.lon });
                    setView('map');
                  }}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '12px 14px',
                    borderRadius: '14px',
                    border: '1px solid var(--line)',
                    background: 'var(--surface-soft)',
                    color: 'var(--cloud)',
                    cursor: 'pointer',
                    display: 'grid',
                    gap: '4px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', fontSize: '14px' }}>
                    <strong>{n.name}</strong>
                    <span style={{ color: 'var(--accent-text)', fontWeight: 700 }}>{n.distanceKm} km</span>
                  </div>
                  <div className="muted" style={{ fontSize: '12px' }}>
                    {n.kind} · {n.subtitle ?? n.category ?? ''} · SAMPLE/DEMO
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Selected destination panel */}
          {selected && (
            <div
              className="glass-panel"
              style={{
                position: 'absolute',
                bottom: '14px',
                left: '14px',
                right: '14px',
                maxWidth: '400px',
                background: 'var(--glass-heavy)',
                padding: '16px',
                zIndex: 450,
                display: 'grid',
                gap: '8px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                <div>
                  <strong style={{ fontFamily: 'var(--serif)', fontSize: '17px' }}>{selected.name}</strong>
                  <div className="muted" style={{ fontSize: '12px' }}>
                    {[selected.district, selected.state].filter(Boolean).join(', ')} · {selected.category}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close destination preview"
                  style={{ border: 0, background: 'transparent', color: 'var(--silver)', cursor: 'pointer', fontSize: '16px' }}
                >
                  ✕
                </button>
              </div>
              {selected.description && (
                <p className="muted" style={{ margin: 0, fontSize: '13px', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {selected.description}
                </p>
              )}
              {selected.bestSeason && (
                <div className="muted" style={{ fontSize: '12px' }}>Best season: {selected.bestSeason}</div>
              )}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
                <Link
                  to={`/destinations/${selected.id}`}
                  className="button button-coral"
                  style={{ minHeight: '34px', padding: '0 12px', fontSize: '12px' }}
                >
                  View details
                </Link>
                <button
                  type="button"
                  onClick={computeRoute}
                  className="button button-quiet"
                  style={{ minHeight: '34px', padding: '0 12px', fontSize: '12px' }}
                >
                  <Navigation size={13} /> Route distance
                </button>
              </div>
              {routeInfo && (
                <p style={{ margin: 0, fontSize: '12px', color: 'var(--accent-text)', fontWeight: 600 }}>
                  {routeInfo.type === 'ROAD_ROUTE'
                    ? `Road distance: ${routeInfo.km} km${routeInfo.mins ? ` · ~${routeInfo.mins} min` : ''}`
                    : `Straight-line estimate only: ${routeInfo.km} km (not a road route)`}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <style>{`
        .location-map-layout {
          display: grid;
          grid-template-columns: 320px minmax(0, 1fr);
          gap: 18px;
          align-items: start;
        }
        .location-map-sidebar {
          padding: 18px;
          display: grid;
          gap: 14px;
        }
        .location-map-stage {
          position: relative;
          min-height: 520px;
          height: clamp(520px, 68vh, 720px);
          overflow: hidden;
        }
        @media (max-width: 960px) {
          .location-map-layout {
            grid-template-columns: 1fr;
          }
          .location-map-stage {
            height: 460px;
            min-height: 460px;
          }
        }
      `}</style>
    </section>
  );
}

export default LocationMapPage;
