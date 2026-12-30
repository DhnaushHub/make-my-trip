import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExternalLink, GitBranch, MapPin, Plane, Search, Train } from 'lucide-react';
import {
  resolveTouristGraphForRegion,
  TouristRegionGraph,
} from '../../services/search/regionTouristGraphService';
import { DestinationPlace } from '../../types';
import { resolvePlaceAndImage } from '../../services/search/googlePlaceSearch';
import { formatCurrency } from '../../utils/format';
import { SafeImage } from '../ui/SafeImage';

interface TouristGraphExplorerProps {
  query?: string;
  onQueryChange?: (nextQuery: string) => void;
  externalGraph?: TouristRegionGraph | null;
}

const QUICK_REGIONS = ['Tamil Nadu', 'Kerala', 'Rajasthan', 'Karnataka', 'Japan', 'Italy'];

export const TouristGraphExplorer: React.FC<TouristGraphExplorerProps> = ({
  query,
  onQueryChange,
  externalGraph,
}) => {
  const [localInput, setLocalInput] = useState(query || 'Tamil Nadu');
  const [graph, setGraph] = useState<TouristRegionGraph | null>(externalGraph || null);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('');
  const [selectedImage, setSelectedImage] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (externalGraph) {
      setGraph(externalGraph);
      if (externalGraph.places[0]) {
        setSelectedNodeId(externalGraph.places[0].id);
      }
    }
  }, [externalGraph]);

  useEffect(() => {
    if (query !== undefined && query.trim()) {
      setLocalInput(query);
    }
  }, [query]);

  const loadRegion = async (regionQuery: string) => {
    if (!regionQuery.trim()) return;
    setLoading(true);
    try {
      const data = await resolveTouristGraphForRegion(regionQuery.trim());
      setGraph(data);
      if (data.places[0]) setSelectedNodeId(data.places[0].id);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!externalGraph) {
      loadRegion(localInput);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedPlace: DestinationPlace | undefined =
    graph?.places.find((p) => p.id === selectedNodeId) || graph?.places[0];

  useEffect(() => {
    let active = true;
    if (!selectedPlace) return;
    setSelectedImage(selectedPlace.fallbackImage);
    resolvePlaceAndImage(`${selectedPlace.name} ${selectedPlace.region}`, '', 'place').then((res) => {
      if (active && res?.imageUrl) setSelectedImage(res.imageUrl);
    });
    return () => {
      active = false;
    };
  }, [selectedPlace]);

  // Compute radial + force-balanced node coordinates in 680x440 SVG viewBox
  const cx = 340;
  const cy = 220;
  const places = graph?.places || [];
  const nodePositions = new Map<string, { x: number; y: number }>();
  nodePositions.set('hub', { x: cx, y: cy });

  places.forEach((p, idx) => {
    const angle = (idx / Math.max(1, places.length)) * Math.PI * 2 - Math.PI / 2;
    const ringRadius = idx % 2 === 0 ? 158 : 118;
    nodePositions.set(p.id, {
      x: cx + Math.cos(angle) * (ringRadius * 1.25),
      y: cy + Math.sin(angle) * (ringRadius * 0.96),
    });
  });

  return (
    <div className="glass-panel" style={{ padding: '24px', display: 'grid', gap: '20px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '14px' }}>
        <div>
          <span className="pill-badge">
            <GitBranch size={13} color="var(--coral)" /> Graph-Model Tourist Network
          </span>
          <h2 style={{ margin: '10px 0 4px', fontFamily: 'var(--serif)', fontSize: 'clamp(1.6rem, 3vw, 2.3rem)' }}>
            {graph ? `${graph.regionName} Tourist Graph (${places.length} Places)` : 'Explore Any Region Graph'}
          </h2>
          <p className="muted" style={{ margin: 0, fontSize: '14px' }}>
            Enter any state, country, or city (e.g., Tamil Nadu) to map all tourist destinations and circuit routes as an interactive graph.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onQueryChange?.(localInput);
            loadRegion(localInput);
          }}
          style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}
        >
          <input
            value={localInput}
            onChange={(e) => setLocalInput(e.target.value)}
            placeholder="State or place (e.g. Tamil Nadu)"
            style={{
              minHeight: '42px',
              padding: '0 14px',
              borderRadius: '999px',
              border: '1px solid var(--line)',
              background: 'var(--night)',
              color: 'var(--cloud)',
            }}
          />
          <button type="submit" className="button button-coral" style={{ minHeight: '42px', padding: '0 16px' }}>
            <Search size={15} /> Map Graph
          </button>
        </form>
      </div>

      {/* Quick Region Chips */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {QUICK_REGIONS.map((reg) => {
          const active = graph?.regionName.toLowerCase() === reg.toLowerCase();
          return (
            <button
              key={reg}
              type="button"
              onClick={() => {
                setLocalInput(reg);
                onQueryChange?.(reg);
                loadRegion(reg);
              }}
              className={active ? 'button button-coral' : 'button button-quiet'}
              style={{ minHeight: '34px', padding: '0 13px', fontSize: '12px' }}
            >
              {reg}
            </button>
          );
        })}
      </div>

      {/* Graph Canvas + Selected Node Inspector */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '20px', alignItems: 'stretch' }}>
        <div
          style={{
            borderRadius: '20px',
            border: '1px solid var(--line)',
            background: 'radial-gradient(circle at center, rgba(138,216,230,0.1), rgba(15,20,26,0.92))',
            position: 'relative',
            overflow: 'hidden',
            minHeight: '380px',
          }}
        >
          {loading ? (
            <div className="skeleton-shimmer" style={{ width: '100%', height: '380px' }} />
          ) : (
            <svg
              viewBox="0 0 680 440"
              style={{ width: '100%', height: '100%', minHeight: '380px', display: 'block' }}
              role="img"
              aria-label={`Interactive tourist graph for ${graph?.regionName || 'region'}`}
            >
              {/* Circuit & Hub Edges */}
              {graph?.edges.map((edge) => {
                const a = nodePositions.get(edge.from);
                const b = nodePositions.get(edge.to);
                if (!a || !b) return null;
                const isHighlighted = edge.from === selectedNodeId || edge.to === selectedNodeId;
                return (
                  <g key={edge.id}>
                    <line
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={
                        isHighlighted
                          ? '#f44e2b'
                          : edge.kind === 'circuit'
                          ? 'rgba(138, 216, 230, 0.45)'
                          : 'rgba(138, 216, 230, 0.16)'
                      }
                      strokeWidth={isHighlighted ? 2.4 : edge.kind === 'circuit' ? 1.5 : 1}
                      strokeDasharray={edge.kind === 'circuit' ? '5 4' : undefined}
                    />
                    {isHighlighted && (
                      <text
                        x={(a.x + b.x) / 2}
                        y={(a.y + b.y) / 2 - 4}
                        fill="#ffc978"
                        fontSize="10"
                        textAnchor="middle"
                      >
                        {edge.distanceKm} km
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Central Hub Node */}
              <g transform={`translate(${cx}, ${cy})`}>
                <circle r="34" fill="#17202a" stroke="#f44e2b" strokeWidth="2.5" />
                <text y="4" fill="#f6f9fc" fontSize="11" fontWeight="700" textAnchor="middle">
                  {(graph?.regionName || 'HUB').slice(0, 14)}
                </text>
              </g>

              {/* Tourist Place Nodes */}
              {places.map((p) => {
                const pos = nodePositions.get(p.id);
                if (!pos) return null;
                const active = p.id === selectedPlace?.id;
                const shortLabel = p.name.split(',')[0].slice(0, 15);
                return (
                  <g
                    key={p.id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onClick={() => setSelectedNodeId(p.id)}
                    style={{ cursor: 'pointer' }}
                  >
                    <circle
                      r={active ? 14 : 9}
                      fill={active ? '#f44e2b' : '#8ad8e6'}
                      stroke="#0f141a"
                      strokeWidth="2.5"
                    />
                    <text
                      y={pos.y > cy ? 24 : -16}
                      fill={active ? '#ffffff' : '#c7d5e0'}
                      fontSize={active ? '11.5' : '10'}
                      fontWeight={active ? '700' : '500'}
                      textAnchor="middle"
                    >
                      {shortLabel}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>

        {/* Selected Node Detail Card */}
        {selectedPlace && (
          <div
            className="unique-ticket-card"
            style={{ display: 'grid', gridTemplateRows: '190px 1fr', borderRadius: '20px' }}
          >
            <div style={{ position: 'relative', overflow: 'hidden' }}>
              <SafeImage
                src={selectedImage || selectedPlace.fallbackImage}
                alt={selectedPlace.name}
                fallbackLabel="Destination photo"
                style={{ width: '100%', height: '100%' }}
              />
              <span
                className="pill-badge"
                style={{ position: 'absolute', top: '12px', left: '12px', background: 'rgba(15,20,26,0.82)', color: '#a9e6f2' }}
              >
                {selectedPlace.tag}
              </span>
            </div>
            <div style={{ padding: '18px', display: 'grid', gap: '10px', alignContent: 'space-between' }}>
              <div>
                <h3 style={{ margin: '0 0 6px', fontFamily: 'var(--serif)', fontSize: '22px' }}>
                  {selectedPlace.name}
                </h3>
                <p className="muted" style={{ margin: 0, fontSize: '13.5px' }}>
                  {selectedPlace.description}
                </p>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px' }}>
                <span style={{ color: 'var(--accent-text)', fontWeight: 600 }}>
                  {selectedPlace.coordinates[0].toFixed(2)}° N, {selectedPlace.coordinates[1].toFixed(2)}° E
                </span>
                <strong style={{ color: 'var(--coral)', fontSize: '18px' }}>
                  from {formatCurrency(selectedPlace.startingPrice)}
                </strong>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                <button
                  type="button"
                  className="button button-coral"
                  style={{ minHeight: '36px', padding: '0 12px', fontSize: '12px' }}
                  onClick={() => navigate(`/flights?to=${encodeURIComponent(selectedPlace.name)}`)}
                >
                  <Plane size={13} /> Flight
                </button>
                <button
                  type="button"
                  className="button button-quiet"
                  style={{ minHeight: '36px', padding: '0 12px', fontSize: '12px' }}
                  onClick={() => navigate(`/trains?to=${encodeURIComponent(selectedPlace.name.split(',')[0])}`)}
                >
                  <Train size={13} /> Train
                </button>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${selectedPlace.name} ${selectedPlace.region}`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="button button-quiet"
                  style={{ minHeight: '36px', padding: '0 12px', fontSize: '12px' }}
                >
                  <MapPin size={13} /> Map <ExternalLink size={11} />
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
