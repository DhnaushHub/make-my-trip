import { GeoLocationState } from '../../types';
import { haversineDistanceKm } from '../../utils/format';

interface AirportHub {
  code: string;
  city: string;
  station: string;
  lat: number;
  lon: number;
}

export interface NearbyAirport {
  code: string;
  city: string;
  lat: number;
  lon: number;
  distanceKm: number;
}

const AIRPORTS: Array<Omit<NearbyAirport, 'distanceKm'>> = [
  { code: 'DEL', city: 'New Delhi', lat: 28.5562, lon: 77.1 },
  { code: 'BOM', city: 'Mumbai', lat: 19.0896, lon: 72.8656 },
  { code: 'BLR', city: 'Bengaluru', lat: 13.1986, lon: 77.7066 },
  { code: 'MAA', city: 'Chennai', lat: 12.9941, lon: 80.1709 },
  { code: 'HYD', city: 'Hyderabad', lat: 17.2403, lon: 78.4294 },
  { code: 'GOI', city: 'Goa', lat: 15.3808, lon: 73.8314 },
  { code: 'CJB', city: 'Coimbatore', lat: 11.03, lon: 77.043 },
  { code: 'IXM', city: 'Madurai', lat: 9.8345, lon: 78.0934 },
  { code: 'TRZ', city: 'Tiruchirappalli', lat: 10.7654, lon: 78.7097 },
  { code: 'SXV', city: 'Salem', lat: 11.7833, lon: 78.0656 },
  { code: 'TCR', city: 'Thoothukudi', lat: 8.7241, lon: 78.0258 },
  { code: 'JAI', city: 'Jaipur', lat: 26.8242, lon: 75.8122 },
  { code: 'LHR', city: 'London', lat: 51.47, lon: -0.4543 },
  { code: 'LIS', city: 'Lisbon', lat: 38.7742, lon: -9.1342 },
  { code: 'RAK', city: 'Marrakech', lat: 31.6069, lon: -8.0363 },
  { code: 'HND', city: 'Tokyo', lat: 35.5494, lon: 139.7798 },
  { code: 'SIN', city: 'Singapore', lat: 1.3644, lon: 103.9915 },
  { code: 'CDG', city: 'Paris', lat: 49.0097, lon: 2.5479 },
  { code: 'JFK', city: 'New York', lat: 40.6413, lon: -73.7781 },
  { code: 'CPH', city: 'Copenhagen', lat: 55.618, lon: 12.656 },
  { code: 'OSL', city: 'Oslo', lat: 60.1939, lon: 11.1004 },
  { code: 'DPS', city: 'Bali', lat: -8.7482, lon: 115.1672 },
  { code: 'KIX', city: 'Kyoto', lat: 34.4347, lon: 135.244 },
  { code: 'VCE', city: 'Venice', lat: 45.5053, lon: 12.3519 },
  { code: 'MXP', city: 'Milan', lat: 45.6301, lon: 8.7231 },
  { code: 'OPO', city: 'Porto', lat: 41.2421, lon: -8.6781 },
];

const AIRPORT_ALIASES: Record<string, string[]> = {
  'New Delhi': ['Delhi'],
  Bengaluru: ['Bangalore'],
  Mumbai: ['Bombay'],
  Chennai: ['Madras'],
  Thoothukudi: ['Tuticorin'],
};

const MAJOR_HUBS: AirportHub[] = [
  { code: 'DEL', city: 'New Delhi', station: 'New Delhi Junction (NDLS)', lat: 28.6139, lon: 77.209 },
  { code: 'BOM', city: 'Mumbai', station: 'Chhatrapati Shivaji Terminus (CSMT)', lat: 19.076, lon: 72.8777 },
  { code: 'BLR', city: 'Bengaluru', station: 'KSR Bengaluru City (SBC)', lat: 12.9716, lon: 77.5946 },
  { code: 'MAA', city: 'Chennai', station: 'Chennai Central (MAS)', lat: 13.0827, lon: 80.2707 },
  { code: 'HYD', city: 'Hyderabad', station: 'Secunderabad Junction (SC)', lat: 17.385, lon: 78.4867 },
  { code: 'CJB', city: 'Coimbatore', station: 'Coimbatore Junction (CBE)', lat: 11.0009, lon: 76.9629 },
  { code: 'IXM', city: 'Madurai', station: 'Madurai Junction (MDU)', lat: 9.9195, lon: 78.1193 },
  { code: 'TRZ', city: 'Tiruchirappalli', station: 'Tiruchirappalli Junction (TPJ)', lat: 10.805, lon: 78.6856 },
  { code: 'SA', city: 'Salem', station: 'Salem Junction (SA)', lat: 11.7833, lon: 78.0656 },
  { code: 'KRR', city: 'Karur', station: 'Karur Junction (KRR)', lat: 10.9602, lon: 78.0766 },
  { code: 'KIK', city: 'Kodaikanal', station: 'Kodaikanal Road (KQN)', lat: 10.3096, lon: 77.9965 },
  { code: 'UAM', city: 'Ooty', station: 'Udhagamandalam (UAM)', lat: 11.409, lon: 76.695 },
  { code: 'KKDI', city: 'Kanadukathan', station: 'Karaikkudi Junction (KKDI)', lat: 10.0733, lon: 78.7734 },
  { code: 'CDM', city: 'Pichavaram', station: 'Chidambaram (CDM)', lat: 11.3999, lon: 79.6914 },
  { code: 'DPJ', city: 'Hogenakkal', station: 'Dharmapuri Junction (DPJ)', lat: 12.127, lon: 78.157 },
  { code: 'GOI', city: 'Goa', station: 'Madgaon Junction (MAO)', lat: 15.2993, lon: 74.124 },
  { code: 'LHR', city: 'London', station: 'St Pancras International', lat: 51.5072, lon: -0.1276 },
  { code: 'LIS', city: 'Lisbon', station: 'Lisboa Oriente', lat: 38.7223, lon: -9.1393 },
  { code: 'HND', city: 'Tokyo', station: 'Tokyo Central (Shinkansen)', lat: 35.6762, lon: 139.6503 },
  { code: 'SIN', city: 'Singapore', station: 'Woodlands CIQ', lat: 1.3521, lon: 103.8198 },
  { code: 'CDG', city: 'Paris', station: 'Paris Gare du Nord', lat: 48.8566, lon: 2.3522 },
  { code: 'JFK', city: 'New York', station: 'Penn Station NY', lat: 40.7128, lon: -74.006 },
];

export function findNearestHub(lat: number, lon: number): AirportHub {
  let best = MAJOR_HUBS[0];
  let bestDist = Infinity;
  for (const hub of MAJOR_HUBS) {
    const dist = haversineDistanceKm(lat, lon, hub.lat, hub.lon);
    if (dist < bestDist) {
      bestDist = dist;
      best = hub;
    }
  }
  return best;
}

export function findNearbyAirport(
  lat: number,
  lon: number,
  maxDistanceKm = 100
): NearbyAirport | null {
  let nearest: NearbyAirport | null = null;
  for (const airport of AIRPORTS) {
    const distanceKm = haversineDistanceKm(lat, lon, airport.lat, airport.lon);
    if (!nearest || distanceKm < nearest.distanceKm) {
      nearest = { ...airport, distanceKm };
    }
  }
  return nearest && nearest.distanceKm <= maxDistanceKm ? nearest : null;
}

export function findKnownAirport(place: string): NearbyAirport | null {
  const query = place.trim().toLocaleLowerCase();
  if (!query) return null;
  const airport = AIRPORTS.find((candidate) =>
    [candidate.city, ...(AIRPORT_ALIASES[candidate.city] || [])].some((name) =>
      query.includes(name.toLocaleLowerCase())
    )
  );
  return airport ? { ...airport, distanceKm: 0 } : null;
}

export function detectBrowserLocation(): Promise<GeoLocationState> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Geolocation is not supported by this browser.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        const nearest = findNearestHub(lat, lon);
        const nearestAirport = findNearbyAirport(lat, lon, Infinity);

        try {
          const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=10`;
          const res = await fetch(url, {
            headers: { Accept: 'application/json' },
          });
          if (res.ok) {
            const data = await res.json();
            const addr = data?.address || {};
            const city =
              addr.city ||
              addr.town ||
              addr.village ||
              addr.state_district ||
              addr.county ||
              nearest.city;
            const state = addr.state || '';
            const country = addr.country || '';
            const displayLabel = [city, country].filter(Boolean).join(', ');
            resolve({
              lat,
              lon,
              city,
              state,
              country,
              displayLabel: displayLabel || nearest.city,
              nearestAirportCode: nearestAirport?.code || nearest.code,
              nearestStation: nearest.station,
              timestamp: Date.now(),
            });
            return;
          }
        } catch {
          // Fallback to nearest hub if reverse geocode fails
        }

        resolve({
          lat,
          lon,
          city: nearest.city,
          country: 'Detected Region',
          displayLabel: `${nearest.city} (${lat.toFixed(2)}, ${lon.toFixed(2)})`,
          nearestAirportCode: nearestAirport?.code || nearest.code,
          nearestStation: nearest.station,
          timestamp: Date.now(),
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('Location permission denied. Enable location access to auto-detect nearby hubs.'));
        } else if (err.code === err.TIMEOUT) {
          reject(new Error('Location lookup timed out. Please try again.'));
        } else {
          reject(new Error('Unable to determine current location right now.'));
        }
      },
      { enableHighAccuracy: false, timeout: 9000, maximumAge: 60000 }
    );
  });
}
