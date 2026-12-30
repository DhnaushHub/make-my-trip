import React, { useEffect, useState } from 'react';
import { ExternalLink, Heart, MapPin, Sparkles } from 'lucide-react';
import { DestinationPlace, ResolvedPlace } from '../../types';
import { useTilt } from '../../hooks/useTilt';
import { useWishlistStore } from '../../store/useWishlistStore';
import { useBooking } from '../../context/BookingContext';
import { resolvePlaceAndImage } from '../../services/search/googlePlaceSearch';
import { formatCurrency } from '../../utils/format';
import { SafeImage } from '../ui/SafeImage';

interface DestinationCardProps {
  place: DestinationPlace;
  onExplore?: (place: DestinationPlace, resolved: ResolvedPlace | null) => void;
}

export const DestinationCard: React.FC<DestinationCardProps> = ({ place, onExplore }) => {
  const cardRef = useTilt<HTMLElement>(6);
  const { toggleItem, hasItem } = useWishlistStore();
  const { notify } = useBooking();
  const [resolved, setResolved] = useState<ResolvedPlace | null>(null);
  const isSaved = hasItem(place.name);

  useEffect(() => {
    let mounted = true;
    resolvePlaceAndImage(place.name, '', 'place').then((data) => {
      if (mounted && data) setResolved(data);
    });
    return () => {
      mounted = false;
    };
  }, [place.name]);

  const imgSrc = resolved?.imageUrl || place.fallbackImage;

  const handleWish = (e: React.MouseEvent) => {
    e.stopPropagation();
    const added = toggleItem({
      id: place.id,
      name: place.name,
      region: place.region,
      imageUrl: imgSrc,
      price: place.startingPrice,
      resolved: resolved || undefined,
    });
    notify(added ? `${place.name} saved to wishlist.` : `${place.name} removed from wishlist.`, 'info');
  };

  return (
    <article
      ref={cardRef}
      onClick={() => onExplore?.(place, resolved)}
      style={{
        position: 'relative',
        minHeight: '360px',
        overflow: 'hidden',
        border: '1px solid var(--line)',
        borderRadius: '24px',
        background: 'var(--panel-background)',
        cursor: 'pointer',
        transition: 'transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease',
        isolation: 'isolate',
        boxShadow: 'var(--panel-shadow)',
      }}
    >
      <SafeImage
        src={imgSrc}
        alt={`${place.name}, ${place.region}`}
        fallbackLabel="Photo unavailable"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          zIndex: -2,
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: -1,
          background:
            'linear-gradient(180deg, rgba(15,20,26,0.12) 20%, rgba(15,20,26,0.92) 100%)',
        }}
      />

      {/* Top Tag + Heart */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '16px' }}>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            border: '1px solid var(--line-strong)',
            borderRadius: '999px',
            background: 'var(--glass-heavy)',
            fontSize: '11px',
            fontWeight: 700,
            letterSpacing: '0.09em',
            color: 'var(--accent-text)',
          }}
        >
          <Sparkles size={11} color="var(--coral)" /> {place.tag}
        </span>
        <button
          type="button"
          onClick={handleWish}
          aria-pressed={isSaved}
          aria-label={isSaved ? `Remove ${place.name} from saved` : `Save ${place.name} to wishlist`}
          style={{
            display: 'grid',
            width: '40px',
            height: '40px',
            placeItems: 'center',
            borderRadius: '50%',
            border: `1px solid ${isSaved ? 'var(--coral)' : 'var(--line)'}`,
            background: 'var(--glass-heavy)',
            color: isSaved ? 'var(--coral)' : 'var(--cloud)',
            cursor: 'pointer',
          }}
        >
          <Heart size={18} fill={isSaved ? 'currentColor' : 'none'} />
        </button>
      </div>

      {/* Floating Bottom Glass Sheet */}
      <div
        style={{
          position: 'absolute',
          right: '12px',
          bottom: '12px',
          left: '12px',
          padding: '14px 16px',
          borderRadius: '18px',
          border: '1px solid var(--line)',
          background: 'var(--glass-heavy)',
          display: 'grid',
          gap: '6px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
          <h3 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: '22px', letterSpacing: '-0.02em' }}>
            {place.name}
          </h3>
          <strong style={{ color: 'var(--coral)', fontSize: '16px', fontFamily: 'var(--serif)' }}>
            {formatCurrency(place.startingPrice)}
          </strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
          <span className="muted">{place.region}</span>
          {resolved?.googleMapsUrl && (
            <a
              href={resolved.googleMapsUrl}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--accent-text)', fontWeight: 700 }}
            >
              <MapPin size={12} /> Visit <ExternalLink size={11} />
            </a>
          )}
        </div>
      </div>
    </article>
  );
};
