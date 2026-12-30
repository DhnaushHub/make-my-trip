// JavaScript utility module for Google Search & Coordinate math helpers
// Demonstrates mixed TypeScript + JavaScript architecture as requested

/**
 * Convert latitude and longitude to 3D Cartesian coordinates on a sphere of radius R.
 * @param {number} lat
 * @param {number} lon
 * @param {number} radius
 * @returns {{ x: number, y: number, z: number }}
 */
export function latLonToVector3Coords(lat, lon, radius = 1) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return {
    x: -(radius * Math.sin(phi) * Math.cos(theta)),
    y: radius * Math.cos(phi),
    z: radius * Math.sin(phi) * Math.sin(theta),
  };
}

/**
 * Build Google Search, Google Maps, and Google Flights URLs for a place or route.
 * @param {string} place
 * @param {string} [origin]
 * @param {'flight'|'hotel'|'train'|'bus'|'cab'|'holiday'|'place'} [mode]
 */
export function buildGoogleTravelLinks(place, origin = '', mode = 'place') {
  const cleanPlace = encodeURIComponent(String(place || '').trim());
  const cleanOrigin = encodeURIComponent(String(origin || '').trim());

  const queryByMode = {
    flight: cleanOrigin
      ? `flights from ${origin} to ${place}`
      : `flights to ${place}`,
    hotel: `best boutique hotels in ${place}`,
    train: cleanOrigin
      ? `trains from ${origin} to ${place} live status`
      : `railway stations in ${place}`,
    bus: cleanOrigin
      ? `buses from ${origin} to ${place}`
      : `bus terminal in ${place}`,
    cab: `airport cab taxi in ${place}`,
    holiday: `${place} travel guide places to visit`,
    place: `${place} tourism attractions weather`,
  };

  const q = encodeURIComponent(queryByMode[mode] || queryByMode.place);
  return {
    googleSearchUrl: `https://www.google.com/search?q=${q}`,
    googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${cleanPlace}`,
    googleFlightsUrl: cleanOrigin
      ? `https://www.google.com/travel/flights?q=Flights%20to%20${cleanPlace}%20from%20${cleanOrigin}`
      : `https://www.google.com/travel/flights?q=Flights%20to%20${cleanPlace}`,
    googleHotelsUrl: `https://www.google.com/travel/hotels/${cleanPlace}`,
  };
}

/**
 * Extract readable CSRF cookie from document.cookie.
 * @param {string} name
 * @returns {string | null}
 */
export function readCookieValue(name = 'XSRF-TOKEN') {
  if (typeof document === 'undefined') return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}
