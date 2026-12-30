import React from 'react';

export interface CatalogFilterState {
  minPrice: string;
  maxPrice: string;
  sort: string;
}

interface CatalogFiltersProps {
  value: CatalogFilterState;
  onChange: (next: CatalogFilterState) => void;
  sortOptions: Array<{ value: string; label: string }>;
  extra?: React.ReactNode;
}

export const CatalogFilters: React.FC<CatalogFiltersProps> = ({ value, onChange, sortOptions, extra }) => (
  <div
    className="glass-panel"
    style={{
      padding: '14px 16px',
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))',
      gap: '10px',
      alignItems: 'end',
    }}
  >
    <div className="field">
      <label htmlFor="filter-min">Min price (INR)</label>
      <input
        id="filter-min"
        type="number"
        min={0}
        value={value.minPrice}
        onChange={(event) => onChange({ ...value, minPrice: event.target.value })}
      />
    </div>
    <div className="field">
      <label htmlFor="filter-max">Max price (INR)</label>
      <input
        id="filter-max"
        type="number"
        min={0}
        value={value.maxPrice}
        onChange={(event) => onChange({ ...value, maxPrice: event.target.value })}
      />
    </div>
    <div className="field">
      <label htmlFor="filter-sort">Sort</label>
      <select
        id="filter-sort"
        value={value.sort}
        onChange={(event) => onChange({ ...value, sort: event.target.value })}
      >
        {sortOptions.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </div>
    {extra}
  </div>
);

export function toOptionalNumber(value: string): number | undefined {
  if (!value.trim()) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}
