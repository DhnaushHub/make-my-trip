import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Car, ChevronDown, ChevronUp, LocateFixed, Search } from 'lucide-react';
import { resolveSearchFailure, searchCabsLive } from '../../services/search/travelSearchService';
import { useBooking } from '../../context/BookingContext';
import { TicketSlotLoader } from '../../components/loaders/TravelLoaders';
import { formatCurrency, formatDateWithWeekday, isoDateOffset } from '../../utils/format';
import { AlternativeModeHint, CabListing, ProviderConnection, TravelSearchStatus } from '../../types';
import { SearchResultNotice } from '../../components/search/SearchResultNotice';
import { SearchAlternatives } from '../../components/search/SearchAlternatives';
import { CatalogFilters, CatalogFilterState, toOptionalNumber } from '../../components/search/CatalogFilters';
import { LocationAutocomplete } from '../../components/search/LocationAutocomplete';
import { useCardLimit, ViewMoreControl } from '../../components/ui/ViewMoreControl';
import { TicketCard } from '../../components/cards/TicketCard';
import { PricingSummaryCard } from '../../components/pricing/PricingSummaryCard';
import { useBatchPricingQuotes } from '../../hooks/useBatchPricingQuotes';
import { fetchCabQuote } from '../../services/pricing/pricingService';

export const CabsPage: React.FC = () => {
  const [params] = useSearchParams();
  const [from, setFrom] = useState(params.get('from') || 'Mumbai');
  const [to, setTo] = useState(params.get('to') || 'Goa');
  const [date, setDate] = useState(params.get('date') || isoDateOffset(1));
  const [time, setTime] = useState(params.get('time') || '10:00');
  const [passengers, setPassengers] = useState(Number(params.get('travellers') || 1));
  const [vehicle, setVehicle] = useState(params.get('vehicle') || '');
  const [expandedCabId, setExpandedCabId] = useState<string | null>(null);
  const [filters, setFilters] = useState<CatalogFilterState>({ minPrice: '', maxPrice: '', sort: 'priceAsc' });
  const [cabs, setCabs] = useState<CabListing[]>([]);
  const cabLimit = useCardLimit(`${from}|${to}|${date}|${cabs.length}`);
  const [alternatives, setAlternatives] = useState<AlternativeModeHint[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchStatus, setSearchStatus] = useState<TravelSearchStatus>('RESULTS');
  const [searchMessage, setSearchMessage] = useState('');
  const [provider, setProvider] = useState<ProviderConnection | null>(null);
  const { detectLocation, isLocating, startBooking } = useBooking();

  const runSearch = async (f = from, t = to) => {
    setLoading(true);
    setSearchStatus('RESULTS');
    try {
      const res = await searchCabsLive(f, t, date, passengers, {
        minPrice: toOptionalNumber(filters.minPrice),
        maxPrice: toOptionalNumber(filters.maxPrice),
        sort: filters.sort,
        vehicleCategory: vehicle || undefined,
      });
      setCabs(res.items);
      setSearchStatus(res.status);
      setSearchMessage(res.message);
      setProvider(res.provider);
      setAlternatives(res.alternatives || []);
    } catch (error) {
      const failure = resolveSearchFailure(error);
      setCabs([]);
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
    () => `${from}|${to}|${vehicle}|${passengers}`,
    [from, to, vehicle, passengers]
  );

  const {
    quotesById,
    errorsById,
    loading: quotesLoading,
    refresh: refreshQuotes,
  } = useBatchPricingQuotes(
    cabs,
    (cab) =>
      fetchCabQuote({
        cabId: cab.id,
        pickupLocation: from || cab.source,
        dropLocation: to || cab.destination,
        vehicleCategory: vehicle || cab.category || cab.vehicleType,
        passengers,
      }),
    quoteDepsKey
  );

  return (
    <section className="section shell" style={{ display: 'grid', gap: '26px' }}>
      <div>
        <div className="eyebrow">Cab availability · SAMPLE / DEMO</div>
        <h1 className="display" style={{ marginTop: '10px', fontSize: 'clamp(2rem, 4vw, 3.4rem)' }}>Find Cab Availability</h1>
        <p className="muted">Searches stored cab inventory with per-vehicle DEMO fare estimates (never multiplied by passengers). Live availability and booking remain unavailable until an authorized provider is configured.</p>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); runSearch(); }}
        className="glass-panel"
        style={{ padding: '18px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))', gap: '12px', alignItems: 'end' }}
      >
        <LocationAutocomplete id="cb-from" label="Pick-up location" value={from} onChange={setFrom} required />
        <LocationAutocomplete id="cb-to" label="Drop-off location" value={to} onChange={setTo} required />
        <div className="field">
          <label htmlFor="cb-date">Pick-up date ({formatDateWithWeekday(date).split(',')[0]})</label>
          <input id="cb-date" type="date" min={isoDateOffset(0)} value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="cb-time">Pick-up time</label>
          <input id="cb-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="cb-pax">Passengers</label>
          <select id="cb-pax" value={passengers} onChange={(e) => setPassengers(Number(e.target.value))}>
            {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="cb-vehicle">Vehicle</label>
          <select id="cb-vehicle" value={vehicle} onChange={(e) => setVehicle(e.target.value)}>
            <option value="">Any</option>
            <option value="Hatchback">Hatchback</option>
            <option value="Sedan">Sedan</option>
            <option value="SUV">SUV</option>
          </select>
        </div>
        <div className="search-form-actions">
          <button type="submit" className="button button-coral search-submit-btn"><Search size={16} /> Find Rides</button>
          <button
            type="button"
            className="button button-quiet search-gps-btn"
            disabled={isLocating}
            onClick={async () => {
              try {
                const loc = await detectLocation();
                setFrom(loc.city);
                runSearch(loc.city, to);
              } catch {
                // handled by context toast
              }
            }}
          >
            <LocateFixed size={16} /> {isLocating ? 'Locating...' : 'GPS Pickup'}
          </button>
        </div>
      </form>

      <CatalogFilters
        value={filters}
        onChange={setFilters}
        sortOptions={[
          { value: 'priceAsc', label: 'Lowest price' },
          { value: 'priceDesc', label: 'Highest price' },
        ]}
      />
      <button type="button" className="button button-quiet" onClick={() => runSearch()} style={{ justifySelf: 'start' }}>Apply filters</button>

      {loading ? (
        <TicketSlotLoader kind="CAB" label="Searching sample cab listings..." />
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          <SearchResultNotice status={searchStatus} message={searchMessage} provider={provider} />
          <SearchAlternatives alternatives={alternatives} from={from} to={to} date={date} travellers={passengers} />
          {searchStatus === 'RESULTS' && cabs.slice(0, cabLimit.limit).map((cab) => {
            const quote = quotesById[cab.id] || null;
            const quoteError = errorsById[cab.id] || null;
            const expanded = expandedCabId === cab.id;

            return (
              <TicketCard
                key={cab.id}
                badge={`${cab.vehicleType} · SAMPLE`}
                title={cab.providerName}
                subtitle={`${cab.category || cab.vehicleType} · pickup ${time} · ${quote?.details?.distanceNote ? String(quote.details.distanceNote) : 'DEMO estimate'}`}
                origin={cab.source}
                destination={cab.destination}
                durationOrMeta={cab.etaMinutes ? `${cab.etaMinutes} min est.` : (cab.distanceKm ? `${cab.distanceKm} km` : 'Estimated route')}
                seatsText={`${cab.availableSeats} seats in sample inventory`}
                price={quote?.finalAmount ?? null}
                priceLoading={quotesLoading && !quote && !quoteError}
                priceError={quoteError}
                priceLabel={
                  quote && quote.baseAmount != null
                    ? `DEMO cab estimate · base ${formatCurrency(quote.baseAmount)}${quote.distanceAmount ? ` + dist ${formatCurrency(quote.distanceAmount)}` : ''}`
                    : 'Per-vehicle DEMO estimate'
                }
                ctaLabel="Book Cab"
                icon={<Car size={18} />}
                onSelect={() =>
                  startBooking({
                    bookingType: 'CAB',
                    referenceId: cab.id,
                    title: cab.providerName,
                    subtitle: `${cab.source} → ${cab.destination}`,
                    origin: from || cab.source,
                    destination: to || cab.destination,
                    travelDate: date,
                    passengers,
                    travelClass: cab.category || cab.vehicleType,
                    unitPrice: cab.price,
                  })
                }
                footer={(
                  <div style={{ display: 'grid', gap: '10px', paddingTop: '6px' }}>
                    <button
                      type="button"
                      className="button button-quiet"
                      onClick={() => setExpandedCabId(expanded ? null : cab.id)}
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
                        meta={{ travelDates: `${date} at ${time}` }}
                      />
                    )}
                  </div>
                )}
              />
            );
          })}
          {searchStatus === 'RESULTS' && (
            <ViewMoreControl
              total={cabs.length}
              visible={cabLimit.limit}
              onViewMore={cabLimit.showMore}
              onShowLess={cabLimit.showLess}
              label="cabs"
            />
          )}
        </div>
      )}
    </section>
  );
};
