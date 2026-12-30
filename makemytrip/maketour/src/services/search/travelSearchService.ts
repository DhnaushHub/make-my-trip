import {
  AlternativeModeHint,
  Bus,
  CabListing,
  CatalogSearchQuery,
  DestinationSuggestion,
  Flight,
  Hotel,
  NearbyServicesResponse,
  Restaurant,
  ResolvedPlace,
  Train,
  TravelSearchStatus,
  TravelSearchResponse,
} from '../../types';
import { apiRequest, ApiRequestError } from '../mock-api/apiClient';
import { resolvePlaceAndImage } from './googlePlaceSearch';
import { saveSearchHistoryItem } from './travelPreferences';
import {
  searchDemoBuses,
  searchDemoCabs,
  searchDemoFlights,
  searchDemoHotels,
  searchDemoRestaurants,
  searchDemoTrains,
} from './demoTravelCatalog';

type SearchOutcome<T> = Pick<TravelSearchResponse<T>, 'items' | 'status' | 'message' | 'provider' | 'alternatives' | 'total'>;

export function resolveSearchFailure(error: unknown): { status: TravelSearchStatus; message: string } {
  if (error instanceof ApiRequestError && error.status === 429) {
    return { status: 'RATE_LIMITED', message: error.message };
  }
  if (error instanceof ApiRequestError && error.status === 503) {
    return { status: 'DATABASE_UNAVAILABLE', message: error.message };
  }
  return {
    status: 'SERVICE_UNAVAILABLE',
    message: error instanceof Error ? error.message : '',
  };
}

function appendFilters(query: URLSearchParams, filters?: CatalogSearchQuery) {
  if (!filters) return;
  if (filters.minPrice != null) query.set('minPrice', String(filters.minPrice));
  if (filters.maxPrice != null) query.set('maxPrice', String(filters.maxPrice));
  if (filters.sort) query.set('sort', filters.sort);
  if (filters.travelClass) query.set('travelClass', filters.travelClass);
  if (filters.busType) query.set('busType', filters.busType);
  if (filters.vehicleCategory) query.set('vehicleCategory', filters.vehicleCategory);
  if (filters.cuisine) query.set('cuisine', filters.cuisine);
  if (filters.minRating != null) query.set('minRating', String(filters.minRating));
  if (filters.amenities) query.set('amenities', filters.amenities);
  if (filters.rooms != null) query.set('rooms', String(filters.rooms));
}

async function fetchBackendSearch<T>(endpoint: string): Promise<TravelSearchResponse<T>> {
  return apiRequest<TravelSearchResponse<T>>(endpoint, { timeoutMs: 6000, retries: 0 });
}

const localDemoProvider = {
  configured: false,
  available: false,
  provider: 'LOCAL_DEMO',
  message: 'Showing generated SAMPLE / DEMO options to complete the local catalog. These are illustrative, not live inventory.',
};

async function fetchSearchWithDemo<T extends { id: string }>(endpoint: string, demoItems: T[]): Promise<TravelSearchResponse<T>> {
  let response: TravelSearchResponse<T> | null = null;
  try {
    response = await fetchBackendSearch<T>(endpoint);
  } catch (error) {
    if (
      error instanceof ApiRequestError &&
      error.status !== 0 &&
      error.status !== 408 &&
      error.status !== 404 &&
      error.status < 500
    ) {
      throw error;
    }
  }

  if (response && ['INVALID_ROUTE', 'INVALID_TRAVEL_DATE'].includes(response.status)) return response;
  if (response && response.items.length >= 30) return response;

  const alreadyListed = new Set((response?.items || []).map((item) => item.id));
  const additionalItems = demoItems
    .filter((item) => !alreadyListed.has(item.id))
    .slice(0, Math.max(0, 30 - (response?.items.length || 0)));
  const items = [...(response?.items || []), ...additionalItems];

  return {
    status: items.length > 0 ? 'RESULTS' : 'NO_RESULTS',
    items,
    message: localDemoProvider.message,
    provider: localDemoProvider,
    page: 0,
    size: items.length,
    total: items.length,
    alternatives: response?.alternatives || [],
  };
}

async function recordSearchHistory(search: {
  category: string;
  source?: string;
  destination: string;
  travelDate?: string;
  passengers?: number;
  filters?: Record<string, string>;
}, persistToServer = true): Promise<void> {
  saveSearchHistoryItem({
    from: search.source || '',
    to: search.destination,
    mode: search.category.toLowerCase(),
    date: search.travelDate || '',
    checkout: search.filters?.checkOut,
  });
  if (!persistToServer) return;
  try {
    await apiRequest('/api/search-history', {
      method: 'POST',
      body: JSON.stringify(search),
    });
  } catch (error) {
    if (error instanceof ApiRequestError && (error.status === 401 || error.status === 403)) {
      return;
    }
    console.warn('Search results loaded, but search history could not be saved.');
  }
}

export async function suggestDestinations(query: string): Promise<DestinationSuggestion[]> {
  if (query.trim().length < 2) return [];
  try {
    const params = new URLSearchParams({ q: query.trim(), limit: '8' });
    return await apiRequest<DestinationSuggestion[]>(`/api/destinations/suggest?${params}`);
  } catch {
    return [];
  }
}

export async function fetchNearbyServices(location: string): Promise<NearbyServicesResponse | null> {
  if (!location.trim()) return null;
  try {
    return await apiRequest<NearbyServicesResponse>(
      `/api/destinations/nearby-services?location=${encodeURIComponent(location.trim())}`
    );
  } catch {
    return null;
  }
}

export async function fetchAccountSearchHistory(): Promise<Array<{
  id?: string;
  category: string;
  source?: string;
  destination: string;
  travelDate?: string;
  passengers?: number;
}>> {
  try {
    return await apiRequest('/api/search-history?size=25');
  } catch {
    return [];
  }
}

export async function searchFlightsLive(
  from: string,
  to: string,
  travelDate?: string,
  passengers = 1,
  filters?: CatalogSearchQuery,
  returnDate?: string
): Promise<SearchOutcome<Flight> & { originPlace: ResolvedPlace | null; destPlace: ResolvedPlace | null }> {
  const query = new URLSearchParams({
    from,
    to,
    travelDate: travelDate || '',
    returnDate: returnDate || '',
    passengers: String(passengers),
    page: '0',
    size: '50',
  });
  appendFilters(query, filters);
  const result = await fetchSearchWithDemo<Flight>(`/api/flights/search?${query}`, searchDemoFlights(from, to, travelDate || '', filters));
  const isLocalDemo = result.provider?.provider === 'LOCAL_DEMO';
  const [originPlace, destPlace] = isLocalDemo
    ? [null, null]
    : await Promise.all([
        from ? resolvePlaceAndImage(from, '', 'flight').catch(() => null) : Promise.resolve(null),
        to ? resolvePlaceAndImage(to, from, 'flight').catch(() => null) : Promise.resolve(null),
      ]);
  await recordSearchHistory({ category: 'FLIGHT', source: from, destination: to, travelDate, passengers }, !isLocalDemo);
  return {
    items: result.items.map((flight) => ({
      ...flight,
      imageUrl: destPlace?.imageUrl,
      coordsFrom: originPlace ? [originPlace.lat, originPlace.lon] : flight.coordsFrom,
      coordsTo: destPlace ? [destPlace.lat, destPlace.lon] : flight.coordsTo,
    })),
    originPlace,
    destPlace,
    status: result.status,
    message: result.message,
    provider: result.provider,
    alternatives: result.alternatives || [],
    total: result.total,
  };
}

export async function searchHotelsLive(
  city: string,
  checkIn?: string,
  checkOut?: string,
  guests = 2,
  filters?: CatalogSearchQuery
): Promise<SearchOutcome<Hotel> & { place: ResolvedPlace | null; nearby: NearbyServicesResponse | null }> {
  const query = new URLSearchParams({
    location: city,
    checkIn: checkIn || '',
    checkOut: checkOut || '',
    guests: String(guests),
    page: '0',
    size: '50',
  });
  appendFilters(query, filters);
  const result = await fetchSearchWithDemo<Hotel>(`/api/hotels/search?${query}`, searchDemoHotels(city, checkIn || '', checkOut || '', filters));
  const isLocalDemo = result.provider?.provider === 'LOCAL_DEMO';
  const [place, nearby] = isLocalDemo
    ? [null, null]
    : await Promise.all([
        city ? resolvePlaceAndImage(city, '', 'hotel').catch(() => null) : Promise.resolve(null),
        fetchNearbyServices(city),
      ]);
  await recordSearchHistory({
    category: 'HOTEL',
    destination: city,
    travelDate: checkIn,
    passengers: guests,
    filters: { ...(checkOut ? { checkOut } : {}), guests: String(guests) },
  }, !isLocalDemo);
  return {
    items: result.items.map((hotel) => ({
      ...hotel,
      imageUrl: place?.imageUrl || hotel.imageUrl,
      summary: place?.summary,
    })),
    place,
    nearby,
    status: result.status,
    message: result.message,
    provider: result.provider,
    alternatives: result.alternatives || [],
    total: result.total,
  };
}

export async function searchTrainsLive(
  from: string,
  to: string,
  travelDate?: string,
  passengers = 1,
  filters?: CatalogSearchQuery
): Promise<SearchOutcome<Train> & { originPlace: ResolvedPlace | null; destPlace: ResolvedPlace | null }> {
  const query = new URLSearchParams({
    source: from,
    destination: to,
    travelDate: travelDate || '',
    passengers: String(passengers),
    page: '0',
    size: '50',
  });
  appendFilters(query, filters);
  const result = await fetchSearchWithDemo<Train>(`/api/trains/search?${query}`, searchDemoTrains(from, to, travelDate || '', filters));
  const isLocalDemo = result.provider?.provider === 'LOCAL_DEMO';
  const [originPlace, destPlace] = isLocalDemo
    ? [null, null]
    : await Promise.all([
        from ? resolvePlaceAndImage(from, '', 'train').catch(() => null) : Promise.resolve(null),
        to ? resolvePlaceAndImage(to, from, 'train').catch(() => null) : Promise.resolve(null),
      ]);
  await recordSearchHistory({ category: 'TRAIN', source: from, destination: to, travelDate, passengers }, !isLocalDemo);
  return {
    items: result.items.map((train) => ({ ...train, imageUrl: destPlace?.imageUrl })),
    originPlace,
    destPlace,
    status: result.status,
    message: result.message,
    provider: result.provider,
    alternatives: result.alternatives || [],
    total: result.total,
  };
}

export async function searchBusesLive(
  from: string,
  to: string,
  travelDate?: string,
  passengers = 1,
  filters?: CatalogSearchQuery
): Promise<SearchOutcome<Bus> & { originPlace: ResolvedPlace | null; destPlace: ResolvedPlace | null }> {
  const query = new URLSearchParams({
    source: from,
    destination: to,
    travelDate: travelDate || '',
    passengers: String(passengers),
    page: '0',
    size: '50',
  });
  appendFilters(query, filters);
  const result = await fetchSearchWithDemo<Bus>(`/api/buses/search?${query}`, searchDemoBuses(from, to, travelDate || '', filters));
  const isLocalDemo = result.provider?.provider === 'LOCAL_DEMO';
  const [originPlace, destPlace] = isLocalDemo
    ? [null, null]
    : await Promise.all([
        from ? resolvePlaceAndImage(from, '', 'bus').catch(() => null) : Promise.resolve(null),
        to ? resolvePlaceAndImage(to, from, 'bus').catch(() => null) : Promise.resolve(null),
      ]);
  await recordSearchHistory({ category: 'BUS', source: from, destination: to, travelDate, passengers }, !isLocalDemo);
  return {
    items: result.items.map((bus) => ({ ...bus, imageUrl: destPlace?.imageUrl })),
    originPlace,
    destPlace,
    status: result.status,
    message: result.message,
    provider: result.provider,
    alternatives: result.alternatives || [],
    total: result.total,
  };
}

export async function searchCabsLive(
  from: string,
  to: string,
  travelDate?: string,
  passengers = 1,
  filters?: CatalogSearchQuery
): Promise<SearchOutcome<CabListing> & { originPlace: ResolvedPlace | null; destPlace: ResolvedPlace | null }> {
  const query = new URLSearchParams({
    source: from,
    destination: to,
    travelDate: travelDate || '',
    passengers: String(passengers),
    page: '0',
    size: '50',
  });
  appendFilters(query, filters);
  const result = await fetchSearchWithDemo<CabListing>(`/api/cabs/search?${query}`, searchDemoCabs(from, to, travelDate || '', filters));
  const isLocalDemo = result.provider?.provider === 'LOCAL_DEMO';
  const [originPlace, destPlace] = isLocalDemo
    ? [null, null]
    : await Promise.all([
        from ? resolvePlaceAndImage(from, '', 'cab').catch(() => null) : Promise.resolve(null),
        to ? resolvePlaceAndImage(to, from, 'cab').catch(() => null) : Promise.resolve(null),
      ]);
  await recordSearchHistory({ category: 'CAB', source: from, destination: to, travelDate, passengers }, !isLocalDemo);
  return {
    items: result.items,
    originPlace,
    destPlace,
    status: result.status,
    message: result.message,
    provider: result.provider,
    alternatives: result.alternatives || [],
    total: result.total,
  };
}

export async function searchRestaurantsLive(
  location: string,
  cuisine = '',
  reservationDate?: string,
  guests = 2,
  filters?: CatalogSearchQuery
): Promise<SearchOutcome<Restaurant> & { nearby: NearbyServicesResponse | null }> {
  const query = new URLSearchParams({
    location,
    cuisine,
    reservationDate: reservationDate || '',
    guests: String(guests),
    page: '0',
    size: '50',
  });
  appendFilters(query, { ...filters, cuisine: cuisine || filters?.cuisine });
  const result = await fetchSearchWithDemo<Restaurant>(`/api/restaurants/search?${query}`, searchDemoRestaurants(location, cuisine, filters));
  const isLocalDemo = result.provider?.provider === 'LOCAL_DEMO';
  const nearby = isLocalDemo ? null : await fetchNearbyServices(location);
  await recordSearchHistory({
    category: 'RESTAURANT',
    destination: location,
    travelDate: reservationDate,
    passengers: guests,
    filters: cuisine ? { cuisine } : undefined,
  }, !isLocalDemo);
  return {
    items: result.items,
    nearby,
    status: result.status,
    message: result.message,
    provider: result.provider,
    alternatives: result.alternatives || [],
    total: result.total,
  };
}

export function alternativeQuery(from: string, to: string, date: string, travellers: number): string {
  const params = new URLSearchParams({ from, to, city: to, date, travellers: String(travellers) });
  return params.toString();
}

export type { AlternativeModeHint };
