import React from 'react';

export interface AdminStatusControlProps {
  active: boolean;
  onToggle: (active: boolean) => void;
  disabled?: boolean;
  size?: 'small' | 'medium' | 'large';
}

export function AdminStatusControl({ active, onToggle, disabled = false, size = 'medium' }: AdminStatusControlProps) {
  const sizeStyles = {
    small: { width: '32px', height: '18px', knobSize: '14px' },
    medium: { width: '44px', height: '24px', knobSize: '20px' },
    large: { width: '56px', height: '30px', knobSize: '26px' },
  };

  const styles = sizeStyles[size];

  return (
    <button
      type="button"
      onClick={() => onToggle(!active)}
      disabled={disabled}
      style={{
        position: 'relative',
        width: styles.width,
        height: styles.height,
        borderRadius: '9999px',
        background: active ? 'var(--success-text)' : 'var(--line)',
        border: 'none',
        cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'background 0.2s ease',
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <span
        style={{
          position: 'absolute',
          top: '2px',
          left: active ? `calc(${styles.width} - ${styles.knobSize} - 2px)` : '2px',
          width: styles.knobSize,
          height: styles.knobSize,
          borderRadius: '50%',
          background: 'white',
          transition: 'left 0.2s ease',
          boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
        }}
      />
    </button>
  );
}

export interface StatusBadgeProps {
  status: 'active' | 'inactive' | 'pending' | 'confirmed' | 'cancelled' | string;
  variant?: 'default' | 'subtle';
}

export function StatusBadge({ status, variant = 'default' }: StatusBadgeProps) {
  const colorMap: Record<string, { bg: string; text: string }> = {
    active: { bg: 'rgba(16, 185, 129, 0.1)', text: '#10b981' },
    inactive: { bg: 'rgba(107, 114, 128, 0.1)', text: '#6b7280' },
    pending: { bg: 'rgba(245, 158, 11, 0.1)', text: '#f59e0b' },
    confirmed: { bg: 'rgba(16, 185, 129, 0.1)', text: '#10b981' },
    cancelled: { bg: 'rgba(239, 68, 68, 0.1)', text: '#ef4444' },
  };

  const colors = colorMap[status.toLowerCase()] || { bg: 'rgba(107, 114, 128, 0.1)', text: '#6b7280' };

  if (variant === 'subtle') {
    return (
      <span
        style={{
          padding: '4px 8px',
          borderRadius: '6px',
          fontSize: '12px',
          fontWeight: 600,
          textTransform: 'uppercase',
          color: colors.text,
        }}
      >
        {status}
      </span>
    );
  }

  return (
    <span
      className="status-badge"
      style={{
        padding: '4px 10px',
        borderRadius: '9999px',
        fontSize: '12px',
        fontWeight: 600,
        textTransform: 'uppercase',
        background: colors.bg,
        color: colors.text,
      }}
    >
      {status}
    </span>
  );
}
