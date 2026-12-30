import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

export interface AdminConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  variant?: 'danger' | 'warning' | 'info';
}

export function AdminConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  variant = 'danger',
}: AdminConfirmDialogProps) {
  if (!isOpen) return null;

  const variantStyles = {
    danger: { iconColor: '#ef4444', confirmBg: 'var(--danger-text)' },
    warning: { iconColor: '#f59e0b', confirmBg: '#f59e0b' },
    info: { iconColor: '#3b82f6', confirmBg: '#3b82f6' },
  };

  const styles = variantStyles[variant];

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}
      onClick={onCancel}
    >
      <div
        className="glass-panel"
        style={{
          padding: '24px',
          maxWidth: '450px',
          width: '90%',
          borderRadius: '12px',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', marginBottom: '16px' }}>
          <div
            style={{
              padding: '12px',
              borderRadius: '9999px',
              background: `${styles.iconColor}20`,
              flexShrink: 0,
            }}
          >
            <AlertTriangle size={24} color={styles.iconColor} />
          </div>
          <div style={{ flex: 1 }}>
            <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px', fontFamily: 'var(--serif)' }}>
              {title}
            </h3>
            <p className="muted" style={{ fontSize: '14px', lineHeight: '1.5' }}>
              {message}
            </p>
          </div>
          <button
            type="button"
            className="button button-quiet"
            onClick={onCancel}
            style={{ padding: '4px', borderRadius: '6px' }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', paddingTop: '16px', borderTop: '1px solid var(--line)' }}>
          <button
            type="button"
            className="button button-quiet"
            onClick={onCancel}
            style={{ padding: '10px 20px', borderRadius: '8px' }}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            style={{
              padding: '10px 20px',
              borderRadius: '8px',
              background: styles.confirmBg,
              color: 'white',
              border: 'none',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
