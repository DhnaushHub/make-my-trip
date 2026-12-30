import { apiRequest } from '../mock-api/apiClient';

export interface NearbyItem {
  kind: 'DESTINATION' | 'HOTEL' | 'RESTAURANT' | string;
  id: string;
  name: string;
  category?: string;
  lat: number;
  lon: number;
  distanceKm: number;
  coordinateSource?: string;
  dataSource?: string;
  subtitle?: string;
  [key: string]: unknown;
}

export interface NearbyLocationsResponse {
  centerLat: number;
  centerLon: number;
  radiusKm: number;
  category: string;
  items: NearbyItem[];
}

export interface MapsConfig {
  googleMaps?: { serverConfigured?: boolean; browserConfigured?: boolean; interactiveMap?: string };
  note?: string;
}

export interface RouteDistanceResponse {
  available: boolean;
  mode: string;
  distanceKm?: number;
  distanceText?: string;
  durationMinutes?: number;
  durationText?: string;
  straightLineKm?: number;
  distanceType?: string;
  provider?: string;
  message?: string;
}

export interface ReverseGeocodeResponse {
  available?: boolean;
  formattedAddress?: string;
  placeName?: string;
  message?: string;
  [key: string]: unknown;
}

export interface MapDestination {
  id: string;
  name: string;
  state?: string;
  district?: string;
  category?: string;
  latitude: number;
  longitude: number;
  description?: string;
  bestSeason?: string;
  popularAttractions?: string[];
  nearbyHub?: string;
  verified?: boolean;
  popular?: boolean;
}

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);

export const locationApi = {
  async nearby(lat: number, lon: number, radiusKm = 50, category = 'all', limit = 60) {
    const params = new URLSearchParams({
      lat: String(lat), lon: String(lon), radiusKm: String(radiusKm),
      category, limit: String(limit),
    });
    return apiRequest<NearbyLocationsResponse>(`/api/locations/nearby?${params}`);
  },

  async mapsConfig() {
    return apiRequest<MapsConfig>('/api/maps/config');
  },

  async reverseGeocode(lat: number, lon: number) {
    const params = new URLSearchParams({ lat: String(lat), lon: String(lon) });
    try {
      return await apiRequest<ReverseGeocodeResponse>(`/api/maps/reverse-geocode?${params}`);
    } catch {
      return { available: false, message: 'Reverse geocoding unavailable.' } as ReverseGeocodeResponse;
    }
  },

  async routeDistance(oLat: number, oLon: number, dLat: number, dLon: number, mode = 'driving') {
    return apiRequest<RouteDistanceResponse>('/api/maps/distance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        originLat: oLat, originLon: oLon,
        destinationLat: dLat, destinationLon: dLon, mode,
      }),
    });
  },

  async mapDestinations(): Promise<MapDestination[]> {
    const data = await apiRequest<unknown>('/api/tourism/destinations');
    const list = Array.isArray(data)
      ? data
      : ((data as { content?: unknown[]; items?: unknown[] })?.content
        ?? (data as { items?: unknown[] })?.items ?? []);
    return (list as Record<string, unknown>[])
      .map((d) => ({
        id: String(d.id ?? ''),
        name: String(d.name ?? 'Unnamed destination'),
        state: d.state as string | undefined,
        district: d.district as string | undefined,
        category: d.category as string | undefined,
        latitude: num(d.latitude) ?? NaN,
        longitude: num(d.longitude) ?? NaN,
        description: d.description as string | undefined,
        bestSeason: d.bestSeason as string | undefined,
        popularAttractions: Array.isArray(d.popularAttractions) ? d.popularAttractions as string[] : undefined,
        nearbyHub: d.nearbyHub as string | undefined,
        verified: Boolean(d.verified),
        popular: Boolean(d.popular),
      }))
      .filter((d) => d.id && Number.isFinite(d.latitude) && Number.isFinite(d.longitude)
        && Math.abs(d.latitude) <= 90 && Math.abs(d.longitude) <= 180
        && !(d.latitude === 0 && d.longitude === 0));
  },
};
