import React, { useEffect, useState } from 'react';
import { ImageOff, Loader2 } from 'lucide-react';

interface SafeImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'style'> {
  src?: string;
  alt: string;
  /** Outer box styling (size, radius, position). The image always fills this box. */
  style?: React.CSSProperties;
  /** object-fit for the inner image. Defaults to "cover". */
  fit?: 'cover' | 'contain' | 'fill' | 'none' | 'scale-down';
  /** Optional label shown inside the themed fallback when the image fails. */
  fallbackLabel?: string;
  className?: string;
}

type LoadState = 'loading' | 'loaded' | 'error';

/**
 * Theme-aware image with a loading shimmer and a graceful fallback.
 * Prevents broken-image layouts when remote hosts fail.
 */
export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  style,
  fit = 'cover',
  fallbackLabel,
  className,
  loading = 'lazy',
  decoding = 'async',
  ...rest
}) => {
  const [state, setState] = useState<LoadState>(src ? 'loading' : 'error');

  useEffect(() => {
    setState(src ? 'loading' : 'error');
  }, [src]);

  return (
    <span
      className={className}
      style={{
        position: 'relative',
        display: 'block',
        overflow: 'hidden',
        background:
          'linear-gradient(140deg, var(--surface-soft), var(--accent-soft))',
        ...style,
      }}
    >
      {state === 'loading' && (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            color: 'var(--silver)',
          }}
        >
          <Loader2 size={20} style={{ animation: 'radarSpin 0.9s linear infinite' }} />
        </span>
      )}

      {state === 'error' && (
        <span
          role="img"
          aria-label={fallbackLabel || alt}
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            gap: '6px',
            padding: '10px',
            textAlign: 'center',
            color: 'var(--silver)',
          }}
        >
          <ImageOff size={22} strokeWidth={1.6} />
          {fallbackLabel && (
            <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em' }}>
              {fallbackLabel}
            </span>
          )}
        </span>
      )}

      {src && state !== 'error' && (
        <img
          {...rest}
          src={src}
          alt={alt}
          loading={loading}
          decoding={decoding}
          onLoad={() => setState('loaded')}
          onError={() => setState('error')}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: fit,
            opacity: state === 'loaded' ? 1 : 0,
            transition: 'opacity 0.25s ease',
          }}
        />
      )}
    </span>
  );
};
