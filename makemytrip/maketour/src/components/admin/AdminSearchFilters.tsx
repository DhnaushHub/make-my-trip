import React from 'react';
import { Search, Filter, X } from 'lucide-react';

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterConfig {
  key: string;
  label: string;
  type: 'text' | 'select';
  options?: FilterOption[];
  placeholder?: string;
}

export interface AdminSearchFiltersProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  filters: Record<string, string>;
  onFilterChange: (key: string, value: string) => void;
  filterConfigs: FilterConfig[];
  onApply?: () => void;
  onClear?: () => void;
}

export function AdminSearchFilters({
  searchValue,
  onSearchChange,
  filters,
  onFilterChange,
  filterConfigs,
  onApply,
  onClear,
}: AdminSearchFiltersProps) {
  const handleClear = () => {
    onSearchChange('');
    filterConfigs.forEach((config) => onFilterChange(config.key, ''));
    onClear?.();
  };

  return (
    <div className="glass-panel" style={{ padding: '16px', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
      <div style={{ display: 'flex', gap: '8px', flex: 1, minWidth: '200px' }}>
        <Search size={18} style={{ alignSelf: 'center', color: 'var(--muted)' }} />
        <input
          type="text"
          placeholder="Search..."
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onApply?.()}
          style={{
            flex: 1,
            padding: '8px 12px',
            borderRadius: '8px',
            border: '1px solid var(--field-border)',
            background: 'var(--field-background)',
            color: 'var(--cloud)',
          }}
        />
      </div>

      {filterConfigs.map((config) => (
        <div key={config.key} style={{ minWidth: '150px' }}>
          {config.type === 'select' ? (
            <select
              value={filters[config.key] || ''}
              onChange={(e) => onFilterChange(config.key, e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid var(--field-border)',
                background: 'var(--field-background)',
                color: 'var(--cloud)',
              }}
            >
              <option value="">{config.label}</option>
              {config.options?.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              placeholder={config.placeholder || config.label}
              value={filters[config.key] || ''}
              onChange={(e) => onFilterChange(config.key, e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && onApply?.()}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid var(--field-border)',
                background: 'var(--field-background)',
                color: 'var(--cloud)',
              }}
            />
          )}
        </div>
      ))}

      <button
        type="button"
        className="button button-quiet"
        onClick={onApply}
        style={{ padding: '8px 16px', borderRadius: '8px' }}
      >
        <Filter size={16} style={{ marginRight: '6px' }} />
        Apply
      </button>

      {(searchValue || Object.values(filters).some((v) => v)) && (
        <button
          type="button"
          className="button button-quiet"
          onClick={handleClear}
          style={{ padding: '8px 16px', borderRadius: '8px', color: 'var(--danger-text)' }}
        >
          <X size={16} style={{ marginRight: '6px' }} />
          Clear
        </button>
      )}
    </div>
  );
}
