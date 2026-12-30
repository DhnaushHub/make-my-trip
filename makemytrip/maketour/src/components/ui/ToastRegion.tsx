import React from 'react';
import { X } from 'lucide-react';
import { useBooking } from '../../context/BookingContext';

export const ToastRegion: React.FC = () => {
  const { toasts, dismissToast } = useBooking();

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="toast-region"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className="animate-rise"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            maxWidth: 'min(380px, calc(100vw - 40px))',
            padding: '13px 16px',
            borderRadius: '14px',
            background: 'var(--night)',
            color: 'var(--cloud)',
            border: `1px solid ${
              toast.tone === 'error'
                ? 'rgba(243,107,74,0.65)'
                : toast.tone === 'success'
                ? 'rgba(137,216,181,0.55)'
                : 'var(--line)'
            }`,
            boxShadow: '0 16px 40px rgba(34,57,63,0.16)',
          }}
        >
          <span style={{ fontSize: '14px' }}>{toast.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            style={{
              background: 'transparent',
              border: 0,
              cursor: 'pointer',
              color: 'var(--silver)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <X size={15} />
          </button>
        </div>
      ))}
    </div>
  );
};
