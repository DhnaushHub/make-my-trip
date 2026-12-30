import React from 'react';
import { useMagnetic } from '../../hooks/useMagnetic';

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'coral' | 'quiet';
}

export const MagneticButton: React.FC<MagneticButtonProps> = ({
  variant = 'default',
  className = '',
  children,
  ...rest
}) => {
  const ref = useMagnetic<HTMLButtonElement>(0.22);
  const variantClass =
    variant === 'coral'
      ? 'button button-coral'
      : variant === 'quiet'
      ? 'button button-quiet'
      : 'button';

  return (
    <button ref={ref} className={`${variantClass} ${className}`.trim()} {...rest}>
      {children}
    </button>
  );
};
