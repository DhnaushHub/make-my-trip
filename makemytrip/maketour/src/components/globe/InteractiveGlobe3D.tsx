import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navigation, Shuffle, Sparkles } from 'lucide-react';
import { DESTINATIONS_DATA } from '../../data/destinations';
import { DestinationPlace } from '../../types';
import { formatCurrency } from '../../utils/format';
import './InteractiveGlobe3D.css';

type BotMood = 'happy' | 'excited' | 'wink' | 'thinking';

const BOT_PROMPTS = [
  { key: 'fact', label: '🤪 Fun Fact' },
  { key: 'vibe', label: '✨ Vibe Check' },
  { key: 'pack', label: '🎒 What to Pack' },
  { key: 'food', label: '🍜 Foodie Tip' },
] as const;

type PromptKey = (typeof BOT_PROMPTS)[number]['key'];

function buildBotReply(place: DestinationPlace, mode: PromptKey | 'greet'): { text: string; mood: BotMood; label: string } {
  const name = place.name;
  if (mode === 'fact') {
    if (place.category === 'coast') {
      return {
        mood: 'excited',
        label: 'Whoa! Wave Mode',
        text: `Beep-boop! ${name} serves up salty breezes and golden sunsets — my sensors say 100% chance of forgetting your alarm clock!`,
      };
    }
    if (place.category === 'nature') {
      return {
        mood: 'happy',
        label: 'Fresh Air Alert',
        text: `Zoom! ${name} is packed with green views so fresh my cooling fan stopped spinning just to enjoy the breeze!`,
      };
    }
    return {
      mood: 'wink',
      label: 'Time-Travel Mode',
      text: `Boing! ${name} mixes epic heritage stories with lively streets — basically a movie set waiting for your selfie!`,
    };
  }
  if (mode === 'vibe') {
    return {
      mood: 'excited',
      label: 'Vibe: Turbo Chill',
      text: `${name} feels like "${place.tag.toLowerCase()}" turned up to 11! Best enjoyed with sunglasses, curiosity, and zero rush.`,
    };
  }
  if (mode === 'pack') {
    const item =
      place.category === 'coast'
        ? 'flip-flops, shades, and sunscreen'
        : place.category === 'nature'
        ? 'comfy sneakers, a light jacket, and a camera'
        : 'breezy outfits, walking shoes, and extra phone storage';
    return {
      mood: 'thinking',
      label: 'Packing Brain',
      text: `Quick checklist for ${name}: grab ${item}. Oh, and leave room for souvenirs!`,
    };
  }
  if (mode === 'food') {
    return {
      mood: 'happy',
      label: 'Snack Radar ON',
      text: `My robot tummy is buzzing for ${name}! Follow the locals, try the street classics first, and always say yes to a warm evening snack.`,
    };
  }
  return {
    mood: 'happy',
    label: 'Ready to Roll!',
    text: `Heyy explorer! I zoomed you straight to ${name}! Tap any button below to ask me silly tips or spin Surprise Me!`,
  };
}

const CartoonScene: React.FC<{ category: DestinationPlace['category'] }> = ({ category }) => (
  <svg
    className="cartoon-stage-bg"
    viewBox="0 0 460 320"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
    {/* Rotating Sun */}
    <g className="cartoon-sun">
      <circle cx="360" cy="62" r="34" fill="#ffe066" stroke="#18313b" strokeWidth="3" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <line
          key={deg}
          x1="360"
          y1="16"
          x2="360"
          y2="8"
          stroke="#18313b"
          strokeWidth="3.5"
          strokeLinecap="round"
          transform={`rotate(${deg} 360 62)`}
        />
      ))}
    </g>

    {/* Drifting Clouds */}
    <g className="cartoon-cloud">
      <path
        d="M42 74 C42 58 64 52 72 64 C80 46 112 46 118 64 C132 62 140 76 132 88 L48 88 C38 88 38 76 42 74 Z"
        fill="#fff"
        stroke="#18313b"
        strokeWidth="2.5"
      />
    </g>
    <g className="cartoon-cloud-slow">
      <path
        d="M210 106 C210 94 226 90 232 98 C240 84 264 84 268 98 C278 96 284 106 278 116 L216 116 C206 116 206 108 210 106 Z"
        fill="#fff"
        stroke="#18313b"
        strokeWidth="2.2"
        opacity="0.92"
      />
    </g>

    {/* Paper Plane */}
    <g className="cartoon-plane">
      <path
        d="M128 134 L182 114 L152 152 L148 138 Z"
        fill="#fff"
        stroke="#18313b"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M148 138 L182 114" stroke="#f44e2b" strokeWidth="2.5" strokeLinecap="round" />
      <path
        d="M90 150 Q108 144 122 138"
        stroke="#18313b"
        strokeWidth="2"
        strokeDasharray="4 6"
        fill="none"
      />
    </g>

    {/* Category-specific cartoon skyline */}
    {category === 'coast' && (
      <g>
        <path
          className="cartoon-wave"
          d="M-20 220 Q40 200 100 220 T220 220 T340 220 T480 220 L480 330 L-20 330 Z"
          fill="#00b4d8"
          stroke="#18313b"
          strokeWidth="2.5"
        />
        <path
          d="M-20 250 Q50 232 120 250 T260 250 T400 250 T500 250 L500 330 L-20 330 Z"
          fill="#0096c7"
          stroke="#18313b"
          strokeWidth="2"
        />
        {/* Cute Sailboat */}
        <g transform="translate(295 190)">
          <path d="M0 24 L54 24 L46 38 L8 38 Z" fill="#f44e2b" stroke="#18313b" strokeWidth="2.5" />
          <path d="M26 24 L26 -4 L48 18 Z" fill="#fff" stroke="#18313b" strokeWidth="2.2" />
          <path d="M24 24 L24 4 L8 20 Z" fill="#ffe066" stroke="#18313b" strokeWidth="2" />
        </g>
      </g>
    )}

    {category === 'nature' && (
      <g>
        <path
          d="M-10 240 Q90 140 190 220 Q300 130 470 230 L470 330 L-10 330 Z"
          fill="#52b788"
          stroke="#18313b"
          strokeWidth="2.5"
        />
        <path
          d="M-10 265 Q120 195 250 255 Q360 185 470 260 L470 330 L-10 330 Z"
          fill="#2d6a4f"
          stroke="#18313b"
          strokeWidth="2.2"
        />
        {/* Cute Cartoon Trees */}
        {[58, 92, 376, 408].map((x, idx) => (
          <g key={x} transform={`translate(${x} ${idx % 2 === 0 ? 186 : 196})`}>
            <rect x="7" y="18" width="6" height="14" rx="2" fill="#8d5524" stroke="#18313b" strokeWidth="1.8" />
            <circle cx="10" cy="12" r="13" fill={idx % 2 === 0 ? '#74c69d' : '#95d5b2'} stroke="#18313b" strokeWidth="2" />
          </g>
        ))}
      </g>
    )}

    {category === 'culture' && (
      <g>
        <path
          d="M-10 245 L470 245 L470 330 L-10 330 Z"
          fill="#e76f51"
          stroke="#18313b"
          strokeWidth="2.5"
        />
        {/* Stylized Cartoon Gopuram / Heritage Tower */}
        <g transform="translate(278 136)">
          <rect x="10" y="70" width="96" height="44" rx="4" fill="#f4a261" stroke="#18313b" strokeWidth="2.5" />
          <polygon points="16,70 100,70 90,46 26,46" fill="#ffcf70" stroke="#18313b" strokeWidth="2.5" />
          <polygon points="28,46 88,46 78,24 38,24" fill="#f44e2b" stroke="#18313b" strokeWidth="2.5" />
          <polygon points="40,24 76,24 68,8 48,8" fill="#ffe066" stroke="#18313b" strokeWidth="2.5" />
          <rect x="44" y="84" width="28" height="30" rx="14" fill="#18313b" />
          <circle cx="58" cy="2" r="5" fill="#fff3b0" stroke="#18313b" strokeWidth="2" />
        </g>
        {/* Festive Bunting */}
        <path d="M0 154 Q90 190 185 152" stroke="#18313b" strokeWidth="2" fill="none" />
        {[30, 62, 96, 130, 160].map((cx, i) => (
          <circle
            key={cx}
            cx={cx}
            cy={i === 2 ? 172 : 164}
            r="6"
            fill={i % 2 === 0 ? '#ffe066' : '#5fe3b0'}
            stroke="#18313b"
            strokeWidth="2"
          />
        ))}
      </g>
    )}
  </svg>
);

const CrazyBotAvatar: React.FC<{ mood: BotMood; excited: boolean; onPoke: () => void }> = ({
  mood,
  excited,
  onPoke,
}) => (
  <div
    role="button"
    tabIndex={0}
    onClick={onPoke}
    onKeyDown={(e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onPoke();
      }
    }}
    title="Poke Zozo Bot for a crazy tip!"
    className={`crazy-bot-mascot${excited ? ' crazy-bot-mascot--excited' : ''}`}
  >
    <svg width="104" height="104" viewBox="0 0 104 104" aria-hidden="true">
      {/* Antenna */}
      <g className="bot-antenna-bob">
        <line x1="50" y1="26" x2="50" y2="12" stroke="#18313b" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="50" cy="10" r="6" fill={mood === 'excited' ? '#ffe066' : '#f44e2b'} stroke="#18313b" strokeWidth="2.5" />
      </g>
      {/* Left arm */}
      <path d="M22 64 L10 56" stroke="#18313b" strokeWidth="5" strokeLinecap="round" />
      <circle cx="9" cy="55" r="5" fill="#5fe3b0" stroke="#18313b" strokeWidth="2.2" />
      {/* Right waving arm */}
      <g className="bot-arm-wave">
        <path d="M80 64 L94 50" stroke="#18313b" strokeWidth="5" strokeLinecap="round" />
        <circle cx="95" cy="48" r="5" fill="#ffe066" stroke="#18313b" strokeWidth="2.2" />
      </g>
      {/* Body */}
      <rect x="26" y="64" width="50" height="28" rx="12" fill="#8ad8e6" stroke="#18313b" strokeWidth="3" />
      <circle cx="51" cy="78" r="6" fill="#f44e2b" stroke="#18313b" strokeWidth="2" />
      {/* Head */}
      <rect x="20" y="26" width="62" height="44" rx="18" fill="#ffffff" stroke="#18313b" strokeWidth="3" />
      {/* Ears */}
      <rect x="12" y="42" width="9" height="14" rx="4" fill="#f44e2b" stroke="#18313b" strokeWidth="2.2" />
      <rect x="81" y="42" width="9" height="14" rx="4" fill="#f44e2b" stroke="#18313b" strokeWidth="2.2" />
      {/* Screen face */}
      <rect x="28" y="34" width="46" height="28" rx="10" fill="#18313b" />
      {/* Eyes */}
      <g className="bot-eye-blink">
        {mood === 'excited' ? (
          <>
            <path d="M36 47 L41 42 L46 47" stroke="#5fe3b0" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M56 47 L61 42 L66 47" stroke="#5fe3b0" strokeWidth="3" fill="none" strokeLinecap="round" />
          </>
        ) : mood === 'wink' ? (
          <>
            <circle cx="41" cy="45" r="4" fill="#5fe3b0" />
            <path d="M56 45 L66 45" stroke="#ffe066" strokeWidth="3" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="41" cy="45" r="4.2" fill="#5fe3b0" />
            <circle cx="61" cy="45" r="4.2" fill="#5fe3b0" />
          </>
        )}
      </g>
      {/* Mouth */}
      {mood === 'thinking' ? (
        <circle cx="51" cy="54" r="3.2" fill="#ffe066" />
      ) : (
        <path
          d={mood === 'excited' ? 'M41 52 Q51 61 61 52' : 'M43 53 Q51 58 59 53'}
          stroke="#ffe066"
          strokeWidth="2.6"
          fill="none"
          strokeLinecap="round"
        />
      )}
      {/* Cheeks */}
      <circle cx="34" cy="53" r="2.6" fill="#ff8fab" opacity="0.8" />
      <circle cx="68" cy="53" r="2.6" fill="#ff8fab" opacity="0.8" />
    </svg>
  </div>
);

export const InteractiveGlobe3D: React.FC = () => {
  const [selected, setSelected] = useState<DestinationPlace>(DESTINATIONS_DATA[0]);
  const [placeSearch, setPlaceSearch] = useState('');
  const [promptMode, setPromptMode] = useState<PromptKey | 'greet'>('greet');
  const [popKey, setPopKey] = useState(0);
  const [botExcited, setBotExcited] = useState(false);
  const navigate = useNavigate();

  const matchingPlaces = DESTINATIONS_DATA.filter((place) =>
    `${place.name} ${place.region} ${place.tag}`
      .toLowerCase()
      .includes(placeSearch.trim().toLowerCase()),
  );

  const botReply = buildBotReply(selected, promptMode);

  const triggerBounce = () => {
    setPopKey((k) => k + 1);
    setBotExcited(true);
    window.setTimeout(() => setBotExcited(false), 580);
  };

  const handleSelectPlace = (place: DestinationPlace) => {
    setSelected(place);
    setPromptMode('greet');
    triggerBounce();
  };

  const handleSurprise = () => {
    const others = DESTINATIONS_DATA.filter((p) => p.id !== selected.id);
    const pick = others[Math.floor(Math.random() * others.length)] || DESTINATIONS_DATA[0];
    setSelected(pick);
    setPromptMode('fact');
    triggerBounce();
  };

  const handleBotPrompt = (key: PromptKey) => {
    setPromptMode(key);
    triggerBounce();
  };

  const handlePoke = () => {
    const keys: PromptKey[] = ['fact', 'vibe', 'pack', 'food'];
    const currentIdx = keys.indexOf(promptMode as PromptKey);
    const nextKey = keys[(currentIdx + 1) % keys.length];
    handleBotPrompt(nextKey);
  };

  return (
    <div className="cartoon-dest-panel">
      {/* Confetti pop on interactions */}
      {botExcited && (
        <div className="cartoon-confetti-row" aria-hidden="true">
          {['#f44e2b', '#ffe066', '#5fe3b0', '#56ccf2', '#ff8fab'].map((color) => (
            <span
              key={color}
              className="cartoon-confetti-dot"
              style={{ background: color }}
            />
          ))}
        </div>
      )}

      {/* LEFT: Cartoon Animated Destination Card (Name only — NO map/coordinates) */}
      <div
        key={`stage-${selected.id}-${popKey}`}
        className={`cartoon-stage cartoon-stage--${selected.category} cartoon-stage-pop`}
      >
        <CartoonScene category={selected.category} />

        <div className="cartoon-stage-top">
          <span className="cartoon-sticker-pill">
            <Sparkles size={13} color="#f44e2b" /> {selected.tag}
          </span>
          <span className="cartoon-sticker-pill cartoon-sticker-pill--price">
            From {formatCurrency(selected.startingPrice)}
          </span>
        </div>

        <div className="cartoon-stage-center">
          <span className="cartoon-name-eyebrow">{selected.region}</span>
          <h3 className="cartoon-dest-title">{selected.name}</h3>
          <p className="cartoon-dest-desc">{selected.description}</p>

          <div className="cartoon-stage-actions">
            <button
              type="button"
              className="cartoon-btn cartoon-btn--primary"
              onClick={() => navigate(`/flights?to=${encodeURIComponent(selected.name)}`)}
            >
              <Navigation size={14} /> Book to {selected.name}
            </button>
            <button
              type="button"
              className="cartoon-btn cartoon-btn--mint"
              onClick={handleSurprise}
            >
              <Shuffle size={14} /> Surprise Me
            </button>
          </div>
        </div>
      </div>

      {/* RIGHT: Crazy Interactive Cartoon Chatbot + Destination Selector */}
      <div className="crazy-bot-panel">
        <div className="crazy-bot-stage">
          <CrazyBotAvatar mood={botReply.mood} excited={botExcited} onPoke={handlePoke} />
          <div className="crazy-bot-bubble">
            <div className="crazy-bot-header">
              <span className="crazy-bot-name">Zozo Bot</span>
              <span className="crazy-bot-mood">{botReply.label}</span>
            </div>
            <p className="crazy-bot-text">{botReply.text}</p>
          </div>
        </div>

        <div className="crazy-bot-chips" role="group" aria-label="Ask Zozo Bot">
          {BOT_PROMPTS.map((item) => (
            <button
              key={item.key}
              type="button"
              className="crazy-bot-chip"
              onClick={() => handleBotPrompt(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="cartoon-search-row">
          <input
            id="globe-place-search"
            type="search"
            className="cartoon-search-input"
            value={placeSearch}
            onChange={(event) => setPlaceSearch(event.target.value)}
            placeholder={`Search ${DESTINATIONS_DATA.length} fun destinations...`}
            aria-label="Search destinations"
          />
          <button
            type="button"
            className="cartoon-btn cartoon-btn--secondary"
            onClick={() => {
              setPlaceSearch('');
              handleSurprise();
            }}
          >
            🎲 Spin
          </button>
        </div>

        <div className="cartoon-dest-pills" role="list" aria-label="Destinations">
          {matchingPlaces.map((place) => (
            <button
              key={place.id}
              type="button"
              onClick={() => handleSelectPlace(place)}
              className={`cartoon-pill${place.id === selected.id ? ' cartoon-pill--active' : ''}`}
            >
              {place.name}
            </button>
          ))}
          {matchingPlaces.length === 0 && (
            <span className="muted" role="status" style={{ fontSize: '13px', padding: '6px' }}>
              Zozo Bot couldn&apos;t find that place — try another name!
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
