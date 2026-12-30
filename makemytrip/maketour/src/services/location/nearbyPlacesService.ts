import { haversineDistanceKm } from '../../utils/format';
import { resolvePlaceAndImage } from '../search/googlePlaceSearch';

export type NearbyCategory = 'all' | 'heritage' | 'nature' | 'transit' | 'stays';

export interface NearbyPlace {
  id: string;
  name: string;
  category: Exclude<NearbyCategory, 'all'>;
  typeLabel: string;
  distanceKm: number;
  lat: number;
  lon: number;
  imageUrl?: string;
  googleMapsUrl: string;
}

/**
 * Fetch real nearby landmarks, parks, transit stations, and stays around a user's
 * native/current geolocation using OpenStreetMap Nominatim + Overpass + Wikipedia imagery.
 */
export async function fetchNearbyPlaces(
  lat: number,
  lon: number,
  cityLabel: string,
  category: NearbyCategory = 'all'
): Promise<NearbyPlace[]> {
  const radiusMeters = 25000;
  const query = `
    [out:json][timeout:12];
    (
      node["tourism"~"attraction|museum|viewpoint|hotel"](around:${radiusMeters},${lat},${lon});
      node["natural"~"beach|peak|waterfall"](around:${radiusMeters},${lat},${lon});
      node["leisure"="park"](around:${radiusMeters},${lat},${lon});
      node["railway"="station"](around:${radiusMeters},${lat},${lon});
    );
    out body 18;
  `;

  try {
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      body: `data=${encodeURIComponent(query)}`,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });

    if (res.ok) {
      const json = await res.json();
      const elements: Array<{
        id: number;
        lat: number;
        lon: number;
        tags?: Record<string, string>;
      }> = json?.elements || [];

      const mapped = elements
        .filter((el) => el.tags?.name)
        .map((el) => {
          const tags = el.tags || {};
          const cat: Exclude<NearbyCategory, 'all'> =
            tags.railway === 'station'
              ? 'transit'
              : tags.tourism === 'hotel'
              ? 'stays'
              : tags.natural || tags.leisure === 'park'
              ? 'nature'
              : 'heritage';
          const typeLabel =
            tags.tourism || tags.natural || tags.leisure || tags.railway || 'landmark';
          return {
            id: `osm-${el.id}`,
            name: tags.name!,
            category: cat,
            typeLabel: typeLabel.replace(/_/g, ' '),
            distanceKm: Math.max(1, haversineDistanceKm(lat, lon, el.lat, el.lon)),
            lat: el.lat,
            lon: el.lon,
            googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${el.lat},${el.lon}`,
          };
        })
        .filter((item) => category === 'all' || item.category === category)
        .sort((a, b) => a.distanceKm - b.distanceKm)
        .slice(0, 6);

      if (mapped.length > 0) {
        const enriched = await Promise.all(
          mapped.map(async (item) => {
            const place = await resolvePlaceAndImage(`${item.name} ${cityLabel}`, cityLabel, 'place');
            return { ...item, imageUrl: place?.imageUrl };
          })
        );
        return enriched;
      }
    }
  } catch {
    // fallback to curated nearby queries via Nominatim/Wikipedia
  }

  // Fallback: query Wikipedia geosearch for real nearby articles + photos!
  try {
    const geoRes = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=geosearch&gscoord=${lat}|${lon}&gsradius=10000&gslimit=8&format=json&origin=*`
    );
    if (geoRes.ok) {
      const geoData = await geoRes.json();
      const hits: Array<{ pageid: number; title: string; lat: number; lon: number; dist: number }> =
        geoData?.query?.geosearch || [];
      const items = await Promise.all(
        hits.slice(0, 6).map(async (h, idx) => {
          const resolved = await resolvePlaceAndImage(h.title, cityLabel, 'place');
          const cat: Exclude<NearbyCategory, 'all'> =
            idx % 3 === 0 ? 'heritage' : idx % 3 === 1 ? 'nature' : 'stays';
          return {
            id: `wiki-${h.pageid}`,
            name: h.title,
            category: cat,
            typeLabel: 'Local landmark',
            distanceKm: Math.max(1, Math.round(h.dist / 1000)),
            lat: h.lat,
            lon: h.lon,
            imageUrl: resolved?.imageUrl,
            googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(h.title)}`,
          };
        })
      );
      return items.filter((i) => category === 'all' || i.category === category);
    }
  } catch {
    // ignore
  }

  return [];
}
