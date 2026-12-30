import React, { useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';

interface RetryButtonProps {
  onRetry: () => Promise<void>;
  error?: string;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}

export const RetryButton: React.FC<RetryButtonProps> = ({
  onRetry,
  error,
  className = '',
  style,
  children = 'Retry',
}) => {
  const [isRetrying, setIsRetrying] = useState(false);

  const handleRetry = async () => {
    setIsRetrying(true);
    try {
      await onRetry();
    } finally {
      setIsRetrying(false);
    }
  };

  return (
    <div style={{ textAlign: 'center', padding: '20px', ...style }} className={className}>
      {error && (
        <div
          style={{
            marginBottom: '12px',
            color: 'var(--danger-text)',
            fontSize: '14px',
          }}
        >
          {error}
        </div>
      )}
      <button
        type="button"
        onClick={handleRetry}
        disabled={isRetrying}
        className="button button-primary"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          opacity: isRetrying ? 0.7 : 1,
          cursor: isRetrying ? 'not-allowed' : 'pointer',
        }}
      >
        {isRetrying ? <Loader2 size={16} className="spin" /> : <RefreshCw size={16} />}
        {isRetrying ? 'Retrying...' : children}
      </button>
    </div>
  );
};
