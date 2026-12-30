import React from 'react';
import { NearbyCategory } from '../../services/location/nearbyPlacesService';

interface NearbyCardArtProps {
  category: Exclude<NearbyCategory, 'all'>;
  variant?: number;
  label: string;
}

const STAY_PALETTES = [
  { skyTop: '#6ec6ff', skyBot: '#c9f0ff', building: '#ff8a65', roof: '#18313b', accent: '#ffe066', window: '#fff8d6' },
  { skyTop: '#a78bfa', skyBot: '#ede9fe', building: '#38bdf8', roof: '#1e293b', accent: '#5fe3b0', window: '#fef9c3' },
  { skyTop: '#fda4af', skyBot: '#ffedd5', building: '#fbbf24', roof: '#18313b', accent: '#34d399', window: '#ffffff' },
  { skyTop: '#5eead4', skyBot: '#e0f2fe', building: '#f472b6', roof: '#18313b', accent: '#fde047', window: '#fff7ed' },
];

export const NearbyCardArt: React.FC<NearbyCardArtProps> = ({ category, variant = 0, label }) => {
  const pal = STAY_PALETTES[variant % STAY_PALETTES.length];

  if (category === 'stays') {
    return (
      <svg
        viewBox="0 0 320 170"
        preserveAspectRatio="xMidYMid slice"
        className="nearby-art-svg"
        role="img"
        aria-label={`${label} stay illustration`}
      >
        <defs>
          <linearGradient id={`stay-sky-${variant}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={pal.skyTop} />
            <stop offset="100%" stopColor={pal.skyBot} />
          </linearGradient>
        </defs>
        <rect width="320" height="170" fill={`url(#stay-sky-${variant})`} />
        <circle cx="266" cy="36" r="18" fill={pal.accent} stroke="#18313b" strokeWidth="2.5" />
        <path
          className="nearby-art-float"
          d="M42 42 C42 32 56 28 62 36 C68 24 88 24 92 36 C100 35 106 44 100 52 L46 52 Z"
          fill="#fff"
          stroke="#18313b"
          strokeWidth="2"
        />
        {/* Ground */}
        <rect x="0" y="136" width="320" height="34" fill="#5fe3b0" stroke="#18313b" strokeWidth="2" />
        {/* Side Palms / Trees */}
        <g transform="translate(36 86)">
          <rect x="11" y="24" width="7" height="30" rx="2" fill="#8d5524" stroke="#18313b" strokeWidth="2" />
          <circle cx="14" cy="18" r="16" fill="#2d6a4f" stroke="#18313b" strokeWidth="2" />
        </g>
        <g transform="translate(248 92)">
          <rect x="10" y="22" width="6" height="26" rx="2" fill="#8d5524" stroke="#18313b" strokeWidth="2" />
          <circle cx="13" cy="16" r="14" fill="#40916c" stroke="#18313b" strokeWidth="2" />
        </g>
        {/* Cozy Hotel Building */}
        <rect x="92" y="52" width="136" height="86" rx="10" fill={pal.building} stroke="#18313b" strokeWidth="2.8" />
        <path d="M84 56 L160 28 L236 56 Z" fill={pal.roof} stroke="#18313b" strokeWidth="2.5" strokeLinejoin="round" />
        <rect x="128" y="34" width="64" height="18" rx="6" fill="#fff" stroke="#18313b" strokeWidth="2" />
        <text x="160" y="47" textAnchor="middle" fontSize="9" fontWeight="900" fill="#18313b" letterSpacing="1">
          STAY
        </text>
        {/* Windows */}
        {[108, 146, 184].map((x) => (
          <React.Fragment key={x}>
            <rect x={x} y="68" width="24" height="20" rx="5" fill={pal.window} stroke="#18313b" strokeWidth="2" />
            <rect x={x} y="96" width="24" height="16" rx="4" fill={pal.window} stroke="#18313b" strokeWidth="2" />
          </React.Fragment>
        ))}
        {/* Door */}
        <path d="M146 138 V120 Q160 112 174 120 V138 Z" fill="#18313b" />
        <circle cx="167" cy="128" r="2.2" fill="#ffe066" />
      </svg>
    );
  }

  if (category === 'heritage') {
    return (
      <svg
        viewBox="0 0 320 170"
        preserveAspectRatio="xMidYMid slice"
        className="nearby-art-svg"
        role="img"
        aria-label={`${label} heritage illustration`}
      >
        <rect width="320" height="170" fill="#ffcf96" />
        <circle cx="256" cy="40" r="22" fill="#ffe066" stroke="#18313b" strokeWidth="2.5" />
        <path
          className="nearby-art-float"
          d="M36 46 C36 36 52 32 58 40 C66 28 86 28 92 40 C100 38 106 46 100 54 L42 54 Z"
          fill="#fff"
          stroke="#18313b"
          strokeWidth="2"
        />
        <rect x="0" y="136" width="320" height="34" fill="#e76f51" stroke="#18313b" strokeWidth="2" />
        {/* Monument Dome & Arch */}
        <rect x="78" y="88" width="164" height="50" rx="4" fill="#f4a261" stroke="#18313b" strokeWidth="2.5" />
        <rect x="116" y="64" width="88" height="24" rx="4" fill="#ffd166" stroke="#18313b" strokeWidth="2.5" />
        <path d="M126 64 Q160 22 194 64 Z" fill="#f44e2b" stroke="#18313b" strokeWidth="2.5" />
        <line x1="160" y1="22" x2="160" y2="10" stroke="#18313b" strokeWidth="2.5" />
        <circle cx="160" cy="8" r="4" fill="#ffe066" stroke="#18313b" strokeWidth="2" />
        {/* Archways */}
        <path d="M138 138 V106 Q160 92 182 106 V138 Z" fill="#18313b" />
        <path d="M96 138 V114 Q108 106 120 114 V138 Z" fill="#18313b" />
        <path d="M200 138 V114 Q212 106 224 114 V138 Z" fill="#18313b" />
        {/* Side Pillars */}
        <rect x="64" y="68" width="16" height="70" rx="3" fill="#ffd166" stroke="#18313b" strokeWidth="2.2" />
        <rect x="240" y="68" width="16" height="70" rx="3" fill="#ffd166" stroke="#18313b" strokeWidth="2.2" />
      </svg>
    );
  }

  if (category === 'nature') {
    return (
      <svg
        viewBox="0 0 320 170"
        preserveAspectRatio="xMidYMid slice"
        className="nearby-art-svg"
        role="img"
        aria-label={`${label} nature illustration`}
      >
        <rect width="320" height="170" fill="#a8edea" />
        <circle cx="72" cy="42" r="20" fill="#ffe066" stroke="#18313b" strokeWidth="2.5" />
        <path
          className="nearby-art-float"
          d="M196 42 C196 32 212 28 218 36 C226 24 248 24 254 36 C262 34 268 44 262 52 L202 52 Z"
          fill="#fff"
          stroke="#18313b"
          strokeWidth="2"
        />
        <path d="M-10 132 Q80 62 170 120 Q240 72 330 128 L330 172 L-10 172 Z" fill="#52b788" stroke="#18313b" strokeWidth="2.5" />
        <path d="M-10 144 Q110 100 220 138 Q275 112 330 142 L330 172 L-10 172 Z" fill="#2d6a4f" stroke="#18313b" strokeWidth="2.2" />
        {[48, 92, 232, 272].map((x, idx) => (
          <g key={x} transform={`translate(${x} ${idx % 2 === 0 ? 96 : 102})`}>
            <rect x="7" y="18" width="6" height="18" rx="2" fill="#8d5524" stroke="#18313b" strokeWidth="1.8" />
            <circle cx="10" cy="12" r="13" fill="#74c69d" stroke="#18313b" strokeWidth="2" />
          </g>
        ))}
      </svg>
    );
  }

  // transit
  return (
    <svg
      viewBox="0 0 320 170"
      preserveAspectRatio="xMidYMid slice"
      className="nearby-art-svg"
      role="img"
      aria-label={`${label} transit illustration`}
    >
      <rect width="320" height="170" fill="#bae6fd" />
      <circle cx="268" cy="38" r="18" fill="#ffe066" stroke="#18313b" strokeWidth="2.5" />
      <rect x="0" y="132" width="320" height="38" fill="#475569" stroke="#18313b" strokeWidth="2" />
      {/* Track ties */}
      {[20, 60, 100, 140, 180, 220, 260, 300].map((x) => (
        <rect key={x} x={x} y="140" width="22" height="6" rx="2" fill="#cbd5e1" />
      ))}
      {/* Cartoon Train */}
      <g className="nearby-art-train">
        <rect x="52" y="74" width="166" height="54" rx="14" fill="#f44e2b" stroke="#18313b" strokeWidth="2.8" />
        <rect x="52" y="106" width="166" height="10" fill="#ffe066" stroke="#18313b" strokeWidth="1.8" />
        {[72, 108, 144, 180].map((x) => (
          <rect key={x} x={x} y="84" width="24" height="18" rx="4" fill="#e0f2fe" stroke="#18313b" strokeWidth="2" />
        ))}
        <circle cx="90" cy="130" r="9" fill="#18313b" stroke="#fff" strokeWidth="2" />
        <circle cx="178" cy="130" r="9" fill="#18313b" stroke="#fff" strokeWidth="2" />
      </g>
    </svg>
  );
};
