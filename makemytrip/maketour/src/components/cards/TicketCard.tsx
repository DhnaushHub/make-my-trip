import React from 'react';
import { ArrowRight } from 'lucide-react';
import { formatCurrency } from '../../utils/format';
import { useTilt } from '../../hooks/useTilt';

interface TicketCardProps {
  badge: string;
  title: string;
  subtitle: string;
  origin: string;
  originTime?: string;
  destination: string;
  destinationTime?: string;
  durationOrMeta: string;
  seatsText: string;
  price?: number | null;
  priceLabel?: string;
  priceLoading?: boolean;
  priceError?: string | null;
  ctaLabel: string;
  icon: React.ReactNode;
  onSelect: () => void;
  footer?: React.ReactNode;
}

export const TicketCard: React.FC<TicketCardProps> = ({
  badge,
  title,
  subtitle,
  origin,
  originTime,
  destination,
  destinationTime,
  durationOrMeta,
  seatsText,
  price,
  priceLabel = 'per traveller',
  priceLoading = false,
  priceError = null,
  ctaLabel,
  icon,
  onSelect,
  footer,
}) => {
  const ref = useTilt<HTMLElement>(4);

  return (
    <article
      ref={ref}
      className="unique-ticket-card ticket-card-grid"
    >
      {/* Left main ticket details */}
      <div style={{ display: 'grid', gap: '14px', minWidth: 0 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '12px',
                display: 'grid',
                placeItems: 'center',
                background: 'var(--accent-soft)',
                border: '1px solid var(--line)',
                color: 'var(--accent-text)',
              }}
            >
              {icon}
            </span>
            <div>
              <strong style={{ fontFamily: 'var(--serif)', fontSize: '18px', display: 'block' }}>{title}</strong>
              <span className="muted" style={{ fontSize: '12px' }}>{subtitle}</span>
            </div>
          </div>
          <span className="pill-badge">
            <span className="pill-dot live" /> {badge}
          </span>
        </div>

        {/* Route timeline bar */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'auto 1fr auto',
            gap: '14px',
            alignItems: 'center',
            padding: '12px 14px',
            borderRadius: '14px',
            background: 'var(--control-background)',
            border: '1px solid var(--line)',
          }}
        >
          <div>
            <strong style={{ fontSize: '18px', fontFamily: 'var(--serif)', display: 'block' }}>
              {originTime || origin}
            </strong>
            <span className="muted" style={{ fontSize: '12px' }}>{originTime ? origin : 'Origin'}</span>
          </div>

          <div style={{ display: 'grid', justifyItems: 'center', gap: '4px' }}>
            <span style={{ fontSize: '11px', color: 'var(--accent-text)', fontWeight: 700 }}>{durationOrMeta}</span>
            <div style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: 'var(--accent-text)' }} />
              <div style={{ flex: 1, height: '2px', background: 'linear-gradient(90deg, var(--accent-text), var(--coral))' }} />
              <ArrowRight size={13} color="var(--coral)" />
            </div>
            <span className="muted" style={{ fontSize: '11px' }}>{seatsText}</span>
          </div>

          <div style={{ textAlign: 'right' }}>
            <strong style={{ fontSize: '18px', fontFamily: 'var(--serif)', display: 'block' }}>
              {destinationTime || destination}
            </strong>
            <span className="muted" style={{ fontSize: '12px' }}>{destinationTime ? destination : 'Destination'}</span>
          </div>
        </div>
      </div>

      {/* Right perforated boarding stub */}
      <div
        className="ticket-perforation"
        style={{
          display: 'grid',
          gap: '10px',
          justifyItems: 'end',
          textAlign: 'right',
          minWidth: 0,
        }}
      >
        <div>
          {priceLoading ? (
            <strong style={{ fontFamily: 'var(--serif)', fontSize: '18px', color: 'var(--silver)', display: 'block' }}>
              Calculating...
            </strong>
          ) : priceError ? (
            <span style={{ fontSize: '12px', color: 'var(--coral)', display: 'block' }}>
              {priceError}
            </span>
          ) : (
            <strong style={{ fontFamily: 'var(--serif)', fontSize: '26px', color: 'var(--accent-text)', display: 'block' }}>
              {price != null ? formatCurrency(price) : 'N/A'}
            </strong>
          )}
          <span className="muted" style={{ fontSize: '12px' }}>{priceLabel}</span>
        </div>
        <button
          type="button"
          className="button button-coral"
          onClick={onSelect}
          disabled={Boolean(priceError)}
          style={{ width: '100%' }}
        >
          {ctaLabel} ↗
        </button>
      </div>
      {footer && (
        <div style={{ gridColumn: '1 / -1' }}>
          {footer}
        </div>
      )}
    </article>
  );
};
