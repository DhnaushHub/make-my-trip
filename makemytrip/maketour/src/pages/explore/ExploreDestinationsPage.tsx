import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Compass,
  ExternalLink,
  GitBranch,
  Heart,
  Landmark,
  LocateFixed,
  MapPin,
  Mountain,
  Plane,
  Search,
  Sparkles,
  Train,
  Trees,
  Utensils,
  Waves,
} from 'lucide-react';
import {
  fetchPersonalizedRecommendations,
  fetchTourismDestinations,
  fetchTourismDistricts,
  fetchTourismStates,
  PersonalizedRecommendationItem,
  TourismStateInfo,
} from '../../services/tourism/tourismService';
import { TourismDestination } from '../../types';
import { getDistrictsForState, INDIAN_STATES, KERALA_DISTRICTS, TAMIL_NADU_DISTRICTS } from '../../data/indiaDistricts';
import { useAuth } from '../../context/AuthContext';
import { useBooking } from '../../context/BookingContext';
import { useWishlistStore } from '../../store/useWishlistStore';
import { TravelResultsSkeleton } from '../../components/loaders/TravelLoaders';
import { TouristGraphExplorer } from '../../components/map/TouristGraphExplorer';
import { useCardLimit, ViewMoreControl } from '../../components/ui/ViewMoreControl';

const CATEGORIES = [
  { key: 'all', label: 'All Categories' },
  { key: 'TEMPLE', label: 'Temples' },
  { key: 'HILL_STATION', label: 'Hill Stations' },
  { key: 'BEACH', label: 'Beaches' },
  { key: 'HISTORICAL', label: 'Historical' },
  { key: 'WATERFALL', label: 'Waterfalls' },
  { key: 'NATURE', label: 'Nature' },
  { key: 'PARK', label: 'Parks & Lakes' },
  { key: 'CULTURAL', label: 'Cultural' },
  { key: 'FOOD', label: 'Food Hubs' },
];

function categoryStyle(category?: string) {
  switch ((category || '').toUpperCase()) {
    case 'BEACH':
      return { Icon: Waves, bg: 'linear-gradient(135deg, rgba(11,109,124,0.22), rgba(138,216,230,0.34))' };
    case 'HILL_STATION':
      return { Icon: Mountain, bg: 'linear-gradient(135deg, rgba(13,122,88,0.22), rgba(95,227,176,0.28))' };
    case 'WATERFALL':
    case 'NATURE':
    case 'PARK':
      return { Icon: Trees, bg: 'linear-gradient(135deg, rgba(22,118,90,0.2), rgba(138,216,230,0.25))' };
    case 'TEMPLE':
    case 'HISTORICAL':
    case 'CULTURAL':
      return { Icon: Landmark, bg: 'linear-gradient(135deg, rgba(244,78,43,0.18), rgba(255,201,120,0.28))' };
    case 'FOOD':
      return { Icon: Utensils, bg: 'linear-gradient(135deg, rgba(154,79,0,0.2), rgba(255,201,120,0.3))' };
    default:
      return { Icon: Compass, bg: 'linear-gradient(135deg, rgba(11,109,124,0.18), rgba(244,78,43,0.16))' };
  }
}

export const ExploreDestinationsPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { geoLocation, detectLocation, isLocating, notify } = useBooking();
  const { toggleItem, hasItem } = useWishlistStore();

  const [selectedState, setSelectedState] = useState(params.get('state') || 'Tamil Nadu');
  const [selectedDistrict, setSelectedDistrict] = useState(params.get('district') || '');
  const [selectedCategory, setSelectedCategory] = useState(params.get('category') || 'all');
  const [query, setQuery] = useState(params.get('q') || '');
  const [viewMode, setViewMode] = useState<'grid' | 'graph'>('grid');

  const [statesList, setStatesList] = useState<TourismStateInfo[]>([]);
  const [districtsList, setDistrictsList] = useState<string[]>([]);
  const [destinations, setDestinations] = useState<TourismDestination[]>([]);
  const destinationLimit = useCardLimit(`${selectedState}|${selectedDistrict}|${selectedCategory}|${destinations.length}`);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const [recommendations, setRecommendations] = useState<PersonalizedRecommendationItem[]>([]);
  const [recCenterLabel, setRecCenterLabel] = useState('');

  useEffect(() => {
    fetchTourismStates().then(setStatesList).catch(() => undefined);
  }, []);

  useEffect(() => {
    let active = true;
    if (!selectedState) {
      setDistrictsList([]);
      return;
    }
    fetchTourismDistricts(selectedState)
      .then((res) => {
        if (!active) return;
        if (res.length > 0) setDistrictsList(res);
        else setDistrictsList(getDistrictsForState(selectedState));
      })
      .catch(() => {
        if (active) setDistrictsList(getDistrictsForState(selectedState));
      });
    return () => {
      active = false;
    };
  }, [selectedState]);

  useEffect(() => {
    let active = true;
    fetchPersonalizedRecommendations({
      lat: geoLocation?.lat ?? null,
      lon: geoLocation?.lon ?? null,
      state: geoLocation ? undefined : (user?.state || selectedState),
      district: geoLocation ? undefined : (user?.district || selectedDistrict),
      preference: user?.travelPreferences?.[0],
      limit: 6,
    })
      .then((res) => {
        if (!active) return;
        setRecommendations(res.items || []);
        const label = geoLocation?.city
          ? `${geoLocation.city} (Live GPS)`
          : [res.district, res.state].filter(Boolean).join(', ') || 'South India';
        setRecCenterLabel(label);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [geoLocation, user?.state, user?.district, user?.travelPreferences, selectedState, selectedDistrict]);

  const loadDirectory = async (nextPage = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchTourismDestinations({
        state: selectedState || undefined,
        district: selectedDistrict || undefined,
        category: selectedCategory === 'all' ? undefined : selectedCategory,
        q: query.trim() || undefined,
        page: nextPage,
        size: 60,
      });
      setDestinations(res.items || []);
      setTotalCount(res.total || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load destinations from database.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(0);
    void loadDirectory(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedState, selectedDistrict, selectedCategory]);

  const stateDropdownOptions = useMemo(() => {
    if (statesList.length > 0) return statesList.map((s) => s.state);
    return INDIAN_STATES;
  }, [statesList]);

  const handleStateChip = (st: string) => {
    setSelectedState(st);
    setSelectedDistrict('');
    const next = new URLSearchParams(params);
    if (st) next.set('state', st);
    else next.delete('state');
    next.delete('district');
    setParams(next);
  };

  const handleWishlistToggle = (d: TourismDestination) => {
    const added = toggleItem({
      id: d.id,
      name: d.name,
      region: [d.district, d.state].filter(Boolean).join(', '),
      imageUrl: d.imageUrl || '',
      price: 2999,
    });
    notify(added ? `${d.name} added to wishlist.` : `${d.name} removed from wishlist.`, 'info');
  };

  return (
    <section className="section shell" style={{ display: 'grid', gap: '26px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '16px', alignItems: 'flex-end' }}>
        <div>
          <div className="eyebrow">All-India Verified Geographical Directory · Tamil Nadu (38) &amp; Kerala (14)</div>
          <h1 className="display" style={{ marginTop: '10px', fontSize: 'clamp(2rem, 4.2vw, 3.5rem)' }}>
            Explore Destinations
          </h1>
          <p className="muted" style={{ maxWidth: '660px', margin: '8px 0 0' }}>
            Browse curated states, districts, villages, heritage temples, waterfalls, and hill stations backed by MongoDB and interactive route maps.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            className="button button-coral"
            disabled={isLocating}
            onClick={() => detectLocation().catch(() => undefined)}
            style={{ minHeight: '42px', padding: '0 16px', fontSize: '13px', whiteSpace: 'nowrap' }}
          >
            <LocateFixed size={15} />
            {isLocating ? 'Detecting GPS...' : geoLocation ? `GPS: ${geoLocation.city}` : 'Recommend Near Me'}
          </button>
          <button
            type="button"
            className={viewMode === 'grid' ? 'button button-quiet' : 'button button-coral'}
            onClick={() => setViewMode(viewMode === 'grid' ? 'graph' : 'grid')}
            style={{ minHeight: '42px', padding: '0 16px', fontSize: '13px', whiteSpace: 'nowrap' }}
          >
            <GitBranch size={15} />
            {viewMode === 'grid' ? 'Map & Graph View' : 'Directory Cards'}
          </button>
        </div>
      </div>

      {/* Personalized Recommendations Shelf */}
      {recommendations.length > 0 && (
        <div className="glass-panel" style={{ padding: '20px', display: 'grid', gap: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={17} color="var(--coral)" />
              <strong style={{ fontSize: '16px' }}>Personalized Near {recCenterLabel}</strong>
            </div>
            <span className="muted" style={{ fontSize: '12.5px' }}>
              Sorted by Haversine distance{user?.travelPreferences?.length ? ` · Interests: ${user.travelPreferences.join(', ')}` : ''}
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
            {recommendations.map((rec) => (
              <Link
                key={rec.destination.id}
                to={`/destinations/${rec.destination.id}`}
                style={{
                  padding: '14px',
                  borderRadius: '14px',
                  border: '1px solid var(--line)',
                  background: 'var(--surface-soft)',
                  display: 'grid',
                  gap: '6px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--accent-text)', textTransform: 'uppercase' }}>
                    {rec.destination.category}
                  </span>
                  <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--coral)' }}>
                    {rec.distanceKm} km away
                  </span>
                </div>
                <strong style={{ fontFamily: 'var(--serif)', fontSize: '16px', color: 'var(--cloud)' }}>
                  {rec.destination.name}
                </strong>
                <span className="muted" style={{ fontSize: '12px' }}>
                  {rec.destination.district}, {rec.destination.state}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filter Bar */}
      <form
        className="glass-panel"
        onSubmit={(e) => {
          e.preventDefault();
          void loadDirectory(0);
        }}
        style={{ padding: '18px', display: 'grid', gap: '14px' }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <button
            type="button"
            onClick={() => handleStateChip('Tamil Nadu')}
            className={selectedState === 'Tamil Nadu' ? 'button button-coral' : 'button button-quiet'}
            style={{ minHeight: '36px', padding: '0 14px', fontSize: '13px' }}
          >
            Tamil Nadu ({TAMIL_NADU_DISTRICTS.length} Districts)
          </button>
          <button
            type="button"
            onClick={() => handleStateChip('Kerala')}
            className={selectedState === 'Kerala' ? 'button button-coral' : 'button button-quiet'}
            style={{ minHeight: '36px', padding: '0 14px', fontSize: '13px' }}
          >
            Kerala ({KERALA_DISTRICTS.length} Districts)
          </button>
          <button
            type="button"
            onClick={() => handleStateChip('')}
            className={selectedState === '' ? 'button button-coral' : 'button button-quiet'}
            style={{ minHeight: '36px', padding: '0 14px', fontSize: '13px' }}
          >
            All States &amp; UTs
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', alignItems: 'end' }}>
          <div className="field">
            <label htmlFor="ex-state">State / Union Territory</label>
            <select
              id="ex-state"
              value={selectedState}
              onChange={(e) => {
                setSelectedState(e.target.value);
                setSelectedDistrict('');
              }}
            >
              <option value="">All India</option>
              {stateDropdownOptions.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="ex-district">District ({districtsList.length})</label>
            <select
              id="ex-district"
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              disabled={!selectedState && districtsList.length === 0}
            >
              <option value="">All Districts</option>
              {districtsList.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="ex-q">Search village, temple, hill station...</label>
            <input
              id="ex-q"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Thanjavur, Munnar, temple, waterfall..."
            />
          </div>
          <button type="submit" className="button button-coral">
            <Search size={16} /> Filter Places
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setSelectedCategory(c.key)}
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                border: selectedCategory === c.key ? '1px solid var(--coral)' : '1px solid var(--line)',
                background: selectedCategory === c.key ? 'var(--coral)' : 'var(--control-background)',
                color: selectedCategory === c.key ? '#fff' : 'var(--cloud)',
              }}
            >
              {c.label}
            </button>
          ))}
        </div>
      </form>

      {error && (
        <div className="glass-panel" style={{ padding: '18px', borderColor: 'rgba(244,78,43,0.4)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <span style={{ color: 'var(--danger-text)', fontWeight: 600 }}>{error}</span>
          <button type="button" className="button button-quiet" onClick={() => void loadDirectory(page)}>
            Retry
          </button>
        </div>
      )}

      {viewMode === 'graph' ? (
        <TouristGraphExplorer query={selectedDistrict || selectedState || 'Tamil Nadu'} />
      ) : loading ? (
        <TravelResultsSkeleton kind="HOLIDAY" count={6} />
      ) : destinations.length === 0 ? (
        <div className="glass-panel" style={{ padding: '42px', textAlign: 'center', display: 'grid', gap: '12px' }}>
          <Compass size={34} color="var(--accent-text)" style={{ marginInline: 'auto' }} />
          <h2 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '24px' }}>No matching destinations found</h2>
          <p className="muted" style={{ margin: 0 }}>
            Try selecting another district or clearing your keyword filter.
          </p>
          <div>
            <button
              type="button"
              className="button button-quiet"
              onClick={() => {
                setSelectedDistrict('');
                setSelectedCategory('all');
                setQuery('');
              }}
            >
              Reset Filters
            </button>
          </div>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <span className="muted" style={{ fontSize: '14px' }}>
              Showing <strong>{destinations.length}</strong> of <strong>{totalCount}</strong> verified dataset destinations
              {selectedState ? ` in ${selectedState}` : ''}
              {selectedDistrict ? ` · ${selectedDistrict}` : ''}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: '18px' }}>
            {destinations.slice(0, destinationLimit.limit).map((d) => {
              const { Icon, bg } = categoryStyle(d.category);
              const hasPhoto = Boolean(d.imageUrl && !imgErrors[d.id]);
              const saved = hasItem(d.name);

              return (
                <article
                  key={d.id}
                  className="unique-ticket-card"
                  style={{ display: 'grid', gridTemplateRows: '150px 1fr', borderRadius: '22px' }}
                >
                  <div style={{ position: 'relative', overflow: 'hidden', background: bg, display: 'grid', placeItems: 'center' }}>
                    {hasPhoto ? (
                      <img
                        src={d.imageUrl || ''}
                        alt={`${d.name}, ${d.state}`}
                        loading="lazy"
                        onError={() => setImgErrors((prev) => ({ ...prev, [d.id]: true }))}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <div style={{ display: 'grid', placeItems: 'center', gap: '6px', textAlign: 'center', padding: '12px' }}>
                        <Icon size={36} color="var(--accent-text)" strokeWidth={1.6} />
                        <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--accent-text)', letterSpacing: '0.08em' }}>
                          {d.category || 'DESTINATION'}
                        </span>
                      </div>
                    )}
                    <span
                      className="pill-badge"
                      style={{ position: 'absolute', top: '10px', left: '10px', fontSize: '11px', padding: '4px 10px' }}
                    >
                      {d.category}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleWishlistToggle(d)}
                      aria-label={saved ? `Remove ${d.name} from wishlist` : `Save ${d.name} to wishlist`}
                      style={{
                        position: 'absolute',
                        top: '10px',
                        right: '10px',
                        width: '36px',
                        height: '36px',
                        borderRadius: '50%',
                        border: '1px solid var(--line)',
                        background: 'var(--glass-heavy)',
                        color: saved ? 'var(--coral)' : 'var(--cloud)',
                        display: 'grid',
                        placeItems: 'center',
                        cursor: 'pointer',
                      }}
                    >
                      <Heart size={16} fill={saved ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  <div style={{ padding: '18px', display: 'grid', gap: '10px', alignContent: 'space-between' }}>
                    <div style={{ display: 'grid', gap: '6px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
                        <h2 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '21px' }}>{d.name}</h2>
                        {d.bestSeason && (
                          <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--mint-text)', whiteSpace: 'nowrap' }}>
                            {d.bestSeason}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--accent-text)' }}>
                        {d.townOrVillage && d.townOrVillage !== d.district ? `${d.townOrVillage}, ` : ''}
                        {d.district ? `${d.district} District, ` : ''}{d.state}
                      </div>
                      <p className="muted" style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.5 }}>
                        {d.description}
                      </p>
                      {d.popularAttractions && d.popularAttractions.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '2px' }}>
                          {d.popularAttractions.slice(0, 3).map((att: string) => (
                            <span
                              key={att}
                              style={{
                                padding: '3px 8px',
                                borderRadius: '8px',
                                fontSize: '11px',
                                background: 'var(--surface-soft)',
                                border: '1px solid var(--line)',
                                color: 'var(--silver)',
                              }}
                            >
                              {att}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'grid', gap: '8px', paddingTop: '8px', borderTop: '1px solid var(--line)' }}>
                      {d.latitude != null && d.longitude != null && (
                        <span className="muted" style={{ fontSize: '11.5px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                          <MapPin size={12} color="var(--coral)" /> {d.latitude.toFixed(4)}° N, {d.longitude.toFixed(4)}° E
                        </span>
                      )}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        <Link
                          to={`/destinations/${d.id}`}
                          className="button button-coral"
                          style={{ minHeight: '34px', padding: '0 12px', fontSize: '12px' }}
                        >
                          Details ↗
                        </Link>
                        <button
                          type="button"
                          className="button button-quiet"
                          style={{ minHeight: '34px', padding: '0 10px', fontSize: '12px' }}
                          onClick={() => navigate(`/flights?to=${encodeURIComponent(d.nearbyHub || d.name)}`)}
                        >
                          <Plane size={12} /> Flights
                        </button>
                        <button
                          type="button"
                          className="button button-quiet"
                          style={{ minHeight: '34px', padding: '0 10px', fontSize: '12px' }}
                          onClick={() => navigate(`/trains?to=${encodeURIComponent(d.nearbyHub || d.name)}`)}
                        >
                          <Train size={12} /> Trains
                        </button>
                        {d.latitude != null && d.longitude != null && (
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${d.latitude},${d.longitude}`}
                            target="_blank"
                            rel="noreferrer"
                            className="button button-quiet"
                            style={{ minHeight: '34px', padding: '0 10px', fontSize: '12px' }}
                          >
                            Map <ExternalLink size={11} />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          <ViewMoreControl
            total={destinations.length}
            visible={destinationLimit.limit}
            onViewMore={destinationLimit.showMore}
            onShowLess={destinationLimit.showLess}
            label="destinations"
          />
        </>
      )}
    </section>
  );
};
