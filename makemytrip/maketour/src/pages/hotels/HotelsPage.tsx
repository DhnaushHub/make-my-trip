import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronDown, ChevronUp, ExternalLink, Hotel as HotelIcon, LocateFixed, MapPin, Search, Star } from 'lucide-react';
import { AlternativeModeHint, Hotel, NearbyServicesResponse, ProviderConnection, ResolvedPlace, TravelSearchStatus } from '../../types';
import { resolveSearchFailure, searchHotelsLive } from '../../services/search/travelSearchService';
import { useBooking } from '../../context/BookingContext';
import { TicketSlotLoader } from '../../components/loaders/TravelLoaders';
import { formatCurrency, formatDateWithWeekday, isoDateOffset } from '../../utils/format';
import { SearchResultNotice } from '../../components/search/SearchResultNotice';
import { SearchAlternatives } from '../../components/search/SearchAlternatives';
import { NearbyServicesPanel } from '../../components/search/NearbyServicesPanel';
import { CatalogFilters, CatalogFilterState, toOptionalNumber } from '../../components/search/CatalogFilters';
import { useCardLimit, ViewMoreControl } from '../../components/ui/ViewMoreControl';
import { LocationAutocomplete } from '../../components/search/LocationAutocomplete';
import { PricingSummaryCard } from '../../components/pricing/PricingSummaryCard';
import { useBatchPricingQuotes } from '../../hooks/useBatchPricingQuotes';
import { fetchHotelQuote } from '../../services/pricing/pricingService';
import { nightCount } from '../../utils/demoPricing';
import { SafeImage } from '../../components/ui/SafeImage';

export const HotelsPage: React.FC = () => {
  const [params] = useSearchParams();
  const [city, setCity] = useState(params.get('city') || params.get('to') || 'Udaipur');
  const [checkIn, setCheckIn] = useState(params.get('date') || isoDateOffset(1));
  const [checkOut, setCheckOut] = useState(params.get('checkout') || isoDateOffset(3));
  const [adults, setAdults] = useState(Number(params.get('guests') || params.get('travellers') || 2));
  const [children, setChildren] = useState(0);
  const [rooms, setRooms] = useState(Number(params.get('rooms') || 1));
  const [roomSelections, setRoomSelections] = useState<Record<string, string>>({});
  const [expandedHotelId, setExpandedHotelId] = useState<string | null>(null);
  const [amenities, setAmenities] = useState('');
  const [filters, setFilters] = useState<CatalogFilterState>({ minPrice: '', maxPrice: '', sort: 'priceAsc' });
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const hotelLimit = useCardLimit(`${city}|${checkIn}|${hotels.length}`);
  const [alternatives, setAlternatives] = useState<AlternativeModeHint[]>([]);
  const [nearby, setNearby] = useState<NearbyServicesResponse | null>(null);
  const [place, setPlace] = useState<ResolvedPlace | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchStatus, setSearchStatus] = useState<TravelSearchStatus>('RESULTS');
  const [searchMessage, setSearchMessage] = useState('');
  const [provider, setProvider] = useState<ProviderConnection | null>(null);

  const { startBooking, detectLocation, isLocating } = useBooking();
  const guests = adults + children;

  const runSearch = async (targetCity = city) => {
    setLoading(true);
    setSearchStatus('RESULTS');
    try {
      const res = await searchHotelsLive(targetCity, checkIn, checkOut, guests, {
        minPrice: toOptionalNumber(filters.minPrice),
        maxPrice: toOptionalNumber(filters.maxPrice),
        sort: filters.sort,
        rooms,
        amenities: amenities || undefined,
      });
      setHotels(res.items);
      setPlace(res.place);
      setNearby(res.nearby);
      setSearchStatus(res.status);
      setSearchMessage(res.message);
      setProvider(res.provider);
      setAlternatives(res.alternatives || []);
    } catch (error) {
      const failure = resolveSearchFailure(error);
      setHotels([]);
      setNearby(null);
      setAlternatives([]);
      setSearchStatus(failure.status);
      setSearchMessage(failure.message);
      setProvider(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runSearch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const roomSelectionKey = useMemo(() => JSON.stringify(roomSelections), [roomSelections]);
  const quoteDepsKey = useMemo(
    () => `${checkIn}|${checkOut}|${rooms}|${adults}|${children}|${roomSelectionKey}`,
    [checkIn, checkOut, rooms, adults, children, roomSelectionKey]
  );

  const {
    quotesById,
    errorsById,
    loading: quotesLoading,
    refresh: refreshQuotes,
  } = useBatchPricingQuotes(
    hotels,
    (h) => {
      const defaultRoom = h.roomTypes && h.roomTypes.length > 0 ? h.roomTypes[0].roomType : 'Standard Room';
      return fetchHotelQuote({
        hotelId: h.id,
        roomType: roomSelections[h.id] || defaultRoom,
        checkInDate: checkIn,
        checkOutDate: checkOut,
        rooms,
        adults,
        children,
      });
    },
    quoteDepsKey
  );

  return (
    <section className="section shell" style={{ display: 'grid', gap: '26px' }}>
      <div>
        <div className="eyebrow">Database hotel listings · SAMPLE / DEMO</div>
        <h1 className="display" style={{ marginTop: '10px', fontSize: 'clamp(2rem, 4vw, 3.4rem)' }}>Search Stays</h1>
        <p className="muted">Searches hotel listings stored by this app with server-calculated nightly DEMO totals. A request is not confirmed by a hotel provider.</p>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); runSearch(); }}
        className="glass-panel"
        style={{ padding: '18px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))', gap: '12px', alignItems: 'end' }}
      >
        <LocationAutocomplete id="ht-city" label="Destination" value={city} onChange={setCity} required />
        <div className="field">
          <label htmlFor="ht-in">Check in ({formatDateWithWeekday(checkIn).split(',')[0]})</label>
          <input id="ht-in" type="date" min={isoDateOffset(0)} value={checkIn} onChange={(e) => setCheckIn(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="ht-out">Check out ({formatDateWithWeekday(checkOut).split(',')[0]})</label>
          <input id="ht-out" type="date" min={checkIn} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="ht-adults">Adults</label>
          <select id="ht-adults" value={adults} onChange={(e) => setAdults(Number(e.target.value))}>
            {[1, 2, 3, 4, 5, 6].map((count) => <option key={count} value={count}>{count}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="ht-children">Children</label>
          <select id="ht-children" value={children} onChange={(e) => setChildren(Number(e.target.value))}>
            {[0, 1, 2, 3].map((count) => <option key={count} value={count}>{count}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="ht-rooms">Rooms</label>
          <select id="ht-rooms" value={rooms} onChange={(e) => setRooms(Number(e.target.value))}>
            {[1, 2, 3, 4].map((count) => <option key={count} value={count}>{count}</option>)}
          </select>
        </div>
        <div className="search-form-actions">
          <button type="submit" className="button button-coral search-submit-btn"><Search size={16} /> Find Stays</button>
          <button
            type="button"
            className="button button-quiet search-gps-btn"
            onClick={async () => {
              try {
                const loc = await detectLocation();
                setCity(loc.city);
                runSearch(loc.city);
              } catch {
                // handled by context toast
              }
            }}
            disabled={isLocating}
          >
            <LocateFixed size={16} /> {isLocating ? 'Locating...' : 'Near Me'}
          </button>
        </div>
      </form>

      <CatalogFilters
        value={filters}
        onChange={setFilters}
        sortOptions={[
          { value: 'priceAsc', label: 'Lowest price' },
          { value: 'priceDesc', label: 'Highest price' },
          { value: 'ratingDesc', label: 'Highest sample rating' },
        ]}
        extra={(
          <div className="field">
            <label htmlFor="ht-amen">Amenities</label>
            <input id="ht-amen" value={amenities} onChange={(e) => setAmenities(e.target.value)} placeholder="spa, pool..." />
          </div>
        )}
      />
      <button type="button" className="button button-quiet" onClick={() => runSearch()} style={{ justifySelf: 'start' }}>Apply filters</button>

      {place && (
        <div className="glass-panel media-feature-card">
          <SafeImage src={place.imageUrl} alt={place.displayName} fallbackLabel="Destination photo" style={{ width: '100%', height: '210px' }} />
          <div style={{ padding: '20px', display: 'grid', gap: '8px', alignContent: 'center' }}>
            <h2 style={{ margin: 0, fontFamily: 'var(--serif)' }}>{place.displayName}</h2>
            <p className="muted" style={{ margin: 0, fontSize: '14px' }}>{place.summary}</p>
            <a href={place.googleMapsUrl} target="_blank" rel="noreferrer" className="button button-quiet" style={{ minHeight: '36px', padding: '0 12px', fontSize: '12px', justifySelf: 'start' }}>
              <MapPin size={13} /> Google Maps <ExternalLink size={12} />
            </a>
          </div>
        </div>
      )}

      <NearbyServicesPanel nearby={nearby} />

      {loading ? (
        <TicketSlotLoader kind="HOTEL" label={`Loading sample stays in ${city}...`} />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '16px' }}>
          <div style={{ gridColumn: '1 / -1' }}>
            <SearchResultNotice status={searchStatus} message={searchMessage} provider={provider} />
            <SearchAlternatives alternatives={alternatives} to={city} date={checkIn} travellers={guests} />
          </div>
          {searchStatus === 'RESULTS' && hotels.slice(0, hotelLimit.limit).map((h) => {
            const nights = nightCount(checkIn, checkOut);
            const quote = quotesById[h.id] || null;
            const quoteError = errorsById[h.id] || null;
            const selectedRoomType =
              roomSelections[h.id] || (h.roomTypes && h.roomTypes.length > 0 ? h.roomTypes[0].roomType : 'Standard Room');
            const expanded = expandedHotelId === h.id;

            return (
              <article key={h.id} className="unique-ticket-card" style={{ overflow: 'hidden', display: 'grid', alignContent: 'start' }}>
                {h.imageUrl && <SafeImage src={h.imageUrl} alt={h.hotelName} fallbackLabel="Hotel photo" style={{ width: '100%', height: '190px' }} />}
                <div style={{ padding: '20px', display: 'grid', gap: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--accent-text)', fontSize: '13px', fontWeight: 600 }}>
                      <HotelIcon size={14} /> {h.location}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--amber-text)', fontSize: '13px', fontWeight: 700 }}>
                      <Star size={13} fill="currentColor" /> sample {h.rating ?? 'n/a'}
                    </span>
                  </div>
                  <h3 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '21px' }}>{h.hotelName}</h3>
                  <p className="muted" style={{ margin: 0, fontSize: '13px' }}>{h.amenities}</p>
                  <span className="muted" style={{ fontSize: '12px' }}>
                    SAMPLE / DEMO · {h.availableRooms} rooms in sample inventory · {selectedRoomType}
                  </span>

                  {h.roomTypes && h.roomTypes.length > 0 && (
                    <div className="field">
                      <label htmlFor={`room-${h.id}`}>Room type</label>
                      <select
                        id={`room-${h.id}`}
                        value={selectedRoomType}
                        onChange={(e) => setRoomSelections((prev) => ({ ...prev, [h.id]: e.target.value }))}
                      >
                        {h.roomTypes.map((rt) => (
                          <option key={rt.roomType} value={rt.roomType}>
                            {rt.roomType} ({formatCurrency(rt.pricePerNight)}/night)
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px', gap: '10px' }}>
                    <div>
                      {quotesLoading && !quote && !quoteError ? (
                        <strong style={{ fontSize: '16px', color: 'var(--silver)' }}>Calculating...</strong>
                      ) : quoteError ? (
                        <span style={{ fontSize: '12px', color: 'var(--danger-text)', fontWeight: 600 }}>{quoteError}</span>
                      ) : (
                        <>
                          <strong style={{ fontSize: '21px', color: 'var(--coral)' }}>
                            {quote?.finalAmount != null ? formatCurrency(quote.finalAmount) : 'N/A'}
                          </strong>
                          <span className="muted" style={{ fontSize: '12px', display: 'block' }}>
                            DEMO total · {nights} night{nights > 1 ? 's' : ''} · {rooms} room{rooms > 1 ? 's' : ''}
                          </span>
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      className="button button-coral"
                      style={{ minHeight: '38px', padding: '0 14px', fontSize: '13px' }}
                      disabled={Boolean(quoteError)}
                      onClick={() =>
                        startBooking({
                          bookingType: 'HOTEL',
                          referenceId: h.id,
                          title: h.hotelName,
                          subtitle: `${h.location} · ${checkIn} to ${checkOut}`,
                          destination: h.location,
                          travelDate: checkIn,
                          checkOutDate: checkOut,
                          passengers: guests,
                          adults,
                          children,
                          rooms,
                          travelClass: selectedRoomType,
                          unitPrice: h.pricePerNight,
                        })
                      }
                    >
                      Book Hotel
                    </button>
                  </div>

                  <button
                    type="button"
                    className="button button-quiet"
                    onClick={() => setExpandedHotelId(expanded ? null : h.id)}
                    style={{ justifySelf: 'start', minHeight: '34px', padding: '0 12px', fontSize: '12px' }}
                  >
                    {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    {expanded ? 'Hide DEMO price breakdown' : 'View DEMO price breakdown'}
                  </button>

                  {expanded && (
                    <PricingSummaryCard
                      quote={quote}
                      loading={quotesLoading && !quote && !quoteError}
                      error={quoteError}
                      onRetry={refreshQuotes}
                      compact
                    />
                  )}
                </div>
              </article>
            );
          })}
          {searchStatus === 'RESULTS' && (
            <div style={{ gridColumn: '1 / -1' }}>
              <ViewMoreControl
                total={hotels.length}
                visible={hotelLimit.limit}
                onViewMore={hotelLimit.showMore}
                onShowLess={hotelLimit.showLess}
                label="stays"
              />
            </div>
          )}
        </div>
      )}
    </section>
  );
};
