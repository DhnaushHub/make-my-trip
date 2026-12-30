import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

export interface TravelSectionProps {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  icon: string;
  linkTo: string;
  linkText?: string;
  bgColor?: string;
  textColor?: string;
}

export const TravelSection: React.FC<TravelSectionProps> = ({
  id,
  title,
  subtitle,
  description,
  icon,
  linkTo,
  linkText = 'Explore now',
  bgColor = 'linear-gradient(135deg, #1a1f2e 0%, #2d3748 100%)',
  textColor = '#ffffff',
}) => {
  return (
    <section
      id={id}
      className="shell"
      style={{
        position: 'relative',
        padding: 'clamp(36px, 5vw, 68px) clamp(22px, 4vw, 48px)',
        margin: 'clamp(20px, 3vw, 32px) auto',
        borderRadius: 'clamp(16px, 3vw, 24px)',
        overflow: 'hidden',
        background: bgColor,
        color: textColor,
        boxShadow: 'var(--panel-shadow)',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
          gap: 'clamp(20px, 4vw, 40px)',
          alignItems: 'center',
        }}
      >
        {/* Icon Section */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            order: 2,
          }}
        >
          <div
            style={{
              fontSize: 'clamp(72px, 12vw, 112px)',
              filter: 'drop-shadow(0 20px 40px rgba(0, 0, 0, 0.3))',
              animation: 'float 3s ease-in-out infinite',
            }}
          >
            {icon}
          </div>
        </div>

        {/* Content Section */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'clamp(12px, 2vw, 16px)',
            order: 1,
          }}
        >
          <div
            style={{
              fontSize: 'clamp(10px, 2vw, 12px)',
              fontWeight: 700,
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              opacity: 0.85,
            }}
          >
            {subtitle}
          </div>
          <h2
            style={{
              margin: 0,
              fontSize: 'clamp(1.75rem, 4.5vw, 3.2rem)',
              fontWeight: 700,
              lineHeight: 1.1,
              fontFamily: 'var(--serif, Georgia, serif)',
            }}
          >
            {title}
          </h2>
          <p
            style={{
              margin: 0,
              fontSize: 'clamp(0.95rem, 2vw, 1.15rem)',
              opacity: 0.92,
              lineHeight: 1.6,
            }}
          >
            {description}
          </p>
          <Link
            to={linkTo}
            className="button button-coral"
            style={{
              width: 'fit-content',
              marginTop: 'clamp(4px, 1vw, 8px)',
            }}
          >
            {linkText} <ArrowUpRight size={18} />
          </Link>
        </div>
      </div>

      {/* Decorative gradient overlay */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: '50%',
          height: '100%',
          background: 'radial-gradient(circle at top right, rgba(244, 78, 43, 0.14) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />
    </section>
  );
};
