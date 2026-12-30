import React, { useEffect, useId, useRef, useState } from 'react';
import { DestinationSuggestion } from '../../types';
import { suggestDestinations } from '../../services/search/travelSearchService';

interface LocationAutocompleteProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
}

export const LocationAutocomplete: React.FC<LocationAutocompleteProps> = ({
  id,
  label,
  value,
  onChange,
  placeholder = 'City, station or destination',
  required = false,
}) => {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [hits, setHits] = useState<DestinationSuggestion[]>([]);
  const [active, setActive] = useState(0);
  const skipNext = useRef(false);

  useEffect(() => {
    if (skipNext.current) {
      skipNext.current = false;
      return;
    }
    const query = value.trim();
    if (query.length < 2) {
      setHits([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      const next = await suggestDestinations(query);
      setHits(next);
      setActive(0);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [value]);

  const choose = (hit: DestinationSuggestion) => {
    skipNext.current = true;
    onChange(hit.name);
    setHits([]);
    setOpen(false);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || hits.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((index) => (index + 1) % hits.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((index) => (index - 1 + hits.length) % hits.length);
    } else if (event.key === 'Enter' && hits[active]) {
      event.preventDefault();
      choose(hits[active]);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="field" style={{ position: 'relative' }}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        value={value}
        required={required}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={open && hits.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 160)}
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
      />
      {open && hits.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          style={{
            position: 'absolute',
            zIndex: 8,
            left: 0,
            right: 0,
            top: '100%',
            margin: '6px 0 0',
            padding: '6px',
            listStyle: 'none',
            borderRadius: '14px',
            border: '1px solid var(--line)',
            background: 'var(--glass-heavy)',
            maxHeight: '220px',
            overflowY: 'auto',
          }}
        >
          {hits.map((hit, index) => (
            <li key={`${hit.name}-${hit.state}-${index}`}>
              <button
                type="button"
                role="option"
                aria-selected={index === active}
                onMouseDown={(event) => {
                  event.preventDefault();
                  choose(hit);
                }}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '8px 10px',
                  borderRadius: '10px',
                  border: '0',
                  background: index === active ? 'rgba(244,78,43,0.12)' : 'transparent',
                  color: 'var(--cloud)',
                  cursor: 'pointer',
                }}
              >
                <strong>{hit.name}</strong>
                <span className="muted" style={{ display: 'block', fontSize: '12px' }}>
                  {[hit.city, hit.state, hit.country].filter(Boolean).join(' · ')}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
