import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bus,
  Car,
  Compass,
  ExternalLink,
  Hotel as HotelIcon,
  MapPin,
  MessageSquarePlus,
  Plane,
  Star,
  Train,
  UtensilsCrossed,
} from 'lucide-react';
import {
  DestinationReviewItem,
  fetchDestinationDetails,
  postDestinationReview,
} from '../../services/tourism/tourismService';
import { NearbyServicesResponse, TourismDestination } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useBooking } from '../../context/BookingContext';
import { resolvePlaceAndImage } from '../../services/search/googlePlaceSearch';
import { LiveRouteMap } from '../../components/map/LiveRouteMap';
import { TicketSlotLoader } from '../../components/loaders/TravelLoaders';
import { formatCurrency } from '../../utils/format';

export const DestinationDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { geoLocation, notify } = useBooking();

  const [dest, setDest] = useState<TourismDestination | null>(null);
  const [nearbyServices, setNearbyServices] = useState<NearbyServicesResponse | null>(null);
  const [reviews, setReviews] = useState<DestinationReviewItem[]>([]);
  const [resolvedImg, setResolvedImg] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchDestinationDetails(id);
      setDest(data.destination);
      setNearbyServices(data.nearbyServices || null);
      setReviews(data.reviews || []);
      if (data.destination.imageUrl) {
        setResolvedImg(data.destination.imageUrl);
      } else {
        resolvePlaceAndImage(`${data.destination.name}, ${data.destination.state}, India`, '', 'place')
          .then((res) => {
            if (res?.imageUrl) setResolvedImg(res.imageUrl);
          })
          .catch(() => undefined);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load destination details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dest) return;
    if (!isAuthenticated) {
      notify('Please sign in to submit a traveler review.', 'info');
      navigate('/auth/login');
      return;
    }
    if (!comment.trim()) {
      notify('Write a brief note for your review.', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      const created = await postDestinationReview(dest.id, rating, comment.trim());
      setReviews((prev) => [created, ...prev]);
      setComment('');
      notify('Thank you! Your destination review has been saved.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <section className="section shell">
        <TicketSlotLoader kind="HOLIDAY" label="Loading verified destination details..." />
      </section>
    );
  }

  if (error || !dest) {
    return (
      <section className="section shell" style={{ maxWidth: '720px', display: 'grid', gap: '16px' }}>
        <div className="glass-panel" style={{ padding: '28px', display: 'grid', gap: '12px' }}>
          <h1 style={{ margin: 0, fontFamily: 'var(--serif)' }}>Destination Not Found</h1>
          <p className="muted" style={{ margin: 0 }}>{error || 'Requested destination could not be located.'}</p>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button type="button" className="button button-quiet" onClick={() => void loadData()}>Retry</button>
            <Link to="/explore" className="button button-coral">Browse All Destinations</Link>
          </div>
        </div>
      </section>
    );
  }

  const hub = dest.nearbyHub || dest.name;
  const resolvedPlace = dest.latitude != null && dest.longitude != null
    ? {
        query: dest.name,
        shortName: dest.name,
        displayName: `${dest.name}, ${dest.state}`,
        country: dest.country || 'India',
        lat: dest.latitude,
        lon: dest.longitude,
        imageUrl: resolvedImg,
        summary: dest.description || '',
        googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${dest.latitude},${dest.longitude}`,
        googleSearchUrl: `https://www.google.com/search?q=${encodeURIComponent(`${dest.name} ${dest.state} tourism`)}`,
        googleFlightsUrl: '',
        googleHotelsUrl: '',
        wikipediaUrl: '',
        coordinatesResolved: true,
        nearestHubCode: '',
        source: 'curated' as const,
      }
    : null;

  return (
    <section className="section shell" style={{ display: 'grid', gap: '24px' }}>
      <Link to="/explore" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--accent-text)', fontWeight: 700, fontSize: '14px' }}>
        <ArrowLeft size={16} /> Back to Explore Destinations
      </Link>

      {/* Hero Card */}
      <div className={resolvedImg ? 'glass-panel media-feature-card' : 'glass-panel'} style={resolvedImg ? undefined : { overflow: 'hidden', display: 'grid', gridTemplateColumns: '1fr' }}>
        {resolvedImg && (
          <img
            src={resolvedImg}
            alt={`${dest.name}, ${dest.state}`}
            onError={() => setResolvedImg('')}
            style={{ width: '100%', height: '100%', minHeight: '240px', maxHeight: '340px', objectFit: 'cover' }}
          />
        )}
        <div style={{ padding: '26px', display: 'grid', gap: '12px', alignContent: 'center' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <span className="pill-badge">{dest.category || 'DESTINATION'}</span>
            {dest.bestSeason && <span className="status-badge status-badge--confirmed">Best Season: {dest.bestSeason}</span>}
            {dest.verified && <span className="status-badge">Verified Dataset Entry</span>}
          </div>
          <h1 className="display" style={{ margin: 0, fontSize: 'clamp(2rem, 3.6vw, 3rem)' }}>{dest.name}</h1>
          <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--accent-text)' }}>
            {dest.townOrVillage ? `${dest.townOrVillage} · ` : ''}{dest.district ? `${dest.district} District · ` : ''}{dest.state}, {dest.country}
          </div>
          <p className="muted" style={{ margin: 0, lineHeight: 1.65 }}>{dest.description}</p>

          {dest.popularAttractions && dest.popularAttractions.length > 0 && (
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--silver)', marginBottom: '6px' }}>
                Popular Attractions
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {dest.popularAttractions.map((att: string) => (
                  <span key={att} className="pill-badge" style={{ fontSize: '12px' }}>{att}</span>
                ))}
              </div>
            </div>
          )}

          {/* Quick Travel Connectors */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '6px' }}>
            <button type="button" className="button button-coral" style={{ minHeight: '38px', padding: '0 14px', fontSize: '13px' }} onClick={() => navigate(`/flights?to=${encodeURIComponent(hub)}`)}>
              <Plane size={14} /> Search Flights
            </button>
            <button type="button" className="button button-quiet" style={{ minHeight: '38px', padding: '0 14px', fontSize: '13px' }} onClick={() => navigate(`/trains?to=${encodeURIComponent(hub)}`)}>
              <Train size={14} /> Trains
            </button>
            <button type="button" className="button button-quiet" style={{ minHeight: '38px', padding: '0 14px', fontSize: '13px' }} onClick={() => navigate(`/buses?to=${encodeURIComponent(hub)}`)}>
              <Bus size={14} /> Buses
            </button>
            <button type="button" className="button button-quiet" style={{ minHeight: '38px', padding: '0 14px', fontSize: '13px' }} onClick={() => navigate(`/cabs?to=${encodeURIComponent(hub)}`)}>
              <Car size={14} /> Cabs
            </button>
            <button type="button" className="button button-quiet" style={{ minHeight: '38px', padding: '0 14px', fontSize: '13px' }} onClick={() => navigate(`/hotels?city=${encodeURIComponent(hub)}`)}>
              <HotelIcon size={14} /> Stays
            </button>
            <button type="button" className="button button-quiet" style={{ minHeight: '38px', padding: '0 14px', fontSize: '13px' }} onClick={() => navigate(`/restaurants?city=${encodeURIComponent(hub)}`)}>
              <UtensilsCrossed size={14} /> Dining
            </button>
            {resolvedPlace && (
              <a href={resolvedPlace.googleMapsUrl} target="_blank" rel="noreferrer" className="button button-quiet" style={{ minHeight: '38px', padding: '0 14px', fontSize: '13px' }}>
                <MapPin size={14} /> Google Maps <ExternalLink size={12} />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Coordinates & Vector Route Map */}
      {resolvedPlace && <LiveRouteMap destination={resolvedPlace} geoLocation={geoLocation} />}

      {/* Nearby Database Services */}
      {nearbyServices && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '16px' }}>
          <div className="glass-panel" style={{ padding: '20px', display: 'grid', gap: '10px', alignContent: 'start' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: '16px' }}>Nearby Sample Hotels ({nearbyServices.hotels?.length || 0})</strong>
              <Link to={`/hotels?city=${encodeURIComponent(hub)}`} style={{ color: 'var(--accent-text)', fontSize: '12.5px', fontWeight: 700 }}>View all</Link>
            </div>
            {(nearbyServices.hotels || []).length === 0 ? (
              <p className="muted" style={{ margin: 0, fontSize: '13px' }}>No sample hotels stored directly for {hub}.</p>
            ) : (
              nearbyServices.hotels.slice(0, 4).map((h) => (
                <div key={h.id} style={{ padding: '10px', borderRadius: '12px', background: 'var(--surface-soft)', border: '1px solid var(--line)', display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                  <div>
                    <strong style={{ fontSize: '14px' }}>{h.hotelName}</strong>
                    <div className="muted" style={{ fontSize: '12px' }}>{h.availableRooms} rooms · {h.location}</div>
                  </div>
                  <strong style={{ color: 'var(--coral)', fontSize: '14px' }}>{formatCurrency(h.pricePerNight)}</strong>
                </div>
              ))
            )}
          </div>

          <div className="glass-panel" style={{ padding: '20px', display: 'grid', gap: '10px', alignContent: 'start' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: '16px' }}>Nearby Sample Restaurants ({nearbyServices.restaurants?.length || 0})</strong>
              <Link to={`/restaurants?city=${encodeURIComponent(hub)}`} style={{ color: 'var(--accent-text)', fontSize: '12.5px', fontWeight: 700 }}>View all</Link>
            </div>
            {(nearbyServices.restaurants || []).length === 0 ? (
              <p className="muted" style={{ margin: 0, fontSize: '13px' }}>No sample restaurants stored directly for {hub}.</p>
            ) : (
              nearbyServices.restaurants.slice(0, 4).map((r) => (
                <div key={r.id} style={{ padding: '10px', borderRadius: '12px', background: 'var(--surface-soft)', border: '1px solid var(--line)' }}>
                  <strong style={{ fontSize: '14px' }}>{r.name}</strong>
                  <div className="muted" style={{ fontSize: '12px' }}>{r.cuisine ? `${r.cuisine} · ` : ''}{r.location}</div>
                </div>
              ))
            )}
          </div>

          <div className="glass-panel" style={{ padding: '20px', display: 'grid', gap: '10px', alignContent: 'start' }}>
            <strong style={{ fontSize: '16px' }}>Nearby District Sightseeing ({nearbyServices.attractions?.length || 0})</strong>
            {(nearbyServices.attractions || []).length === 0 ? (
              <p className="muted" style={{ margin: 0, fontSize: '13px' }}>No additional district attractions indexed nearby.</p>
            ) : (
              nearbyServices.attractions.slice(0, 4).map((a) => (
                <Link key={a.id || a.name} to={`/destinations/${encodeURIComponent(a.id || a.name)}`} style={{ padding: '10px', borderRadius: '12px', background: 'var(--surface-soft)', border: '1px solid var(--line)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong style={{ fontSize: '14px', color: 'var(--cloud)' }}>{a.name}</strong>
                    <div className="muted" style={{ fontSize: '12px' }}>{a.category}</div>
                  </div>
                  <Compass size={15} color="var(--accent-text)" />
                </Link>
              ))
            )}
          </div>
        </div>
      )}

      {/* Traveler Reviews */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '18px' }}>
        <form onSubmit={handleAddReview} className="glass-panel" style={{ padding: '22px', display: 'grid', gap: '12px', alignContent: 'start' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <MessageSquarePlus size={18} color="var(--coral)" />
            <h2 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '20px' }}>Share Traveler Tip</h2>
          </div>
          <div className="field">
            <label htmlFor="rev-rating">Rating</label>
            <select id="rev-rating" value={rating} onChange={(e) => setRating(Number(e.target.value))}>
              <option value={5}>5 Stars — Must Visit</option>
              <option value={4}>4 Stars — Great</option>
              <option value={3}>3 Stars — Good</option>
              <option value={2}>2 Stars — Fair</option>
              <option value={1}>1 Star — Skip</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="rev-comment">Review / Travel Note</label>
            <textarea id="rev-comment" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Best time to arrive, transit tips, local highlights..." required />
          </div>
          <button type="submit" className="button button-coral" disabled={submittingReview}>
            {submittingReview ? 'Saving review...' : 'Post Review'}
          </button>
        </form>

        <div className="glass-panel" style={{ padding: '22px', display: 'grid', gap: '12px', alignContent: 'start' }}>
          <h2 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '20px' }}>Traveler Reviews ({reviews.length})</h2>
          {reviews.length === 0 ? (
            <p className="muted" style={{ margin: 0 }}>Be the first traveler to share a tip for {dest.name}.</p>
          ) : (
            reviews.map((r) => (
              <div key={r.id} style={{ padding: '12px', borderRadius: '14px', background: 'var(--surface-soft)', border: '1px solid var(--line)', display: 'grid', gap: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: '14px' }}>{r.userName}</strong>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: 'var(--amber-text)', fontWeight: 700, fontSize: '12.5px' }}>
                    <Star size={13} fill="currentColor" /> {r.rating}/5
                  </span>
                </div>
                <p className="muted" style={{ margin: 0, fontSize: '13.5px' }}>{r.comment}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
};
