import React from 'react';
import { Link } from 'react-router-dom';
import { AlternativeModeHint } from '../../types';
import { formatCurrency } from '../../utils/format';

interface SearchAlternativesProps {
  alternatives?: AlternativeModeHint[] | null;
  from?: string;
  to?: string;
  date?: string;
  travellers?: number | string;
}

export const SearchAlternatives: React.FC<SearchAlternativesProps> = ({
  alternatives,
  from,
  to,
  date,
  travellers,
}) => {
  if (!alternatives || alternatives.length === 0) return null;

  return (
    <div className="glass-panel" style={{ padding: '16px 18px', display: 'grid', gap: '10px' }}>
      <strong>Other SAMPLE / DEMO travel options for this route</strong>
      <p className="muted" style={{ margin: 0, fontSize: '13px' }}>
        Shown only when matching records exist in the database. Availability is not live.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {alternatives.map((item) => {
          const params = new URLSearchParams();
          if (from) params.set('from', from);
          if (to) {
            params.set('to', to);
            params.set('city', to);
          }
          if (date) params.set('date', date);
          if (travellers) params.set('travellers', String(travellers));
          const href = `${item.path}?${params.toString()}`;
          return (
            <Link key={item.category} className="button button-quiet" to={href} style={{ minHeight: '36px', padding: '0 12px' }}>
              Search {item.category.toLowerCase()}s
              {item.matchingListings ? ` · ${item.matchingListings}` : ''}
              {item.sampleMinFareInr != null ? ` from ${formatCurrency(item.sampleMinFareInr)}` : ''}
            </Link>
          );
        })}
      </div>
    </div>
  );
};
