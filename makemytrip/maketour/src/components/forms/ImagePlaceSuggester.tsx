import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ImagePlus, Sparkles, Upload } from 'lucide-react';
import { DESTINATIONS_DATA } from '../../data/destinations';
import { DestinationPlace } from '../../types';
import { formatCurrency } from '../../utils/format';

interface VisualMatch {
  vibe: string;
  paletteSummary: string;
  matches: DestinationPlace[];
}

const SAMPLE_PROMPTS = [
  { label: 'Ocean Lagoon', category: 'coast' as const, img: 'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=400&q=70' },
  { label: 'Misty Mountains', category: 'nature' as const, img: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=400&q=70' },
  { label: 'Heritage Palaces', category: 'culture' as const, img: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=400&q=70' },
];

export const ImagePlaceSuggester: React.FC = () => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<VisualMatch | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const navigate = useNavigate();

  const analyzeImagePalette = (imgSrc: string, filename = '') => {
    setAnalyzing(true);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 48;
        canvas.height = 48;
        const ctx = canvas.getContext('2d');
        let rAvg = 0;
        let gAvg = 0;
        let bAvg = 0;
        if (ctx) {
          ctx.drawImage(img, 0, 0, 48, 48);
          const data = ctx.getImageData(0, 0, 48, 48).data;
          const total = data.length / 4;
          for (let i = 0; i < data.length; i += 4) {
            rAvg += data[i];
            gAvg += data[i + 1];
            bAvg += data[i + 2];
          }
          rAvg = Math.round(rAvg / total);
          gAvg = Math.round(gAvg / total);
          bAvg = Math.round(bAvg / total);
        }

        const lowerName = filename.toLowerCase();
        let category: 'coast' | 'nature' | 'culture' = 'culture';
        let vibe = 'Heritage, Architecture & Culture';

        if (
          lowerName.includes('beach') ||
          lowerName.includes('sea') ||
          lowerName.includes('ocean') ||
          (bAvg > rAvg + 15 && bAvg >= gAvg)
        ) {
          category = 'coast';
          vibe = 'Coastal Turquoise & Island Sunsets';
        } else if (
          lowerName.includes('hill') ||
          lowerName.includes('mountain') ||
          lowerName.includes('forest') ||
          (gAvg > rAvg + 8 && gAvg >= bAvg)
        ) {
          category = 'nature';
          vibe = 'Emerald Hills, Tea Valleys & Alpine Mist';
        } else if (rAvg > bAvg + 15) {
          category = 'culture';
          vibe = 'Warm Terracotta Palaces & City Light';
        }

        const matches = DESTINATIONS_DATA.filter((d) => d.category === category);
        setResult({
          vibe,
          paletteSummary: `Dominant RGB (${rAvg}, ${gAvg}, ${bAvg})`,
          matches: matches.length ? matches : DESTINATIONS_DATA.slice(0, 3),
        });
      } catch {
        setResult({
          vibe: 'Curated Explorer Match',
          paletteSummary: 'Visual Vibe Matched',
          matches: DESTINATIONS_DATA.slice(0, 3),
        });
      } finally {
        setAnalyzing(false);
      }
    };
    img.onerror = () => {
      setResult({
        vibe: 'Curated Explorer Match',
        paletteSummary: 'Uploaded Photo Matched',
        matches: DESTINATIONS_DATA.slice(0, 3),
      });
      setAnalyzing(false);
    };
    img.src = imgSrc;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    analyzeImagePalette(url, file.name);
  };

  const handleSample = (sample: (typeof SAMPLE_PROMPTS)[number]) => {
    setPreviewUrl(sample.img);
    setResult({
      vibe: `${sample.label} Vibe`,
      paletteSummary: `Visual Match · ${sample.category.toUpperCase()}`,
      matches: DESTINATIONS_DATA.filter((d) => d.category === sample.category),
    });
  };

  return (
    <div
      className="glass-panel"
      style={{
        padding: '26px',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
        gap: '24px',
        alignItems: 'center',
      }}
    >
      <div style={{ display: 'grid', gap: '14px' }}>
        <span className="pill-badge">
          <Sparkles size={13} color="var(--coral)" /> Visual Place Recommender
        </span>
        <h2 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: 'clamp(1.6rem, 3vw, 2.3rem)' }}>
          Upload Any Photo to Discover Matching Places
        </h2>
        <p className="muted" style={{ margin: 0, fontSize: '14px' }}>
          Drop a photo you love (beach, mountains, heritage palace) — we analyze its color & mood spectrum and suggest real destinations with Rupee fares.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          <label className="button button-coral" style={{ cursor: 'pointer' }}>
            <Upload size={16} /> Upload Travel Image
            <input type="file" accept="image/*" onChange={handleFileChange} style={{ display: 'none' }} />
          </label>
          {SAMPLE_PROMPTS.map((s) => (
            <button
              key={s.label}
              type="button"
              className="button button-quiet"
              style={{ minHeight: '40px', padding: '0 13px', fontSize: '12px' }}
              onClick={() => handleSample(s)}
            >
              Try: {s.label}
            </button>
          ))}
        </div>
      </div>

      <div
        style={{
          padding: '18px',
          borderRadius: '20px',
          border: '1px dashed rgba(138,216,230,0.3)',
          background: 'rgba(255,255,255,0.03)',
          display: 'grid',
          gap: '14px',
        }}
      >
        {!previewUrl ? (
          <div style={{ textAlign: 'center', padding: '26px 12px' }}>
            <ImagePlus size={36} color="var(--accent-text)" style={{ marginInline: 'auto', marginBottom: '10px' }} />
            <p className="muted" style={{ margin: 0, fontSize: '14px' }}>
              Upload an image or click a sample vibe to get personalized place suggestions.
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '12px' }}>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <img
                src={previewUrl}
                alt="Uploaded visual reference"
                style={{ width: '82px', height: '82px', borderRadius: '14px', objectFit: 'cover' }}
              />
              <div>
                <strong style={{ color: 'var(--accent-text)', fontSize: '15px' }}>
                  {analyzing ? 'Analyzing photo spectrum...' : result?.vibe}
                </strong>
                <div className="muted" style={{ fontSize: '12px' }}>{result?.paletteSummary}</div>
              </div>
            </div>

            {result && (
              <div style={{ display: 'grid', gap: '8px' }}>
                {result.matches.slice(0, 3).map((m) => (
                  <div
                    key={m.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '10px 12px',
                      borderRadius: '12px',
                      background: 'var(--surface-soft)',
                      border: '1px solid var(--line)',
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: '14px' }}>{m.name}</strong>
                      <div className="muted" style={{ fontSize: '12px' }}>
                        {m.region} · from {formatCurrency(m.startingPrice)}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="button button-coral"
                      style={{ minHeight: '34px', padding: '0 12px', fontSize: '12px' }}
                      onClick={() => navigate(`/flights?to=${encodeURIComponent(m.name)}`)}
                    >
                      Explore ↗
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
