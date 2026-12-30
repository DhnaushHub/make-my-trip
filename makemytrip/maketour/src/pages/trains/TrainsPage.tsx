import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronDown, ChevronUp, LocateFixed, Search, Train as TrainIcon } from 'lucide-react';
import { AlternativeModeHint, ProviderConnection, ResolvedPlace, Train, TravelSearchStatus } from '../../types';
import { resolveSearchFailure, searchTrainsLive } from '../../services/search/travelSearchService';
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
import { useBatchPricingQuotes } from '../../hooks/useBatchPricingQuotes';
import { fetchTrainQuote } from '../../services/pricing/pricingService';
import { formatCurrency, formatDateWithWeekday, isoDateOffset } from '../../utils/format';

export const TrainsPage: React.FC = () => {
  const [params] = useSearchParams();
  const [from, setFrom] = useState(params.get('from') || 'Mumbai');
  const [to, setTo] = useState(params.get('to') || 'Goa');
  const [date, setDate] = useState(params.get('date') || isoDateOffset(1));
  const [passengers, setPassengers] = useState(Number(params.get('travellers') || 1));
  const [travelClass, setTravelClass] = useState(params.get('class') || '');
  const [expandedTrainId, setExpandedTrainId] = useState<string | null>(null);
  const [filters, setFilters] = useState<CatalogFilterState>({ minPrice: '', maxPrice: '', sort: 'priceAsc' });
  const [trains, setTrains] = useState<Train[]>([]);
  const trainLimit = useCardLimit(`${from}|${to}|${date}|${trains.length}`);
  const [alternatives, setAlternatives] = useState<AlternativeModeHint[]>([]);
  const [originPlace, setOriginPlace] = useState<ResolvedPlace | null>(null);
  const [destPlace, setDestPlace] = useState<ResolvedPlace | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchStatus, setSearchStatus] = useState<TravelSearchStatus>('RESULTS');
  const [searchMessage, setSearchMessage] = useState('');
  const [provider, setProvider] = useState<ProviderConnection | null>(null);

  const { startBooking, detectLocation, isLocating, geoLocation } = useBooking();

  const runSearch = async (f = from, t = to) => {
    setLoading(true);
    setSearchStatus('RESULTS');
    try {
      const res = await searchTrainsLive(f, t, date, passengers, {
        minPrice: toOptionalNumber(filters.minPrice),
        maxPrice: toOptionalNumber(filters.maxPrice),
        sort: filters.sort,
        travelClass: travelClass || undefined,
      });
      setTrains(res.items);
      setOriginPlace(res.originPlace);
      setDestPlace(res.destPlace);
      setSearchStatus(res.status);
      setSearchMessage(res.message);
      setProvider(res.provider);
      setAlternatives(res.alternatives || []);
    } catch (error) {
      const failure = resolveSearchFailure(error);
      setTrains([]);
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

  const quoteDepsKey = useMemo(() => `${passengers}|${travelClass}`, [passengers, travelClass]);

  const {
    quotesById,
    errorsById,
    loading: quotesLoading,
    refresh: refreshQuotes,
  } = useBatchPricingQuotes(
    trains,
    (trn) =>
      fetchTrainQuote({
        trainId: trn.id,
        travelClass: travelClass || trn.trainClass,
        passengerCount: passengers,
      }),
    quoteDepsKey
  );

  return (
    <section className="section shell" style={{ display: 'grid', gap: '26px' }}>
      <div>
        <div className="eyebrow">Database train listings · SAMPLE / DEMO</div>
        <h1 className="display" style={{ marginTop: '10px', fontSize: 'clamp(2rem, 4vw, 3.4rem)' }}>
          Find Train Schedules
        </h1>
        <p className="muted">Searches train listings stored by this app with server-calculated DEMO fares. A request is not confirmed by a rail operator.</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runSearch();
        }}
        className="glass-panel"
        style={{ padding: '18px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '12px', alignItems: 'end' }}
      >
        <LocationAutocomplete id="tr-from" label="From station / city" value={from} onChange={setFrom} required />
        <LocationAutocomplete id="tr-to" label="To station / city" value={to} onChange={setTo} required />
        <div className="field">
          <label htmlFor="tr-date">Journey date ({formatDateWithWeekday(date).split(',')[0]})</label>
          <input id="tr-date" type="date" min={isoDateOffset(0)} value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="tr-pax">Passengers</label>
          <select id="tr-pax" value={passengers} onChange={(e) => setPassengers(Number(e.target.value))}>
            {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="tr-class">Class</label>
          <select id="tr-class" value={travelClass} onChange={(e) => setTravelClass(e.target.value)}>
            <option value="">Any</option>
            <option value="SL">SL</option>
            <option value="3A">3A</option>
            <option value="2A">2A</option>
            <option value="1A">1A</option>
            <option value="CC">CC</option>
          </select>
        </div>
        <div className="search-form-actions">
          <button type="submit" className="button button-coral search-submit-btn"><Search size={16} /> Find Trains</button>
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
          >
            <LocateFixed size={16} /> {isLocating ? 'Locating...' : 'Use GPS'}
          </button>
        </div>
      </form>

      <CatalogFilters
        value={filters}
        onChange={setFilters}
        sortOptions={[
          { value: 'priceAsc', label: 'Lowest price' },
          { value: 'priceDesc', label: 'Highest price' },
          { value: 'departureAsc', label: 'Earliest departure' },
        ]}
      />
      <button type="button" className="button button-quiet" onClick={() => runSearch()} style={{ justifySelf: 'start' }}>Apply filters</button>

      <LiveRouteMap origin={originPlace} destination={destPlace} geoLocation={geoLocation} />

      {loading ? (
        <TicketSlotLoader kind="TRAIN" label={`Searching sample trains from ${from} to ${to}...`} />
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          <SearchResultNotice status={searchStatus} message={searchMessage} provider={provider} />
          <SearchAlternatives alternatives={alternatives} from={from} to={to} date={date} travellers={passengers} />
          {searchStatus === 'RESULTS' && trains.slice(0, trainLimit.limit).map((trn) => {
            const quote = quotesById[trn.id] || null;
            const quoteError = errorsById[trn.id] || null;
            const expanded = expandedTrainId === trn.id;

            return (
              <TicketCard
                key={trn.id}
                badge={`Class ${trn.trainClass} · SAMPLE`}
                title={trn.trainName}
                subtitle={`Train #${trn.trainNumber} · ${quote ? 'Authoritative DEMO estimate' : 'Stored sample schedule'}`}
                origin={trn.source}
                originTime={String(trn.departureTime)}
                destination={trn.destination}
                destinationTime={String(trn.arrivalTime)}
                durationOrMeta={trn.distanceKm ? `${trn.distanceKm} km` : 'Express Rail'}
                seatsText={`${trn.availableSeats} berths in sample inventory`}
                price={quote?.finalAmount ?? null}
                priceLoading={quotesLoading && !quote && !quoteError}
                priceError={quoteError}
                priceLabel={
                  quote && quote.baseAmount != null
                    ? `DEMO total · base ${formatCurrency(quote.baseAmount)} + fee ${formatCurrency(quote.chargesTotal + quote.taxesTotal)}`
                    : `${passengers} passenger(s) · Class ${trn.trainClass}`
                }
                ctaLabel="Book Train"
                icon={<TrainIcon size={18} />}
                onSelect={() =>
                  startBooking({
                    bookingType: 'TRAIN',
                    referenceId: trn.id,
                    title: `${trn.trainName} (${trn.trainNumber})`,
                    subtitle: `${trn.source} → ${trn.destination} · Class ${trn.trainClass}`,
                    origin: trn.source,
                    destination: trn.destination,
                    travelDate: date,
                    passengers,
                    travelClass: trn.trainClass,
                    unitPrice: trn.price,
                  })
                }
                footer={(
                  <div style={{ display: 'grid', gap: '10px', paddingTop: '6px' }}>
                    <button
                      type="button"
                      className="button button-quiet"
                      onClick={() => setExpandedTrainId(expanded ? null : trn.id)}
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
                        meta={{ travelDates: date }}
                      />
                    )}
                  </div>
                )}
              />
            );
          })}
          {searchStatus === 'RESULTS' && (
            <ViewMoreControl
              total={trains.length}
              visible={trainLimit.limit}
              onViewMore={trainLimit.showMore}
              onShowLess={trainLimit.showLess}
              label="trains"
            />
          )}
        </div>
      )}
    </section>
  );
};
