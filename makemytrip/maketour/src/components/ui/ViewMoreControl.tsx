import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

export const DEFAULT_CARD_LIMIT = 10;

export function useCardLimit(resetKey: string | number = '', initialLimit = DEFAULT_CARD_LIMIT) {
  const [limit, setLimit] = useState(initialLimit);

  useEffect(() => {
    setLimit(initialLimit);
  }, [resetKey, initialLimit]);

  const showMore = (step = initialLimit) => setLimit((prev) => prev + step);
  const showLess = () => setLimit(initialLimit);

  return { limit, showMore, showLess, isExpanded: limit > initialLimit };
}

interface ViewMoreControlProps {
  total: number;
  visible: number;
  step?: number;
  onViewMore: (step: number) => void;
  onShowLess: () => void;
  label?: string;
}

/**
 * Displays a compact "View more" / "Show less" bar whenever a section has more
 * than `step` (default 10) cards available.
 */
export const ViewMoreControl: React.FC<ViewMoreControlProps> = ({
  total,
  visible,
  step = DEFAULT_CARD_LIMIT,
  onViewMore,
  onShowLess,
  label = 'items',
}) => {
  if (total <= step) return null;

  const shownCount = Math.min(visible, total);
  const remaining = Math.max(0, total - shownCount);
  const nextBatch = Math.min(step, remaining);

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '12px',
        marginTop: '18px',
        padding: '10px 14px',
        width: '100%',
      }}
    >
      <span className="muted" style={{ fontSize: '13px', fontWeight: 600 }}>
        Showing {shownCount} of {total} {label}
      </span>

      {remaining > 0 && (
        <button
          type="button"
          className="button button-coral"
          onClick={() => onViewMore(step)}
          style={{ minHeight: '40px', padding: '0 18px', fontSize: '13px' }}
        >
          <ChevronDown size={15} /> View more ({nextBatch} more)
        </button>
      )}

      {shownCount > step && (
        <button
          type="button"
          className="button button-quiet"
          onClick={onShowLess}
          style={{ minHeight: '40px', padding: '0 16px', fontSize: '13px' }}
        >
          <ChevronUp size={15} /> Show less
        </button>
      )}
    </div>
  );
};
