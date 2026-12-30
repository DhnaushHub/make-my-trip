import React from 'react';

export interface AdminFormLayoutProps {
  title: string;
  children: React.ReactNode;
  onSubmit?: (e: React.FormEvent) => void;
  onCancel?: () => void;
  submitLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
}

export function AdminFormLayout({
  title,
  children,
  onSubmit,
  onCancel,
  submitLabel = 'Save',
  cancelLabel = 'Cancel',
  loading = false,
}: AdminFormLayoutProps) {
  return (
    <div className="glass-panel" style={{ padding: '24px', maxWidth: '800px', margin: '0 auto' }}>
      <h2 style={{ fontSize: '24px', marginBottom: '24px', fontFamily: 'var(--serif)' }}>{title}</h2>

      <form onSubmit={onSubmit}>
        <div style={{ display: 'grid', gap: '20px', marginBottom: '24px' }}>
          {children}
        </div>

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', paddingTop: '16px', borderTop: '1px solid var(--line)' }}>
          {onCancel && (
            <button
              type="button"
              className="button button-quiet"
              onClick={onCancel}
              disabled={loading}
              style={{ padding: '10px 20px', borderRadius: '8px' }}
            >
              {cancelLabel}
            </button>
          )}
          <button
            type="submit"
            className="button button-coral"
            disabled={loading}
            style={{ padding: '10px 20px', borderRadius: '8px', opacity: loading ? 0.7 : 1 }}
          >
            {loading ? 'Saving...' : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
