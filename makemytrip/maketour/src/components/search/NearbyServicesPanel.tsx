import React from 'react';
import { Link } from 'react-router-dom';
import { NearbyServicesResponse } from '../../types';
import { formatCurrency } from '../../utils/format';

interface NearbyServicesPanelProps {
  nearby: NearbyServicesResponse | null;
}

export const NearbyServicesPanel: React.FC<NearbyServicesPanelProps> = ({ nearby }) => {
  if (!nearby) return null;

  return (
    <div className="glass-panel" style={{ padding: '18px', display: 'grid', gap: '14px' }}>
      <div>
        <div className="eyebrow">Location-based discovery</div>
        <h2 style={{ margin: '6px 0 0', fontFamily: 'var(--serif)', fontSize: '22px' }}>
          Near {nearby.location}
        </h2>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
        <NearbyColumn
          title="Hotels"
          empty={nearby.unavailable.includes('hotels')}
          items={nearby.hotels.map((hotel) => ({
            id: hotel.id,
            title: hotel.hotelName,
            meta: `${formatCurrency(hotel.pricePerNight)} / night · sample rating ${hotel.rating ?? 'n/a'}`,
          }))}
          href={`/hotels?city=${encodeURIComponent(nearby.location)}`}
        />
        <NearbyColumn
          title="Restaurants"
          empty={nearby.unavailable.includes('restaurants')}
          items={nearby.restaurants.map((restaurant) => ({
            id: restaurant.id,
            title: restaurant.name,
            meta: `${restaurant.cuisine} · sample rating ${restaurant.rating ?? 'n/a'}`,
          }))}
          href={`/restaurants?city=${encodeURIComponent(nearby.location)}`}
        />
        <NearbyColumn
          title="Places"
          empty={nearby.unavailable.includes('attractions')}
          items={nearby.attractions.map((place, index) => ({
            id: place.id || `${place.name}-${index}`,
            title: place.name,
            meta: [place.district, place.state, place.category].filter(Boolean).join(' · '),
          }))}
        />
      </div>
    </div>
  );
};

const NearbyColumn: React.FC<{
  title: string;
  empty: boolean;
  items: Array<{ id: string; title: string; meta: string }>;
  href?: string;
}> = ({ title, empty, items, href }) => (
  <article style={{ display: 'grid', gap: '8px' }}>
    <strong>{title}</strong>
    {empty || items.length === 0 ? (
      <p className="muted" style={{ margin: 0 }}>Not Available</p>
    ) : (
      items.slice(0, 4).map((item) => (
        <div key={item.id}>
          <div>{item.title}</div>
          <div className="muted" style={{ fontSize: '12px' }}>{item.meta}</div>
        </div>
      ))
    )}
    {href && !empty && items.length > 0 && (
      <Link className="button button-quiet" to={href} style={{ justifySelf: 'start', minHeight: '34px', padding: '0 12px', fontSize: '12px' }}>
        View all
      </Link>
    )}
  </article>
);
