import React, { useEffect, useMemo, useState } from 'react';
import { History, LocateFixed, MapPin, Search, Star, UtensilsCrossed } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { NotificationsPanel } from '../../components/dashboard/NotificationsPanel';
import { LocationAutocomplete } from '../../components/search/LocationAutocomplete';
import { CatalogFilters, CatalogFilterState, toOptionalNumber } from '../../components/search/CatalogFilters';
import { NearbyServicesPanel } from '../../components/search/NearbyServicesPanel';
import { SearchAlternatives } from '../../components/search/SearchAlternatives';
import { SearchResultNotice } from '../../components/search/SearchResultNotice';
import { TicketSlotLoader } from '../../components/loaders/TravelLoaders';
import { PricingSummaryCard } from '../../components/pricing/PricingSummaryCard';
import { SafeImage } from '../../components/ui/SafeImage';
import { useCardLimit, ViewMoreControl } from '../../components/ui/ViewMoreControl';
import { usePricingQuote } from '../../hooks/usePricingQuote';
import { fetchRestaurantQuote } from '../../services/pricing/pricingService';
import { fetchAccountSearchHistory, resolveSearchFailure, searchRestaurantsLive } from '../../services/search/travelSearchService';
import { loadSearchHistory } from '../../services/search/travelPreferences';
import { useAuth } from '../../context/AuthContext';
import { useBooking } from '../../context/BookingContext';
import { AlternativeModeHint, NearbyServicesResponse, ProviderConnection, Restaurant, TravelSearchStatus } from '../../types';
import { PricingQuoteResponse } from '../../types/pricing';
import { formatCurrency, formatDateWithWeekday, isoDateOffset } from '../../utils/format';

export const RestaurantsPage: React.FC = () => {
  const [params] = useSearchParams();
  const [city, setCity] = useState(params.get('city') || params.get('to') || 'Goa');
  const [cuisine, setCuisine] = useState(params.get('cuisine') || '');
  const [date, setDate] = useState(params.get('date') || isoDateOffset(1));
  const [time, setTime] = useState(params.get('time') || '19:30');
  const [guests, setGuests] = useState(Number(params.get('travellers') || 2));
  const [filters, setFilters] = useState<CatalogFilterState>({ minPrice: '', maxPrice: '', sort: 'priceAsc' });
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [nearby, setNearby] = useState<NearbyServicesResponse | null>(null);
  const [alternatives, setAlternatives] = useState<AlternativeModeHint[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<TravelSearchStatus>('RESULTS');
  const [message, setMessage] = useState('');
  const [provider, setProvider] = useState<ProviderConnection | null>(null);
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [selectedSlotTime, setSelectedSlotTime] = useState<string>('19:30');
  const [selectedTable, setSelectedTable] = useState<string>('');
  const restaurantLimit = useCardLimit(`${city}|${cuisine}|${date}|${restaurants.length}`);
  const { startBooking, detectLocation, isLocating } = useBooking();

  const openReservationDrawer = (restaurant: Restaurant) => {
    if (selectedRestaurant?.id === restaurant.id) {
      setSelectedRestaurant(null);
      return;
    }
    const timeSlots = restaurant.availableTimeSlots && restaurant.availableTimeSlots.length > 0
      ? restaurant.availableTimeSlots
      : ['12:00', '13:00', '18:30', '19:30', '20:30'];
    const initialTime = timeSlots.includes(time) ? time : timeSlots[0];
    const tables = restaurant.tableNumbers && restaurant.tableNumbers.length > 0
      ? restaurant.tableNumbers
      : ['T1', 'T4', 'T8', 'T12', 'T18'];
    const reserved = new Set(restaurant.reservedSlots || []);
    const firstAvailable = tables.find((t) => !reserved.has(`${date}|${initialTime}|${t}`)) || '';

    setSelectedRestaurant(restaurant);
    setSelectedSlotTime(initialTime);
    setSelectedTable(firstAvailable);
  };

  const reservationDepsKey = useMemo(() => {
    if (!selectedRestaurant) return '';
    return `${selectedRestaurant.id}|${date}|${selectedSlotTime}|${guests}`;
  }, [selectedRestaurant, date, selectedSlotTime, guests]);

  const reservationFetcher = useMemo<(() => Promise<PricingQuoteResponse>) | null>(() => {
    if (!selectedRestaurant) return null;
    return () =>
      fetchRestaurantQuote({
        restaurantId: selectedRestaurant.id,
        reservationDate: date,
        reservationTime: selectedSlotTime || undefined,
        guests,
      });
  }, [selectedRestaurant, date, selectedSlotTime, guests]);

  const {
    quote: reservationQuote,
    loading: reservationLoading,
    error: reservationError,
    refresh: refreshReservationQuote,
  } = usePricingQuote(reservationFetcher, reservationDepsKey);

  const runSearch = async (location = city) => {
    setLoading(true);
    try {
      const result = await searchRestaurantsLive(location, cuisine, date, guests, {
        minPrice: toOptionalNumber(filters.minPrice),
        maxPrice: toOptionalNumber(filters.maxPrice),
        sort: filters.sort,
        cuisine: cuisine || undefined,
      });
      setRestaurants(result.items);
      setNearby(result.nearby);
      setAlternatives(result.alternatives || []);
      setStatus(result.status);
      setMessage(result.message);
      setProvider(result.provider);
    } catch (error) {
      const failure = resolveSearchFailure(error);
      setRestaurants([]);
      setNearby(null);
      setAlternatives([]);
      setStatus(failure.status);
      setMessage(failure.message);
      setProvider(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runSearch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="section shell" style={{ display: 'grid', gap: '24px' }}>
      <div>
        <div className="eyebrow">SAMPLE / DEMO dining listings</div>
        <h1 className="display" style={{ marginTop: '10px', fontSize: 'clamp(2rem, 4vw, 3.4rem)' }}>
          Find restaurants
        </h1>
        <p className="muted">Table reservations use stored sample restaurants and conflict-checked table slots. No food bill is created unless an order exists.</p>
      </div>

      <form
        className="glass-panel"
        onSubmit={(event) => {
          event.preventDefault();
          runSearch();
        }}
        style={{ padding: '18px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))', gap: '12px', alignItems: 'end' }}
      >
        <LocationAutocomplete id="restaurant-city" label="City or destination" value={city} onChange={setCity} required />
        <div className="field">
          <label htmlFor="restaurant-cuisine">Cuisine or name</label>
          <input id="restaurant-cuisine" value={cuisine} onChange={(event) => setCuisine(event.target.value)} placeholder="Optional" />
        </div>
        <div className="field">
          <label htmlFor="restaurant-date">Reservation date ({formatDateWithWeekday(date).split(',')[0]})</label>
          <input id="restaurant-date" type="date" min={isoDateOffset(0)} value={date} onChange={(event) => setDate(event.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="restaurant-time">Preferred time</label>
          <input id="restaurant-time" type="time" value={time} onChange={(event) => setTime(event.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="restaurant-guests">Guests</label>
          <select id="restaurant-guests" value={guests} onChange={(event) => setGuests(Number(event.target.value))}>
            {[1, 2, 3, 4, 5, 6, 8].map((count) => (
              <option key={count} value={count}>{count}</option>
            ))}
          </select>
        </div>
        <div className="search-form-actions">
          <button type="submit" className="button button-coral search-submit-btn">
            <Search size={16} /> Search restaurants
          </button>
          <button
            type="button"
            className="button button-quiet search-gps-btn"
            disabled={isLocating}
            onClick={async () => {
              try {
                const loc = await detectLocation();
                setCity(loc.city);
                runSearch(loc.city);
              } catch {
                // handled by context toast
              }
            }}
          >
            <LocateFixed size={16} /> {isLocating ? 'Locating...' : 'Near Me'}
          </button>
        </div>
      </form>

      <CatalogFilters
        value={filters}
        onChange={setFilters}
        sortOptions={[
          { value: 'priceAsc', label: 'Lowest price range' },
          { value: 'priceDesc', label: 'Highest price range' },
          { value: 'ratingDesc', label: 'Highest sample rating' },
        ]}
      />
      <button type="button" className="button button-quiet" onClick={() => runSearch()} style={{ justifySelf: 'start' }}>
        Apply filters
      </button>

      <NearbyServicesPanel nearby={nearby} />

      {loading ? (
        <TicketSlotLoader kind="HOLIDAY" label={`Searching sample restaurants in ${city}...`} />
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          <SearchResultNotice status={status} message={message} provider={provider} />
          <SearchAlternatives alternatives={alternatives} to={city} date={date} travellers={guests} />
          {status === 'RESULTS' && restaurants.slice(0, restaurantLimit.limit).map((restaurant) => {
            const isExpanded = selectedRestaurant?.id === restaurant.id;
            const timeSlots = restaurant.availableTimeSlots && restaurant.availableTimeSlots.length > 0
              ? restaurant.availableTimeSlots
              : ['12:00', '13:00', '18:30', '19:30', '20:30'];
            const tables = restaurant.tableNumbers && restaurant.tableNumbers.length > 0
              ? restaurant.tableNumbers
              : ['T1', 'T4', 'T8', 'T12', 'T18'];
            const reservedSet = new Set(restaurant.reservedSlots || []);

            return (
              <article key={restaurant.id} className="unique-ticket-card" style={{ padding: '20px', display: 'grid', gap: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '14px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '14px', alignItems: 'center', minWidth: 0 }}>
                    {restaurant.imageUrl ? (
                      <SafeImage
                        src={restaurant.imageUrl}
                        alt={restaurant.name}
                        fallbackLabel="Restaurant"
                        style={{ width: '74px', height: '74px', borderRadius: '14px', flexShrink: 0 }}
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        style={{
                          width: '62px',
                          height: '62px',
                          borderRadius: '14px',
                          background: 'var(--accent-soft)',
                          color: 'var(--accent-text)',
                          display: 'grid',
                          placeItems: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <UtensilsCrossed size={24} />
                      </div>
                    )}
                    <div>
                      <span className="pill-badge">SAMPLE / DEMO · Dining Table</span>
                      <h2 style={{ margin: '8px 0 0', fontFamily: 'var(--serif)', fontSize: '22px' }}>{restaurant.name}</h2>
                    </div>
                  </div>
                  {restaurant.rating != null && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--amber-text)', fontWeight: 700, fontSize: '13.5px' }}>
                      <Star size={14} fill="currentColor" /> sample {restaurant.rating}
                    </span>
                  )}
                </div>

                <p className="muted" style={{ margin: 0 }}>
                  {restaurant.cuisine ? `${restaurant.cuisine} · ` : ''}{restaurant.location}
                  {restaurant.address ? ` · ${restaurant.address}` : ''}
                </p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', fontSize: '12.5px', color: 'var(--silver)' }}>
                  {restaurant.openingHours && <span>Hours: {restaurant.openingHours}</span>}
                  {restaurant.priceCategory && <span>{restaurant.priceCategory}</span>}
                  {restaurant.priceRangeMin != null && <span>From {formatCurrency(restaurant.priceRangeMin)}</span>}
                  <span>Up to {restaurant.guestCapacity} guests per reservation</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginTop: '4px' }}>
                  <span className="muted" style={{ fontSize: '12.5px' }}>
                    Reservation charge:{' '}
                    <strong style={{ color: 'var(--cloud)' }}>
                      {restaurant.reservationCharge && restaurant.reservationCharge > 0
                        ? formatCurrency(restaurant.reservationCharge)
                        : 'Not Applicable (no advance charge)'}
                    </strong>
                  </span>
                  <button
                    type="button"
                    className={isExpanded ? 'button button-quiet' : 'button button-coral'}
                    style={{ minHeight: '38px', padding: '0 16px', fontSize: '13px' }}
                    onClick={() => openReservationDrawer(restaurant)}
                  >
                    {isExpanded ? 'Hide Table & Time Picker' : 'Select Table & Time ↗'}
                  </button>
                </div>

                {isExpanded && (
                  <div style={{ display: 'grid', gap: '14px', paddingTop: '12px', borderTop: '1px solid var(--line)' }}>
                    <div>
                      <div style={{ fontSize: '12.5px', fontWeight: 700, marginBottom: '6px', color: 'var(--silver)' }}>
                        Select Time Slot ({formatDateWithWeekday(date)})
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {timeSlots.map((slot) => {
                          const active = selectedSlotTime === slot;
                          return (
                            <button
                              key={slot}
                              type="button"
                              onClick={() => {
                                setSelectedSlotTime(slot);
                                const firstFree = tables.find((t) => !reservedSet.has(`${date}|${slot}|${t}`)) || '';
                                setSelectedTable(firstFree);
                              }}
                              className={active ? 'button button-coral' : 'button button-quiet'}
                              style={{ minHeight: '34px', padding: '0 12px', fontSize: '12.5px' }}
                            >
                              {slot}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '12.5px', fontWeight: 700, marginBottom: '6px', color: 'var(--silver)' }}>
                        Select Table for {selectedSlotTime}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {tables.map((tbl) => {
                          const slotKey = `${date}|${selectedSlotTime}|${tbl}`;
                          const taken = reservedSet.has(slotKey);
                          const chosen = selectedTable === tbl;
                          return (
                            <button
                              key={tbl}
                              type="button"
                              disabled={taken}
                              onClick={() => setSelectedTable(tbl)}
                              style={{
                                minHeight: '36px',
                                padding: '0 14px',
                                borderRadius: '10px',
                                fontSize: '12.5px',
                                fontWeight: 700,
                                border: taken
                                  ? '1px solid var(--line)'
                                  : chosen
                                  ? '1px solid var(--coral)'
                                  : '1px solid var(--line-strong)',
                                background: taken
                                  ? 'var(--surface-soft)'
                                  : chosen
                                  ? 'var(--coral)'
                                  : 'var(--accent-soft)',
                                color: taken ? 'var(--silver)' : chosen ? '#fff' : 'var(--accent-text)',
                                opacity: taken ? 0.5 : 1,
                                cursor: taken ? 'not-allowed' : 'pointer',
                              }}
                            >
                              {tbl} {taken ? '(Occupied)' : ''}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <PricingSummaryCard
                      quote={reservationQuote}
                      loading={reservationLoading}
                      error={reservationError}
                      onRetry={refreshReservationQuote}
                      meta={{ travelDates: `${formatDateWithWeekday(date)} at ${selectedSlotTime}` }}
                    />

                    <button
                      type="button"
                      className="button button-coral"
                      disabled={reservationLoading || !reservationQuote || !selectedTable}
                      onClick={() => {
                        startBooking({
                          bookingType: 'RESTAURANT',
                          referenceId: restaurant.id,
                          title: restaurant.name,
                          subtitle: `${restaurant.location} · ${formatDateWithWeekday(date)} · ${selectedSlotTime} · Table ${selectedTable}`,
                          destination: restaurant.location,
                          travelDate: date,
                          passengers: guests,
                          reservationTime: selectedSlotTime,
                          tableNumber: selectedTable,
                          seatOrRoom: `Table ${selectedTable} · ${selectedSlotTime}`,
                          travelClass: `${guests} Guests`,
                          unitPrice: reservationQuote?.baseAmount ?? 0,
                        });
                      }}
                    >
                      {selectedTable
                        ? `Confirm Table ${selectedTable} Reservation (${selectedSlotTime})`
                        : 'All tables occupied for this slot'}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
          {status === 'RESULTS' && (
            <ViewMoreControl
              total={restaurants.length}
              visible={restaurantLimit.limit}
              onViewMore={restaurantLimit.showMore}
              onShowLess={restaurantLimit.showLess}
              label="restaurants"
            />
          )}
        </div>
      )}
    </section>
  );
};

function searchPath(category: string, source?: string, destination?: string, date?: string) {
  const key = category.toLowerCase();
  const routes: Record<string, string> = {
    flight: 'flights',
    flights: 'flights',
    hotel: 'hotels',
    hotels: 'hotels',
    train: 'trains',
    trains: 'trains',
    bus: 'buses',
    buses: 'buses',
    cab: 'cabs',
    cabs: 'cabs',
    restaurant: 'restaurants',
    restaurants: 'restaurants',
    holiday: 'holidays',
    holidays: 'holidays',
  };
  const params = new URLSearchParams();
  if (source) params.set('from', source);
  if (destination) {
    params.set('to', destination);
    params.set('city', destination);
  }
  if (date) params.set('date', date);
  return `/${routes[key] || key}?${params.toString()}`;
}

export const SearchHistoryPage: React.FC = () => {
  const localHistory = loadSearchHistory();
  const { isAuthenticated } = useAuth();
  const [accountHistory, setAccountHistory] = useState<Array<{
    id?: string;
    category: string;
    source?: string;
    destination: string;
    travelDate?: string;
  }>>([]);

  useEffect(() => {
    if (!isAuthenticated) return;
    fetchAccountSearchHistory().then(setAccountHistory);
  }, [isAuthenticated]);

  return (
    <section className="section shell" style={{ display: 'grid', gap: '20px' }}>
      <div>
        <div className="eyebrow">{isAuthenticated ? 'Saved to your account' : 'Saved on this device'}</div>
        <h1 className="display" style={{ marginTop: '10px', fontSize: 'clamp(2rem, 4vw, 3.2rem)' }}>Search history</h1>
        <p className="muted">Guest searches stay on this device. Signed-in searches are stored for your account only.</p>
      </div>

      {isAuthenticated && (
        <div className="glass-panel" style={{ padding: '20px', display: 'grid', gap: '12px' }}>
          <strong>Account history</strong>
          {accountHistory.length === 0 ? (
            <p className="muted" style={{ margin: 0 }}>No saved account searches yet.</p>
          ) : accountHistory.map((item, index) => (
            <div key={item.id || `${item.category}-${index}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <History size={18} color="var(--accent-text)" />
                <div>
                  <strong>{item.category} · {item.source || 'Anywhere'} to {item.destination}</strong>
                  <div className="muted" style={{ fontSize: '13px' }}>{item.travelDate || 'Date not specified'}</div>
                </div>
              </div>
              <Link className="button button-quiet" to={searchPath(item.category, item.source, item.destination, item.travelDate)} style={{ minHeight: '34px', padding: '0 12px' }}>
                Repeat search
              </Link>
            </div>
          ))}
        </div>
      )}

      <div className="glass-panel" style={{ padding: '20px', display: 'grid', gap: '12px' }}>
        <strong>This device</strong>
        {localHistory.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>No recent searches yet.</p>
        ) : localHistory.map((item, index) => (
          <div key={`${item.mode}-${item.from}-${item.to}-${index}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', padding: '12px 0', borderBottom: index < localHistory.length - 1 ? '1px solid var(--line)' : '0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <History size={18} color="var(--accent-text)" />
              <div style={{ minWidth: 0 }}>
                <strong>{item.mode} · {item.from || 'Anywhere'} to {item.to || 'Anywhere'}</strong>
                <div className="muted" style={{ fontSize: '13px' }}>{item.date || 'Date not specified'}{item.checkout ? ` to ${item.checkout}` : ''}</div>
              </div>
            </div>
            <Link className="button button-quiet" to={searchPath(item.mode, item.from, item.to, item.date)} style={{ minHeight: '34px', padding: '0 12px' }}>
              Repeat search
            </Link>
          </div>
        ))}
      </div>

      <Link className="button button-coral" to="/" style={{ justifySelf: 'start' }}>
        <MapPin size={16} /> Start a new search
      </Link>
    </section>
  );
};

export const NotificationsPage: React.FC = () => (
  <section className="section shell" style={{ maxWidth: '820px' }}>
    <div style={{ marginBottom: '20px' }}>
      <div className="eyebrow">Account updates</div>
      <h1 className="display" style={{ marginTop: '10px', fontSize: 'clamp(2rem, 4vw, 3.2rem)' }}>Notifications</h1>
    </div>
    <NotificationsPanel />
  </section>
);
