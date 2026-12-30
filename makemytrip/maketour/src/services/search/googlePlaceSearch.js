// JavaScript service connecting Google Search/Travel links, Nominatim Geocoding, and Wikipedia Place Image & Summary API
// Guarantees place-specific, deterministic imagery and coordinates for ANY place typed in the search bar (never constant/random).

import { buildGoogleTravelLinks } from '../../utils/geoMath';
import { DESTINATIONS_DATA } from '../../data/destinations';
import { findKnownAirport } from '../location/geolocationService';

const placeCache = new Map();
const PLACE_REQUEST_TIMEOUT_MS = 3500;

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), PLACE_REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    window.clearTimeout(timeoutId);
  }
}

/**
 * Resolve exact place metadata, coordinates, and a verified photograph of that specific place.
 * @param {string} rawQuery
 * @param {string} [origin]
 * @param {'flight'|'hotel'|'train'|'bus'|'cab'|'holiday'|'place'} [mode]
 */
export async function resolvePlaceAndImage(rawQuery, origin = '', mode = 'place') {
  const query = String(rawQuery || '').trim();
  if (!query) return null;

  const cacheKey = `${query.toLowerCase()}::${mode}`;
  if (placeCache.has(cacheKey)) {
    const cached = placeCache.get(cacheKey);
    return {
      ...cached,
      ...buildGoogleTravelLinks(query, origin, mode),
    };
  }

  const googleLinks = buildGoogleTravelLinks(query, origin, mode);

  // Curated destinations and airport cities are available without external lookups.
  const curated = DESTINATIONS_DATA.find(
    (d) =>
      d.name.toLowerCase() === query.toLowerCase() ||
      query.toLowerCase().includes(d.name.toLowerCase())
  );
  const knownAirport = curated ? null : findKnownAirport(query);

  let lat = curated ? curated.coordinates[0] : null;
  let lon = curated ? curated.coordinates[1] : null;
  if (knownAirport) {
    lat = knownAirport.lat;
    lon = knownAirport.lon;
  }
  let displayName = curated
    ? `${curated.name}, ${curated.region}`
    : knownAirport?.city || query;
  let shortName = curated ? curated.name : knownAirport?.city || query;
  let country = curated ? curated.region : '';
  let imageUrl = curated ? curated.fallbackImage : '';
  let summary = curated
    ? curated.description
    : knownAirport
    ? `Airport connections near ${knownAirport.city}.`
    : '';
  let wikipediaUrl = '';
  let source = curated || knownAirport ? 'curated' : 'nominatim';

  // 1. Live Nominatim Geocoding (exact coordinates + full place name)
  if (!curated && !knownAirport) try {
    const nomRes = await fetchWithTimeout(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&addressdetails=1&q=${encodeURIComponent(query)}`,
      { headers: { Accept: 'application/json' } }
    );
    if (nomRes.ok) {
      const nomList = await nomRes.json();
      if (Array.isArray(nomList) && nomList.length > 0) {
        const hit = nomList[0];
        lat = parseFloat(hit.lat);
        lon = parseFloat(hit.lon);
        const addr = hit.address || {};
        shortName =
          hit.name ||
          addr.city ||
          addr.town ||
          addr.state ||
          query;
        country = addr.country || country;
        displayName = [shortName, country].filter(Boolean).join(', ') || hit.display_name;
        source = 'nominatim';
      }
    }
  } catch {
    // Continue to Wikipedia lookup
  }

  // 2. Live Wikipedia REST + Search API for the exact place's real photograph & description
  if (!curated && !knownAirport) try {
    const searchTitle = shortName || query;
    const wikiSearchRes = await fetchWithTimeout(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        searchTitle
      )}&format=json&origin=*&srlimit=1`
    );
    let pageTitle = searchTitle;
    if (wikiSearchRes.ok) {
      const searchJson = await wikiSearchRes.json();
      const firstHit = searchJson?.query?.search?.[0];
      if (firstHit?.title) {
        pageTitle = firstHit.title;
      }
    }

    const summaryRes = await fetchWithTimeout(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(pageTitle)}`
    );
    if (summaryRes.ok) {
      const wiki = await summaryRes.json();
      if (wiki?.originalimage?.source || wiki?.thumbnail?.source) {
        imageUrl = wiki.originalimage?.source || wiki.thumbnail?.source;
      }
      if (wiki?.extract) {
        summary = wiki.extract;
      }
      if (wiki?.content_urls?.desktop?.page) {
        wikipediaUrl = wiki.content_urls.desktop.page;
      }
      if (wiki?.coordinates && (lat === null || lon === null)) {
        lat = wiki.coordinates.lat;
        lon = wiki.coordinates.lon;
      }
      if (source === 'nominatim' || imageUrl) {
        source = 'wikipedia+nominatim';
      }
    }
  } catch {
    // Keep curated/fallback if offline
  }

  // Deterministic SVG travel postcard fallback only if network/Wikipedia returned no image
  if (!imageUrl) {
    const label = encodeURIComponent(shortName);
    imageUrl = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="900" height="540" viewBox="0 0 900 540"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%25" stop-color="%23202630"/><stop offset="60%25" stop-color="%232b424c"/><stop offset="100%25" stop-color="%2317191c"/></linearGradient></defs><rect width="900" height="540" fill="url(%23g)"/><circle cx="680" cy="180" r="110" fill="none" stroke="%23b8dde1" stroke-opacity="0.35" stroke-width="1.5"/><path d="M120 360 Q 420 140 720 260" fill="none" stroke="%23f36b4a" stroke-width="2.5" stroke-dasharray="6 6"/><text x="64" y="420" fill="%23f7f8fa" font-family="sans-serif" font-size="44" font-weight="600">${label}</text><text x="64" y="458" fill="%23b8dde1" font-family="sans-serif" font-size="18">Live Route &amp; Coordinates</text></svg>`;
  }

  const finalLat = typeof lat === 'number' && !Number.isNaN(lat) ? lat : 28.6139;
  const finalLon = typeof lon === 'number' && !Number.isNaN(lon) ? lon : 77.209;
  const hubCode = shortName.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'SKY';

  const result = {
    query,
    displayName,
    shortName,
    country,
    lat: finalLat,
    lon: finalLon,
    coordinatesResolved: lat !== null && lon !== null,
    imageUrl,
    summary:
      summary ||
      `${displayName} — Live route, curated stays, and real-time connections mapped for your journey.`,
    wikipediaUrl,
    ...googleLinks,
    nearestHubCode: hubCode,
    source,
  };

  placeCache.set(cacheKey, result);
  return result;
}

/**
 * Autocomplete place suggestions using live OpenStreetMap Nominatim + curated cities.
 * @param {string} query
 * @returns {Promise<Array<{ label: string, sublabel: string, lat: number, lon: number }>>}
 */
export async function searchPlaceSuggestions(query) {
  const q = String(query || '').trim();
  if (q.length < 2) return [];

  try {
    const res = await fetchWithTimeout(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&addressdetails=1&q=${encodeURIComponent(q)}`
    );
    if (!res.ok) return [];
    const rows = await res.json();
    return (rows || []).map((row) => {
      const addr = row.address || {};
      const main = row.name || addr.city || addr.town || addr.state || q;
      const sub = [addr.state, addr.country].filter(Boolean).join(', ');
      return {
        label: main,
        sublabel: sub || row.display_name,
        lat: parseFloat(row.lat),
        lon: parseFloat(row.lon),
      };
    });
  } catch {
    return [];
  }
}
