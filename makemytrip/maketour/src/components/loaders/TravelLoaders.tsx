import React from 'react';
import { BookingKind } from '../../types';

export const FlightRunwayLoader: React.FC<{ label?: string }> = ({
  label = 'Scanning live flight corridors...',
}) => (
  <div className="glass-panel" style={{ padding: '24px', borderRadius: '20px', display: 'grid', gap: '14px' }}>
    <div style={{ position: 'relative', height: '42px', overflow: 'hidden', borderBottom: '1px dashed rgba(184,221,225,0.4)' }}>
      <span
        style={{
          position: 'absolute',
          left: '35%',
          top: '6px',
          fontSize: '24px',
          color: 'var(--coral)',
          animation: 'runwaySweep 1.8s infinite ease-in-out',
        }}
      >
        ✈
      </span>
    </div>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ color: 'var(--accent-text)', fontSize: '14px', fontWeight: 600 }}>{label}</span>
      <span className="pill-badge"><span className="pill-dot live" /> Scanning Routes</span>
    </div>
  </div>
);

export const TrainTrackLoader: React.FC<{ label?: string }> = ({
  label = 'Syncing geolocation railway hubs...',
}) => (
  <div className="glass-panel" style={{ padding: '24px', borderRadius: '20px', display: 'grid', gap: '14px' }}>
    <div
      style={{
        position: 'relative',
        height: '16px',
        borderRadius: '999px',
        background: 'rgba(255,255,255,0.06)',
        overflow: 'hidden',
        border: '1px solid var(--line)',
      }}
    >
      <div
        style={{
          width: '42%',
          height: '100%',
          borderRadius: '999px',
          background: 'linear-gradient(90deg, transparent, var(--mist), var(--coral))',
          animation: 'railGlide 1.3s infinite ease-in-out',
        }}
      />
    </div>
    <span style={{ color: 'var(--mist)', fontSize: '14px', fontWeight: 600 }}>{label}</span>
  </div>
);

export const HotelKeycardLoader: React.FC<{ label?: string }> = ({
  label = 'Checking boutique stay availability...',
}) => (
  <div className="glass-panel" style={{ padding: '24px', borderRadius: '20px', display: 'grid', gap: '12px' }}>
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="skeleton-shimmer"
          style={{ height: '74px', borderRadius: '14px', border: '1px solid var(--line)' }}
        />
      ))}
    </div>
    <span style={{ color: 'var(--mist)', fontSize: '14px', fontWeight: 600 }}>{label}</span>
  </div>
);

export const CabRadarLoader: React.FC<{ label?: string }> = ({
  label = 'Pinging nearest electric & comfort cabs...',
}) => (
  <div className="glass-panel" style={{ padding: '24px', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
    <div
      style={{
        width: '44px',
        height: '44px',
        borderRadius: '50%',
        border: '2px solid rgba(184,221,225,0.28)',
        borderTopColor: 'var(--coral)',
        animation: 'radarSpin 1s linear infinite',
      }}
    />
    <span style={{ color: 'var(--mist)', fontSize: '14px', fontWeight: 600 }}>{label}</span>
  </div>
);

export const TicketSlotLoader: React.FC<{ kind: BookingKind; label?: string }> = ({
  kind,
  label,
}) => {
  if (kind === 'FLIGHT') return <FlightRunwayLoader label={label} />;
  if (kind === 'TRAIN') return <TrainTrackLoader label={label} />;
  if (kind === 'HOTEL' || kind === 'HOLIDAY') return <HotelKeycardLoader label={label} />;
  return <CabRadarLoader label={label} />;
};

export const TravelResultsSkeleton: React.FC<{ kind: BookingKind; count?: number }> = ({
  kind,
  count = 3,
}) => (
  <div
    role="status"
    aria-label="Loading travel search results"
    style={{
      display: 'grid',
      gridTemplateColumns: kind === 'HOTEL' ? 'repeat(auto-fit, minmax(290px, 1fr))' : '1fr',
      gap: '16px',
    }}
  >
    {Array.from({ length: count }, (_, index) => (
      <div
        key={index}
        className="glass-panel"
        aria-hidden="true"
        style={{
          minHeight: kind === 'HOTEL' ? '300px' : '176px',
          padding: kind === 'HOTEL' ? '16px' : '22px 24px',
          display: 'grid',
          alignContent: 'space-between',
          gap: '16px',
        }}
      >
        {kind === 'HOTEL' && (
          <div className="skeleton-shimmer" style={{ height: '120px', borderRadius: '14px' }} />
        )}
        <div style={{ display: 'grid', gap: '12px' }}>
          <div className="skeleton-shimmer" style={{ width: '48%', height: '16px', borderRadius: '8px' }} />
          <div className="skeleton-shimmer" style={{ width: '76%', height: '22px', borderRadius: '8px' }} />
          {kind !== 'HOTEL' && (
            <div className="skeleton-shimmer" style={{ height: '46px', borderRadius: '12px' }} />
          )}
        </div>
        <div className="skeleton-shimmer" style={{ width: '32%', height: '38px', borderRadius: '999px', justifySelf: 'end' }} />
      </div>
    ))}
  </div>
);
