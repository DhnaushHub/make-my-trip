import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ExternalLink, Trash2 } from 'lucide-react';
import { useWishlistStore } from '../../store/useWishlistStore';
import { formatCurrency } from '../../utils/format';
import { SafeImage } from '../../components/ui/SafeImage';
import { useCardLimit, ViewMoreControl } from '../../components/ui/ViewMoreControl';

export const WishlistPage: React.FC = () => {
  const { items, removeItem } = useWishlistStore();
  const navigate = useNavigate();
  const wishlistLimit = useCardLimit(items.length);

  return (
    <section className="section shell" style={{ display: 'grid', gap: '24px' }}>
      <div>
        <div className="eyebrow">Saved Horizons</div>
        <h1 className="display" style={{ marginTop: '8px', fontSize: 'clamp(2rem, 4vw, 3.2rem)' }}>
          Your Wishlist ({items.length})
        </h1>
      </div>

      {items.length === 0 ? (
        <div className="glass-panel" style={{ padding: '36px', textAlign: 'center', display: 'grid', gap: '14px' }}>
          <p className="muted" style={{ margin: 0 }}>
            Tap the heart on any destination card to save places here.
          </p>
          <div>
            <Link to="/" className="button button-coral">Discover Destinations ↗</Link>
          </div>
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '16px' }}>
          {items.slice(0, wishlistLimit.limit).map((item) => (
            <article key={item.id} className="glass-panel" style={{ overflow: 'hidden', display: 'grid' }}>
              <SafeImage src={item.imageUrl} alt={item.name} fallbackLabel="Saved photo" style={{ width: '100%', height: '180px' }} />
              <div style={{ padding: '18px', display: 'grid', gap: '10px' }}>
                <h2 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '21px' }}>{item.name}</h2>
                <span className="muted" style={{ fontSize: '14px' }}>
                  {item.region} {item.price ? `· from ${formatCurrency(item.price)}` : ''}
                </span>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
                  <button
                    type="button"
                    className="button button-coral"
                    style={{ minHeight: '36px', padding: '0 12px', fontSize: '12px' }}
                    onClick={() => navigate(`/flights?to=${encodeURIComponent(item.name)}`)}
                  >
                    Book Flight
                  </button>
                  {item.resolved?.googleMapsUrl && (
                    <a
                      href={item.resolved.googleMapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="button button-quiet"
                      style={{ minHeight: '36px', padding: '0 12px', fontSize: '12px' }}
                    >
                      Map <ExternalLink size={12} />
                    </a>
                  )}
                  <button
                    type="button"
                    className="icon-button"
                    style={{ width: '36px', height: '36px' }}
                    onClick={() => removeItem(item.name)}
                    aria-label={`Remove ${item.name}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
        <ViewMoreControl
          total={items.length}
          visible={wishlistLimit.limit}
          onViewMore={wishlistLimit.showMore}
          onShowLess={wishlistLimit.showLess}
          label="saved places"
        />
        </>
      )}
    </section>
  );
};
