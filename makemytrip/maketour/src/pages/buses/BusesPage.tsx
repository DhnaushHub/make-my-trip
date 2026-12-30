import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Armchair, ArrowLeftRight, BedDouble, Bus as BusIcon, LocateFixed, PlugZap, Search, SlidersHorizontal, Star, Wifi, X } from 'lucide-react';
import { AlternativeModeHint, Bus, ProviderConnection, TravelSearchStatus } from '../../types';
import { resolveSearchFailure, searchBusesLive } from '../../services/search/travelSearchService';
import { useBooking } from '../../context/BookingContext';
import { TicketSlotLoader } from '../../components/loaders/TravelLoaders';
import { SearchResultNotice } from '../../components/search/SearchResultNotice';
import { SearchAlternatives } from '../../components/search/SearchAlternatives';
import { LocationAutocomplete } from '../../components/search/LocationAutocomplete';
import { PricingSummaryCard } from '../../components/pricing/PricingSummaryCard';
import { useCardLimit, ViewMoreControl } from '../../components/ui/ViewMoreControl';
import { useBatchPricingQuotes } from '../../hooks/useBatchPricingQuotes';
import { usePricingQuote } from '../../hooks/usePricingQuote';
import { fetchBusQuote } from '../../services/pricing/pricingService';
import { PricingQuoteResponse } from '../../types/pricing';
import { isoDateOffset, formatCurrency, formatDateWithWeekday } from '../../utils/format';
import './buses.css';

const ROUTES = [['Thanjavur', 'Chennai'], ['Coimbatore', 'Bengaluru'], ['Madurai', 'Chennai'], ['Kochi', 'Bengaluru'], ['Mumbai', 'Goa']];

function clock(value?: string | null): string {
  if (!value) return 'N/A';
  return value.match(/(\d{1,2}:\d{2})/)?.[1] || 'N/A';
}

function duration(departure?: string | null, arrival?: string | null, fallbackDuration?: string | null): string {
  if (!departure || !arrival) return fallbackDuration || 'Arrival N/A';
  const parse = (value: string) => {
    const match = value.match(/(\d{1,2}):(\d{2})/);
    return match ? Number(match[1]) * 60 + Number(match[2]) : 0;
  };
  let minutes = parse(arrival) - parse(departure);
  if (minutes < 0) minutes += 1440;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function normalizeSeatCode(raw: string): string {
  return raw.trim().toUpperCase();
}

export const BusesPage: React.FC = () => {
  const [params] = useSearchParams();
  const [from, setFrom] = useState(params.get('from') || 'Thanjavur');
  const [to, setTo] = useState(params.get('to') || 'Chennai');
  const [date, setDate] = useState(params.get('date') || isoDateOffset(1));
  const [passengers, setPassengers] = useState(Math.max(1, Number(params.get('travellers') || 1)));
  const [buses, setBuses] = useState<Bus[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<TravelSearchStatus>('RESULTS');
  const [message, setMessage] = useState('');
  const [provider, setProvider] = useState<ProviderConnection | null>(null);
  const [alternatives, setAlternatives] = useState<AlternativeModeHint[]>([]);
  const [error, setError] = useState('');
  const [acOnly, setAcOnly] = useState(false);
  const [sleeperOnly, setSleeperOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState(5000);
  const [sort, setSort] = useState<'earliest' | 'latest' | 'lowest' | 'departure'>('earliest');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedBus, setSelectedBus] = useState<Bus | null>(null);
  const busLimit = useCardLimit(`${from}|${to}|${date}|${acOnly}|${sleeperOnly}|${maxPrice}|${sort}`);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [deck, setDeck] = useState<'lower' | 'upper'>('lower');
  const [step, setStep] = useState<'seats' | 'passenger' | 'summary'>('seats');
  const [boarding, setBoarding] = useState('');
  const [dropping, setDropping] = useState('');
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const [phone, setPhone] = useState('');
  const { startBooking, notify, detectLocation, isLocating } = useBooking();

  const runSearch = async (source = from, destination = to) => {
    setError('');
    if (!source.trim() || !destination.trim()) return setError('Enter both departure and destination locations.');
    if (source.trim().toLowerCase() === destination.trim().toLowerCase()) return setError('Departure and destination must be different.');
    if (!date || date < isoDateOffset(0)) return setError('Choose today or a future travel date.');
    setLoading(true);
    setStatus('RESULTS');
    try {
      const result = await searchBusesLive(source, destination, date, passengers, {
        maxPrice,
        busType: sleeperOnly ? 'Sleeper' : acOnly ? 'AC' : undefined,
        sort: sort === 'lowest' ? 'priceAsc' : 'departureAsc',
      });
      setBuses(result.items);
      setStatus(result.status);
      setMessage(result.message);
      setAlternatives(result.alternatives || []);
      setProvider(result.provider);
    } catch (caught) {
      const failure = resolveSearchFailure(caught);
      setBuses([]);
      setAlternatives([]);
      setStatus(failure.status);
      setMessage(failure.message);
      setProvider(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runSearch(from, to);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const visible = buses.filter((bus) => {
      const text = (bus.busType || '').toLowerCase();
      return (!acOnly || text.includes('ac')) && (!sleeperOnly || text.includes('sleeper')) && bus.price <= maxPrice;
    });
    return [...visible].sort((a, b) => {
      if (sort === 'lowest') return a.price - b.price;
      if (sort === 'latest') return clock(b.departureTime).localeCompare(clock(a.departureTime));
      return clock(a.departureTime).localeCompare(clock(b.departureTime));
    });
  }, [buses, acOnly, sleeperOnly, maxPrice, sort]);

  const listQuoteDeps = useMemo(() => String(passengers), [passengers]);
  const { quotesById, errorsById, loading: listQuotesLoading } = useBatchPricingQuotes(
    filtered,
    (bus) =>
      fetchBusQuote({
        busId: bus.id,
        seatCount: passengers,
        busType: bus.busType,
      }),
    listQuoteDeps
  );

  const modalQuoteDeps = useMemo(() => {
    if (!selectedBus) return '';
    return JSON.stringify({
      busId: selectedBus.id,
      seatCount: selectedSeats.length > 0 ? selectedSeats.length : passengers,
      selectedSeats,
      busType: selectedBus.busType,
    });
  }, [selectedBus, selectedSeats, passengers]);

  const modalQuoteFetcher = useMemo<(() => Promise<PricingQuoteResponse>) | null>(() => {
    if (!selectedBus) return null;
    const activeCount = selectedSeats.length > 0 ? selectedSeats.length : passengers;
    return () =>
      fetchBusQuote({
        busId: selectedBus.id,
        seatCount: activeCount,
        selectedSeats: selectedSeats.length > 0 ? selectedSeats : undefined,
        busType: selectedBus.busType,
      });
  }, [selectedBus, selectedSeats, passengers]);

  const {
    quote: modalQuote,
    loading: modalQuoteLoading,
    error: modalQuoteError,
    refresh: refreshModalQuote,
  } = usePricingQuote(modalQuoteFetcher, modalQuoteDeps);

  // Derive booked seats directly from database inventory (never hardcoded)
  const booked = useMemo(() => {
    const set = new Set<string>();
    (selectedBus?.bookedSeats || []).forEach((s) => set.add(normalizeSeatCode(s)));
    return set;
  }, [selectedBus]);

  const seatIds = useMemo(() => {
    const suffix = deck === 'lower' ? 'L' : 'U';
    const base = Array.from({ length: 18 }, (_, i) => `${i + 1}${suffix}`);
    const extras = Array.from(booked).filter((code) => code.endsWith(suffix) && !base.includes(code));
    return [...base, ...extras];
  }, [deck, booked]);

  const openSeats = (bus: Bus) => {
    setSelectedBus(bus);
    setSelectedSeats([]);
    setStep('seats');
    setDeck('lower');
    setBoarding(bus.boardingLocation || bus.boardingPoint || `${from} Bus Stand`);
    setDropping(bus.droppingLocation || bus.droppingPoint || `${to} Bus Stand`);
  };

  const toggleSeat = (seat: string) => {
    if (booked.has(seat) || !selectedBus) return;
    setSelectedSeats((current) => {
      if (current.includes(seat)) return current.filter((item) => item !== seat);
      const maxSelectable = Math.min(passengers, selectedBus.availableSeats);
      if (current.length >= maxSelectable) {
        notify(
          selectedBus.availableSeats < passengers
            ? `Only ${selectedBus.availableSeats} sample seat(s) remain in inventory.`
            : `This search has ${passengers} passenger(s).`,
          'info'
        );
        return current;
      }
      return [...current, seat];
    });
  };

  const continueToPassenger = () => {
    if (!selectedBus) return;
    if (selectedSeats.length > selectedBus.availableSeats) {
      return notify(`Cannot request more than ${selectedBus.availableSeats} available seat(s).`, 'error');
    }
    if (selectedSeats.length !== passengers) {
      return notify(`Select ${passengers} seat(s) to continue.`, 'error');
    }
    setStep('passenger');
  };

  const continueToSummary = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !age || !gender || !/^\d{10}$/.test(phone)) {
      return notify('Complete passenger name, age, gender, and a 10-digit mobile number.', 'error');
    }
    if (!boarding || !dropping) return notify('Select boarding and dropping locations.', 'error');
    setStep('summary');
  };

  const submitRequest = () => {
    if (!selectedBus) return;
    startBooking({
      bookingType: 'BUS',
      referenceId: selectedBus.id,
      title: `${selectedBus.operatorName}${selectedBus.busNumber ? ` (${selectedBus.busNumber})` : ''}`,
      subtitle: `${from} → ${to} · ${selectedSeats.join(', ')}`,
      origin: selectedBus.source || from,
      destination: selectedBus.destination || to,
      travelDate: date,
      passengers: selectedSeats.length || passengers,
      selectedSeats,
      travelClass: selectedBus.busType,
      unitPrice: selectedBus.price,
      seatOrRoom: `${selectedSeats.join(', ')} (${boarding} → ${dropping})`,
    });
    setSelectedBus(null);
  };

  return (
    <section className="bus-page section shell">
      <div className="bus-hero">
        <div>
          <div className="eyebrow">Intercity road travel</div>
          <h1>Go places.<br /><em>Ride comfortably.</em></h1>
          <p>Compare buses, choose seats from database inventory, and review server-calculated SAMPLE/DEMO fares in one place.</p>
        </div>
        <div className="bus-hero-object" aria-hidden="true"><BusIcon size={58} strokeWidth={1.3} /><i /><i /></div>
      </div>

      <form className="bus-search" onSubmit={(event) => { event.preventDefault(); runSearch(); }}>
        <LocationAutocomplete id="bus-from" label="From" value={from} onChange={setFrom} required />
        <button type="button" className="bus-swap" aria-label="Swap locations" onClick={() => { setFrom(to); setTo(from); }}><ArrowLeftRight size={17} /></button>
        <LocationAutocomplete id="bus-to" label="To" value={to} onChange={setTo} required />
        <div className="bus-field">
          <label htmlFor="bus-date">Departure ({date ? formatDateWithWeekday(date).split(',')[0] : ''})</label>
          <input id="bus-date" type="date" min={isoDateOffset(0)} value={date} onChange={(event) => setDate(event.target.value)} />
        </div>
        <div className="bus-field">
          <label htmlFor="bus-passengers">Passengers</label>
          <select id="bus-passengers" value={passengers} onChange={(event) => setPassengers(Number(event.target.value))}>
            {[1, 2, 3, 4, 5, 6].map((count) => <option key={count} value={count}>{count}</option>)}
          </select>
        </div>
        <div className="bus-search-actions">
          <button type="submit" className="bus-search-button"><Search size={18} /> Search buses</button>
          <button
            type="button"
            className="bus-gps-button"
            onClick={async () => {
              try {
                const loc = await detectLocation();
                setFrom(loc.city);
                runSearch(loc.city, to);
              } catch {
                // handled by context toast
              }
            }}
            disabled={isLocating}
          >
            <LocateFixed size={16} /> {isLocating ? 'Locating...' : 'Use GPS'}
          </button>
        </div>
      </form>

      {error && <div className="bus-error">{error}</div>}
      <div className="bus-popular">
        <span>Popular</span>
        {ROUTES.map(([a, b]) => (
          <button type="button" key={`${a}-${b}`} onClick={() => { setFrom(a); setTo(b); runSearch(a, b); }}>
            {a} <b>→</b> {b}
          </button>
        ))}
      </div>

      {loading ? <TicketSlotLoader kind="BUS" label={`Finding buses from ${from} to ${to}`} /> : (
        <div className="bus-results-layout">
          <button type="button" className="mobile-filter-button" onClick={() => setFiltersOpen(true)}><SlidersHorizontal size={16} /> Filters</button>
          <aside className={`bus-filters ${filtersOpen ? 'open' : ''}`}>
            <div className="bus-filter-title"><strong>Filters</strong><button type="button" aria-label="Close filters" onClick={() => setFiltersOpen(false)}><X size={18} /></button></div>
            <label><input type="checkbox" checked={acOnly} onChange={(event) => setAcOnly(event.target.checked)} /> AC buses</label>
            <label><input type="checkbox" checked={sleeperOnly} onChange={(event) => setSleeperOnly(event.target.checked)} /> Sleeper</label>
            <div className="bus-price-filter">
              <label htmlFor="bus-price">Max fare <strong>{formatCurrency(maxPrice)}</strong></label>
              <input id="bus-price" type="range" min="500" max="5000" step="100" value={maxPrice} onChange={(event) => setMaxPrice(Number(event.target.value))} />
            </div>
          </aside>

          <div className="bus-results">
            <div className="bus-toolbar">
              <div><strong>{filtered.length}</strong> buses found · {formatDateWithWeekday(date)}</div>
              <label>
                Sort
                <select value={sort} onChange={(event) => setSort(event.target.value as typeof sort)}>
                  <option value="earliest">Earliest</option>
                  <option value="latest">Latest</option>
                  <option value="lowest">Cheapest</option>
                </select>
              </label>
            </div>
            <SearchResultNotice status={status} message={message} provider={provider} />
            <SearchAlternatives alternatives={alternatives} from={from} to={to} date={date} travellers={passengers} />
            {status === 'RESULTS' && filtered.slice(0, busLimit.limit).map((bus, index) => {
              const busQuote = quotesById[bus.id];
              const busQuoteError = errorsById[bus.id];
              const depClock = clock(bus.departureTime);
              const arrClock = clock(bus.arrivalTime);
              const durLabel = duration(bus.departureTime, bus.arrivalTime, bus.duration);
              return (
                <article className="bus-card" key={bus.id}>
                  <div className="bus-card-main">
                    <div className="bus-operator">
                      <div className="bus-mark"><BusIcon size={21} /></div>
                      <div>
                        <strong>{bus.operatorName}</strong>
                        <span>{bus.busType}{bus.busNumber ? ` · ${bus.busNumber}` : ''}</span>
                      </div>
                    </div>
                    <div className="bus-timeline">
                      <div>
                        <strong>{depClock}</strong>
                        <span>{bus.boardingLocation || bus.source}</span>
                      </div>
                      <div className="bus-duration">
                        <i /><span>{durLabel}</span><i />
                      </div>
                      <div>
                        <strong>{arrClock}</strong>
                        <span>{bus.droppingLocation || bus.destination}</span>
                      </div>
                    </div>
                    <div className="bus-rating"><Star size={13} fill="currentColor" /> {(4.2 - (index % 3) * 0.2).toFixed(1)}</div>
                  </div>
                  <div className="bus-card-side">
                    <div className="bus-amenities"><span><Wifi size={14} /> Wi-Fi</span><span><PlugZap size={14} /> Charging</span><span><BedDouble size={14} /> Rest</span></div>
                    <div className="demo-bus-badge">DEMO DATA · {(bus.bookedSeats?.length || 0)} pre-booked seats</div>
                    <div className="bus-fare">
                      <span>{bus.availableSeats} seats left</span>
                      <strong>
                        {listQuotesLoading && !busQuote && !busQuoteError
                          ? 'Calculating...'
                          : busQuoteError
                          ? 'Unavailable'
                          : busQuote?.finalAmount != null
                          ? formatCurrency(busQuote.finalAmount)
                          : formatCurrency(bus.price)}
                        <small>
                          {busQuote
                            ? `DEMO total (${passengers} seat${passengers > 1 ? 's' : ''}) · ${formatCurrency(bus.price)}/seat`
                            : busQuoteError || 'illustrative fare'}
                        </small>
                      </strong>
                    </div>
                    <button type="button" onClick={() => openSeats(bus)} disabled={bus.availableSeats < 1}>
                      {bus.availableSeats < 1 ? 'Sold Out' : 'View demo seats'} <Armchair size={16} />
                    </button>
                  </div>
                </article>
              );
            })}
            {status === 'RESULTS' && (
              <ViewMoreControl
                total={filtered.length}
                visible={busLimit.limit}
                onViewMore={busLimit.showMore}
                onShowLess={busLimit.showLess}
                label="buses"
              />
            )}
            {status === 'RESULTS' && filtered.length === 0 && (
              <div className="bus-empty">
                <Search size={28} />
                <strong>No buses match these filters</strong>
                <span>Increase the fare limit or clear a filter.</span>
              </div>
            )}
          </div>
        </div>
      )}

      {selectedBus && (
        <div className="seat-overlay" role="dialog" aria-modal="true" aria-label="Bus seat selection">
          <div className="seat-modal">
            <div className="seat-header">
              <div>
                <span className="pill-badge">
                  <span className="pill-dot live" /> DATABASE SEAT INVENTORY · DEMO
                </span>
                <h2>{selectedBus.operatorName}{selectedBus.busNumber ? ` · ${selectedBus.busNumber}` : ''}</h2>
                <p>{selectedBus.source} → {selectedBus.destination} · {formatDateWithWeekday(date)}</p>
              </div>
              <button type="button" className="icon-button" aria-label="Close" onClick={() => setSelectedBus(null)}><X size={18} /></button>
            </div>
            {step === 'seats' && (
              <div className="seat-layout">
                <div className="deck-switch">
                  <button type="button" className={deck === 'lower' ? 'active' : ''} onClick={() => setDeck('lower')}>Lower deck ({seatIds.filter((s) => deck === 'lower' && !booked.has(s)).length} open)</button>
                  <button type="button" className={deck === 'upper' ? 'active' : ''} onClick={() => setDeck('upper')}>Upper deck</button>
                </div>
                <div className="seat-map">
                  <div className="driver"><span /><small>DRIVER · {selectedBus.busType}</small></div>
                  <div className="seat-grid">
                    {seatIds.map((seat) => {
                      const taken = booked.has(seat);
                      const chosen = selectedSeats.includes(seat);
                      return (
                        <button type="button" key={seat} disabled={taken} className={taken ? 'taken' : chosen ? 'chosen' : ''} onClick={() => toggleSeat(seat)}>
                          <strong>{seat}</strong><small>{taken ? 'Booked' : chosen ? 'Chosen' : '₹'}</small>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <aside className="seat-summary">
                  <div className="seat-legend"><span><i />Available</span><span><i className="chosen" />Selected</span><span><i className="taken" />Reserved</span></div>
                  <div><span>Selected seats</span><strong>{selectedSeats.join(', ') || 'None'}</strong></div>
                  <div><span>Passengers</span><strong>{passengers}</strong></div>
                  <div><span>Inventory left</span><strong>{selectedBus.availableSeats} / {selectedBus.totalSeats || 36}</strong></div>
                  <div className="seat-total">
                    <span>DEMO Total</span>
                    <strong>
                      {modalQuoteLoading
                        ? 'Calculating...'
                        : modalQuote?.finalAmount != null
                        ? formatCurrency(modalQuote.finalAmount)
                        : modalQuoteError || '—'}
                    </strong>
                  </div>
                  <button type="button" className="button button-coral" disabled={selectedSeats.length !== passengers || modalQuoteLoading || Boolean(modalQuoteError)} onClick={continueToPassenger}>
                    Continue
                  </button>
                </aside>
              </div>
            )}
            {step === 'passenger' && (
              <form className="passenger-layout" onSubmit={continueToSummary}>
                <div className="passenger-form">
                  <div className="bus-field"><label htmlFor="passenger-name">Full name</label><input id="passenger-name" value={name} onChange={(event) => setName(event.target.value)} required /></div>
                  <div className="passenger-two">
                    <div className="bus-field"><label htmlFor="passenger-age">Age</label><input id="passenger-age" type="number" min="1" max="100" value={age} onChange={(event) => setAge(event.target.value)} required /></div>
                    <div className="bus-field"><label htmlFor="passenger-gender">Gender</label><select id="passenger-gender" value={gender} onChange={(event) => setGender(event.target.value)} required><option value="">Select</option><option>Male</option><option>Female</option><option>Other</option></select></div>
                  </div>
                  <div className="bus-field"><label htmlFor="passenger-phone">Mobile number (10 digits)</label><input id="passenger-phone" type="tel" value={phone} onChange={(event) => setPhone(event.target.value.replace(/\D/g, '').slice(0, 10))} required /></div>
                  <div className="passenger-two">
                    <div className="bus-field">
                      <label htmlFor="boarding">Boarding point</label>
                      <select id="boarding" value={boarding} onChange={(event) => setBoarding(event.target.value)}>
                        {selectedBus.boardingLocation && <option value={selectedBus.boardingLocation}>{selectedBus.boardingLocation}</option>}
                        <option value={`${from} Bus Stand`}>{from} Bus Stand</option>
                        <option value={`${from} Central`}>{from} Central</option>
                      </select>
                    </div>
                    <div className="bus-field">
                      <label htmlFor="dropping">Dropping point</label>
                      <select id="dropping" value={dropping} onChange={(event) => setDropping(event.target.value)}>
                        {selectedBus.droppingLocation && <option value={selectedBus.droppingLocation}>{selectedBus.droppingLocation}</option>}
                        <option value={`${to} Bus Stand`}>{to} Bus Stand</option>
                        <option value={`${to} Central`}>{to} Central</option>
                      </select>
                    </div>
                  </div>
                  <div className="passenger-actions">
                    <button type="button" className="button button-quiet" onClick={() => setStep('seats')}>Back</button>
                    <button type="submit" className="button button-coral">Review booking</button>
                  </div>
                </div>
              </form>
            )}
            {step === 'summary' && (
              <div className="summary-layout">
                <div className="summary-card">
                  <strong>Trip summary</strong>
                  <div><span>Route</span><b>{selectedBus.source} → {selectedBus.destination}</b></div>
                  <div><span>Date</span><b>{formatDateWithWeekday(date)}</b></div>
                  <div><span>Seats</span><b>{selectedSeats.join(', ')}</b></div>
                  <div><span>Passenger</span><b>{name} · {gender} · {age}</b></div>
                  <div><span>Boarding</span><b>{boarding}</b></div>
                  <div><span>Dropping</span><b>{dropping}</b></div>
                </div>
                <PricingSummaryCard
                  quote={modalQuote}
                  loading={modalQuoteLoading}
                  error={modalQuoteError}
                  onRetry={refreshModalQuote}
                  meta={{ travelDates: formatDateWithWeekday(date) }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                  <button type="button" className="button button-quiet" onClick={() => setStep('passenger')}>Back</button>
                  <button
                    type="button"
                    className="button button-coral"
                    onClick={submitRequest}
                    disabled={modalQuoteLoading || Boolean(modalQuoteError)}
                  >
                    Book Bus ↗
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
