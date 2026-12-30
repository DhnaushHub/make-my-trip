import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronDown, ChevronUp, ExternalLink, LocateFixed, Plane, Search } from 'lucide-react';
import { AlternativeModeHint, Flight, ProviderConnection, ResolvedPlace, TravelSearchStatus } from '../../types';
import { resolveSearchFailure, searchFlightsLive } from '../../services/search/travelSearchService';
import { useBooking } from '../../context/BookingContext';
import { TicketSlotLoader } from '../../components/loaders/TravelLoaders';
import { LiveRouteMap } from '../../components/map/LiveRouteMap';
import { TicketCard } from '../../components/cards/TicketCard';
import { SearchResultNotice } from '../../components/search/SearchResultNotice';
import { SearchAlternatives } from '../../components/search/SearchAlternatives';
import { CatalogFilters, CatalogFilterState, toOptionalNumber } from '../../components/search/CatalogFilters';
import { LocationAutocomplete } from '../../components/search/LocationAutocomplete';
import { PricingSummaryCard } from '../../components/pricing/PricingSummaryCard';
import { useCardLimit, ViewMoreControl } from '../../components/ui/ViewMoreControl';
import { SafeImage } from '../../components/ui/SafeImage';
import { useBatchPricingQuotes } from '../../hooks/useBatchPricingQuotes';
import { fetchFlightQuote } from '../../services/pricing/pricingService';
import { isoDateOffset, formatCurrency, formatDateWithWeekday } from '../../utils/format';

export const FlightsPage: React.FC = () => {
  const [params] = useSearchParams();
  const [from, setFrom] = useState(params.get('from') || 'Mumbai');
  const [to, setTo] = useState(params.get('to') || 'Goa');
  const [date, setDate] = useState(params.get('date') || isoDateOffset(1));
  const [returnDate, setReturnDate] = useState(params.get('returnDate') || '');
  const [adults, setAdults] = useState(Math.max(1, Number(params.get('travellers') || 1)));
  const [children, setChildren] = useState(0);
  const [infants, setInfants] = useState(0);
  const [travelClass, setTravelClass] = useState(params.get('class') || '');
  const [includeBaggage, setIncludeBaggage] = useState(true);
  const [expandedFlightId, setExpandedFlightId] = useState<string | null>(null);
  const [filters, setFilters] = useState<CatalogFilterState>({ minPrice: '', maxPrice: '', sort: 'priceAsc' });

  const [flights, setFlights] = useState<Flight[]>([]);
  const flightLimit = useCardLimit(`${from}|${to}|${date}|${flights.length}`);
  const [alternatives, setAlternatives] = useState<AlternativeModeHint[]>([]);
  const [originPlace, setOriginPlace] = useState<ResolvedPlace | null>(null);
  const [destPlace, setDestPlace] = useState<ResolvedPlace | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchStatus, setSearchStatus] = useState<TravelSearchStatus>('RESULTS');
  const [searchMessage, setSearchMessage] = useState('');
  const [provider, setProvider] = useState<ProviderConnection | null>(null);

  const { startBooking, detectLocation, isLocating, geoLocation } = useBooking();
  const totalTravellers = adults + children + infants;

  const runSearch = async (f = from, t = to) => {
    setLoading(true);
    setSearchStatus('RESULTS');
    try {
      const res = await searchFlightsLive(f, t, date, totalTravellers, {
        minPrice: toOptionalNumber(filters.minPrice),
        maxPrice: toOptionalNumber(filters.maxPrice),
        sort: filters.sort,
        travelClass: travelClass || undefined,
      }, returnDate);
      setFlights(res.items);
      setOriginPlace(res.originPlace);
      setDestPlace(res.destPlace);
      setSearchStatus(res.status);
      setSearchMessage(res.message);
      setProvider(res.provider);
      setAlternatives(res.alternatives || []);
    } catch (error) {
      const failure = resolveSearchFailure(error);
      setFlights([]);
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

  const quoteDepsKey = useMemo(
    () => `${adults}|${children}|${infants}|${travelClass}|${includeBaggage}`,
    [adults, children, infants, travelClass, includeBaggage]
  );

  const {
    quotesById,
    errorsById,
    loading: quotesLoading,
    refresh: refreshQuotes,
  } = useBatchPricingQuotes(
    flights,
    (flt) =>
      fetchFlightQuote({
        flightId: flt.id,
        adults,
        children,
        infants,
        passengers: totalTravellers,
        travelClass: travelClass || flt.cabinClass || undefined,
        selectedAddOns: includeBaggage ? ['INCLUDED_BAGGAGE'] : [],
      }),
    quoteDepsKey
  );

  return (
    <section className="section shell" style={{ display: 'grid', gap: '26px' }}>
      <div>
        <div className="eyebrow">Database flight listings · SAMPLE / DEMO</div>
        <h1 className="display" style={{ marginTop: '10px', fontSize: 'clamp(2rem, 4vw, 3.4rem)' }}>
          Find Flights
        </h1>
        <p className="muted">
          Results come from stored sample listings and authoritative backend DEMO quotes. A booking request is not an airline-confirmed reservation.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runSearch();
        }}
        className="glass-panel"
        style={{
          padding: '18px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))',
          gap: '12px',
          alignItems: 'end',
        }}
      >
        <LocationAutocomplete id="fl-from" label="From" value={from} onChange={setFrom} required />
        <LocationAutocomplete id="fl-to" label="To" value={to} onChange={setTo} required />
        <div className="field">
          <label htmlFor="fl-date">Departure ({formatDateWithWeekday(date).split(',')[0]})</label>
          <input id="fl-date" type="date" min={isoDateOffset(0)} value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="fl-return">Return</label>
          <input id="fl-return" type="date" min={date} value={returnDate} onChange={(e) => setReturnDate(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="fl-adults">Adults</label>
          <select id="fl-adults" value={adults} onChange={(e) => {
            const nextAdults = Number(e.target.value);
            setAdults(nextAdults);
            if (infants > nextAdults) setInfants(nextAdults);
          }}>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>{n} adult{n > 1 ? 's' : ''}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="fl-children">Children</label>
          <select id="fl-children" value={children} onChange={(e) => setChildren(Number(e.target.value))}>
            {[0, 1, 2, 3, 4].map((n) => (
              <option key={n} value={n}>{n} child{n === 1 ? '' : 'ren'}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="fl-infants">Infants</label>
          <select id="fl-infants" value={infants} onChange={(e) => setInfants(Number(e.target.value))}>
            {Array.from({ length: adults + 1 }, (_, n) => (
              <option key={n} value={n}>{n} infant{n === 1 ? '' : 's'}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="fl-class">Class</label>
          <select id="fl-class" value={travelClass} onChange={(e) => setTravelClass(e.target.value)}>
            <option value="">Any</option>
            <option value="Economy">Economy</option>
            <option value="Business">Business</option>
            <option value="First">First</option>
          </select>
        </div>
        <div className="search-form-actions">
          <button type="submit" className="button button-coral search-submit-btn">
            <Search size={16} /> Search Flights
          </button>
          <button
            type="button"
            className="button button-quiet search-gps-btn"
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
            title="Use current geolocation"
          >
            <LocateFixed size={16} /> {isLocating ? 'Locating...' : 'Use GPS'}
          </button>
        </div>
      </form>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', alignItems: 'center' }}>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--silver)', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={includeBaggage}
            onChange={(e) => setIncludeBaggage(e.target.checked)}
          />
          Show included sample baggage breakdown
        </label>
      </div>

      <CatalogFilters
        value={filters}
        onChange={setFilters}
        sortOptions={[
          { value: 'priceAsc', label: 'Lowest price' },
          { value: 'priceDesc', label: 'Highest price' },
          { value: 'durationAsc', label: 'Shortest duration' },
        ]}
      />
      <button type="button" className="button button-quiet" onClick={() => runSearch()} style={{ justifySelf: 'start' }}>
        Apply filters
      </button>

      {destPlace && (
        <div
          className="glass-panel media-feature-card"
          style={{
            gap: '20px',
            alignItems: 'center',
          }}
        >
          <SafeImage
            src={destPlace.imageUrl}
            alt={destPlace.displayName}
            fallbackLabel="Destination photo"
            style={{ width: '100%', height: '200px' }}
          />
          <div style={{ padding: '18px', display: 'grid', gap: '8px' }}>
            <span className="pill-badge">
              <span className="pill-dot live" /> SAMPLE destination insight
            </span>
            <h2 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '24px' }}>{destPlace.displayName}</h2>
            <p className="muted" style={{ margin: 0, fontSize: '14px' }}>{destPlace.summary}</p>
            <a href={destPlace.googleFlightsUrl} target="_blank" rel="noreferrer" className="button button-quiet" style={{ minHeight: '36px', padding: '0 12px', fontSize: '12px', justifySelf: 'start' }}>
              Compare on Google Flights <ExternalLink size={12} />
            </a>
          </div>
        </div>
      )}

      <LiveRouteMap origin={originPlace} destination={destPlace} geoLocation={geoLocation} />

      {loading ? (
        <TicketSlotLoader kind="FLIGHT" label={`Searching sample flights from ${from} to ${to}...`} />
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          <SearchResultNotice status={searchStatus} message={searchMessage} provider={provider} />
          <SearchAlternatives alternatives={alternatives} from={from} to={to} date={date} travellers={totalTravellers} />
          {searchStatus === 'RESULTS' && flights.slice(0, flightLimit.limit).map((flt) => {
            const quote = quotesById[flt.id] || null;
            const quoteError = errorsById[flt.id] || null;
            const expanded = expandedFlightId === flt.id;

            return (
              <TicketCard
                key={flt.id}
                badge={`${flt.cabinClass || 'Economy'} · SAMPLE`}
                title={`${flt.airline} · ${flt.flightNo}`}
                subtitle={quote ? quote.disclaimer : 'Authoritative DEMO estimate in INR'}
                origin={flt.from}
                originTime={flt.departureTime}
                destination={flt.to}
                destinationTime={flt.arrivalTime}
                durationOrMeta={flt.duration}
                seatsText={`${flt.availableSeats} seats in sample inventory`}
                price={quote?.finalAmount ?? null}
                priceLoading={quotesLoading && !quote && !quoteError}
                priceError={quoteError}
                priceLabel={
                  quote && quote.baseAmount != null
                    ? `DEMO total · base ${formatCurrency(quote.baseAmount)} + tax ${formatCurrency(quote.taxesTotal + quote.chargesTotal)}`
                    : `${totalTravellers} passenger(s) · SAMPLE/DEMO`
                }
                ctaLabel="Book Flight"
                icon={<Plane size={18} />}
                onSelect={() =>
                  startBooking({
                    bookingType: 'FLIGHT',
                    referenceId: flt.id,
                    title: `${flt.airline} (${flt.flightNo})`,
                    subtitle: `${flt.from} → ${flt.to} · ${flt.departureTime}`,
                    origin: flt.from,
                    destination: flt.to,
                    travelDate: date,
                    passengers: totalTravellers,
                    adults,
                    children,
                    infants,
                    travelClass: travelClass || flt.cabinClass || 'Economy',
                    unitPrice: flt.price,
                  })
                }
                footer={(
                  <div style={{ display: 'grid', gap: '10px', paddingTop: '6px' }}>
                    <button
                      type="button"
                      className="button button-quiet"
                      onClick={() => setExpandedFlightId(expanded ? null : flt.id)}
                      style={{ justifySelf: 'start', minHeight: '34px', padding: '0 12px', fontSize: '12px' }}
                    >
                      {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      {expanded ? 'Hide DEMO fare breakdown' : 'View DEMO fare breakdown'}
                    </button>
                    {expanded && (
                      <PricingSummaryCard
                        quote={quote}
                        loading={quotesLoading && !quote && !quoteError}
                        error={quoteError}
                        onRetry={refreshQuotes}
                        meta={{ travelDates: flt.scheduledDate || date }}
                      />
                    )}
                  </div>
                )}
              />
            );
          })}
          {searchStatus === 'RESULTS' && (
            <ViewMoreControl
              total={flights.length}
              visible={flightLimit.limit}
              onViewMore={flightLimit.showMore}
              onShowLess={flightLimit.showLess}
              label="flights"
            />
          )}
        </div>
      )}
    </section>
  );
};
