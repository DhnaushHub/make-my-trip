import React from 'react';

export interface AdminFormFieldProps {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
  description?: string;
}

export function AdminFormField({ label, required, error, children, description }: AdminFormFieldProps) {
  return (
    <div>
      <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '6px', color: 'var(--cloud)' }}>
        {label}
        {required && <span style={{ color: 'var(--coral)', marginLeft: '4px' }}>*</span>}
      </label>
      {children}
      {description && (
        <p className="muted" style={{ fontSize: '12px', marginTop: '6px', marginBottom: error ? '0' : '0' }}>
          {description}
        </p>
      )}
      {error && (
        <p style={{ fontSize: '12px', color: 'var(--danger-text)', marginTop: '4px' }}>
          {error}
        </p>
      )}
    </div>
  );
}

export interface AdminInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string;
  error?: string;
  description?: string;
  required?: boolean;
}

export function AdminInput({ label, error, description, required, ...props }: AdminInputProps) {
  const content = (
    <input
      {...props}
      style={{
        width: '100%',
        padding: '10px 12px',
        borderRadius: '8px',
        border: error ? '1px solid var(--danger-text)' : '1px solid var(--field-border)',
        background: 'var(--field-background)',
        color: 'var(--cloud)',
        fontSize: '14px',
        ...props.style,
      }}
    />
  );

  if (label) {
    return (
      <AdminFormField label={label} required={required} error={error} description={description}>
        {content}
      </AdminFormField>
    );
  }

  return content;
}

export interface AdminSelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  label?: string;
  error?: string;
  description?: string;
  required?: boolean;
  options: { value: string; label: string }[];
}

export function AdminSelect({ label, error, description, required, options, ...props }: AdminSelectProps) {
  const content = (
    <select
      {...props}
      style={{
        width: '100%',
        padding: '10px 12px',
        borderRadius: '8px',
        border: error ? '1px solid var(--danger-text)' : '1px solid var(--field-border)',
        background: 'var(--field-background)',
        color: 'var(--cloud)',
        fontSize: '14px',
        ...props.style,
      }}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );

  if (label) {
    return (
      <AdminFormField label={label} required={required} error={error} description={description}>
        {content}
      </AdminFormField>
    );
  }

  return content;
}

export interface AdminTextareaProps extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'size'> {
  label?: string;
  error?: string;
  description?: string;
  required?: boolean;
}

export function AdminTextarea({ label, error, description, required, ...props }: AdminTextareaProps) {
  const content = (
    <textarea
      {...props}
      style={{
        width: '100%',
        padding: '10px 12px',
        borderRadius: '8px',
        border: error ? '1px solid var(--danger-text)' : '1px solid var(--field-border)',
        background: 'var(--field-background)',
        color: 'var(--cloud)',
        fontSize: '14px',
        minHeight: '100px',
        resize: 'vertical',
        ...props.style,
      }}
    />
  );

  if (label) {
    return (
      <AdminFormField label={label} required={required} error={error} description={description}>
        {content}
      </AdminFormField>
    );
  }

  return content;
}
