import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ExternalLink, Search, Sparkles } from 'lucide-react';
import { HOLIDAY_PACKAGES } from '../../data/destinations';
import { resolvePlaceAndImage } from '../../services/search/googlePlaceSearch';
import { ResolvedPlace } from '../../types';
import { TicketSlotLoader, TravelResultsSkeleton } from '../../components/loaders/TravelLoaders';
import { formatCurrency } from '../../utils/format';
import { SafeImage } from '../../components/ui/SafeImage';
import { useCardLimit, ViewMoreControl } from '../../components/ui/ViewMoreControl';

export const HolidaysPage: React.FC = () => {
  const [params] = useSearchParams();
  const packageLimit = useCardLimit('holiday-packages');
  const [query, setQuery] = useState(params.get('to') || '');
  const [customPlace, setCustomPlace] = useState<ResolvedPlace | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const handleBuildEscape = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setSearchFailed(false);
    try {
      const resolved = await resolvePlaceAndImage(query.trim(), '', 'holiday');
      setCustomPlace(resolved);
    } catch {
      setSearchFailed(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="section shell" style={{ display: 'grid', gap: '28px' }}>
      <div>
        <div className="eyebrow">Holiday inspiration · No booking provider connected</div>
        <h1 className="display" style={{ marginTop: '10px', fontSize: 'clamp(2rem, 4vw, 3.4rem)' }}>
          Holiday Escapes Built Around Any Place
        </h1>
      </div>
      <p className="muted" style={{ margin: 0 }}>
        Destinations and budgets below are examples for planning only; availability, final prices, and holiday bookings are not connected.
      </p>

      <form
        onSubmit={handleBuildEscape}
        className="glass-panel"
        style={{ padding: '18px', display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'end' }}
      >
        <div className="field" style={{ flex: '1 1 260px' }}>
          <label htmlFor="hol-dest">Dreaming of somewhere specific?</label>
          <input
            id="hol-dest"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g., Munnar, Udaipur, Santorini, Kyoto..."
          />
        </div>
        <button type="submit" className="button button-coral">
          <Search size={16} /> Craft Live Escape
        </button>
      </form>

      {loading && <TicketSlotLoader kind="HOLIDAY" label={`Assembling custom escape for ${query}...`} />}
      {searchFailed && !loading && <TravelResultsSkeleton kind="HOLIDAY" count={1} />}

      {customPlace && !loading && (
        <article className="unique-ticket-card media-feature-card">
          <SafeImage src={customPlace.imageUrl} alt={customPlace.displayName} fallbackLabel="Destination photo" style={{ width: '100%', height: '240px' }} />
          <div style={{ padding: '24px', display: 'grid', gap: '12px' }}>
            <span className="pill-badge"><Sparkles size={13} color="var(--coral)" /> Destination inspiration · {customPlace.shortName}</span>
            <h2 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '26px' }}>{customPlace.displayName}</h2>
            <p className="muted" style={{ margin: 0, fontSize: '14px' }}>{customPlace.summary}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
              <a href={customPlace.googleSearchUrl} target="_blank" rel="noreferrer" className="button button-quiet">
                Google Travel Guide <ExternalLink size={13} />
              </a>
            </div>
          </div>
        </article>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '16px' }}>
        {HOLIDAY_PACKAGES.slice(0, packageLimit.limit).map((pkg) => (
          <article key={pkg.id} className="unique-ticket-card" style={{ borderRadius: '22px' }}>
            <SafeImage src={pkg.imageUrl} alt={pkg.name} fallbackLabel="Escape photo" style={{ width: '100%', height: '210px' }} />
            <div style={{ padding: '20px', display: 'grid', gap: '10px' }}>
              <span style={{ color: 'var(--accent-text)', fontSize: '13px', fontWeight: 600 }}>{pkg.place}</span>
              <h3 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '21px' }}>{pkg.name}</h3>
              <ul className="muted" style={{ margin: 0, paddingLeft: '18px', fontSize: '13px' }}>
                {pkg.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
                <span className="muted">Example budget: {formatCurrency(pkg.price)}</span>
                <span className="pill-badge">Not bookable</span>
              </div>
            </div>
          </article>
        ))}
      </div>
      <ViewMoreControl
        total={HOLIDAY_PACKAGES.length}
        visible={packageLimit.limit}
        onViewMore={packageLimit.showMore}
        onShowLess={packageLimit.showLess}
        label="packages"
      />
    </section>
  );
};
