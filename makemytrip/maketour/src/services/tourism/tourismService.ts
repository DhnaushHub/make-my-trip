import { apiRequest } from '../mock-api/apiClient';
import { Booking, NearbyServicesResponse, User, Flight, Train, Bus, Cab, Hotel, Restaurant, TourismDestination } from '../../types';

export interface DestinationReviewItem {
  id: string;
  destinationId: string;
  userId?: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface TourismDirectoryResponse {
  items: TourismDestination[];
  total: number;
  page: number;
  size: number;
}

export interface DestinationDetailsResponse {
  destination: TourismDestination;
  nearbyServices?: NearbyServicesResponse;
  reviews: DestinationReviewItem[];
}

export interface TourismStateInfo {
  state: string;
  districtCount: number;
  destinationCount: number;
  districts: string[];
}

export interface PersonalizedRecommendationItem {
  destination: TourismDestination;
  distanceKm: number;
  score: number;
}

export interface PersonalizedRecommendationsResponse {
  centerLat: number;
  centerLon: number;
  state: string;
  district: string;
  items: PersonalizedRecommendationItem[];
}

export async function fetchTourismDestinations(params: {
  state?: string;
  district?: string;
  category?: string;
  q?: string;
  page?: number;
  size?: number;
}): Promise<TourismDirectoryResponse> {
  const qs = new URLSearchParams();
  if (params.state) qs.set('state', params.state);
  if (params.district) qs.set('district', params.district);
  if (params.category) qs.set('category', params.category);
  if (params.q) qs.set('q', params.q);
  qs.set('page', String(params.page ?? 0));
  qs.set('size', String(params.size ?? 60));
  return apiRequest<TourismDirectoryResponse>(`/api/tourism/destinations?${qs.toString()}`);
}

export async function fetchDestinationDetails(id: string): Promise<DestinationDetailsResponse> {
  return apiRequest<DestinationDetailsResponse>(`/api/tourism/destinations/${encodeURIComponent(id)}`);
}

export async function fetchTourismStates(): Promise<TourismStateInfo[]> {
  return apiRequest<TourismStateInfo[]>('/api/tourism/states');
}

export async function fetchTourismDistricts(state: string): Promise<string[]> {
  return apiRequest<string[]>(`/api/tourism/districts?state=${encodeURIComponent(state)}`);
}

export async function fetchPersonalizedRecommendations(params: {
  lat?: number | null;
  lon?: number | null;
  state?: string;
  district?: string;
  preference?: string;
  limit?: number;
}): Promise<PersonalizedRecommendationsResponse> {
  const qs = new URLSearchParams();
  if (params.lat != null && params.lon != null) {
    qs.set('lat', String(params.lat));
    qs.set('lon', String(params.lon));
  }
  if (params.state) qs.set('state', params.state);
  if (params.district) qs.set('district', params.district);
  if (params.preference) qs.set('preference', params.preference);
  qs.set('limit', String(params.limit ?? 12));
  return apiRequest<PersonalizedRecommendationsResponse>(`/api/tourism/recommendations?${qs.toString()}`);
}

export async function postDestinationReview(
  destinationId: string,
  rating: number,
  comment: string
): Promise<DestinationReviewItem> {
  return apiRequest<DestinationReviewItem>(`/api/tourism/destinations/${encodeURIComponent(destinationId)}/reviews`, {
    method: 'POST',
    body: JSON.stringify({ rating, comment }),
  });
}

// Admin API helpers (routed via /api/admin/** to avoid colliding with SPA /admin route)
export interface AdminStats {
  users: number;
  bookings: number;
  destinations: number;
  flights: number;
  trains: number;
  buses: number;
  cabs: number;
  hotels: number;
  restaurants: number;
  bookingsByStatus?: Record<string, number>;
  bookingsByType?: Record<string, number>;
  totalDemoVolumeInr?: number;
  importStats?: Record<string, number>;
  pendingBookings?: number;
  confirmedBookings?: number;
  cancelledBookings?: number;
}

export interface AdminErrorLogItem {
  id: string;
  endpoint?: string;
  method?: string;
  statusCode?: number;
  message?: string;
  userId?: string;
  createdAt?: string;
}

export interface AdminUserListItem {
  id: string;
  name: string;
  email: string;
  countryCode: string;
  phone: string;
  country?: string;
  state?: string;
  district?: string;
  role: string;
  emailVerified: boolean;
  mobileVerified: boolean;
  createdAt: string;
  updatedAt: string;
  bookingCount: number;
  active: boolean;
}

export interface AdminBookingListItem {
  id: string;
  bookingReference?: string;
  userId: string;
  bookingType: string;
  origin?: string;
  destination: string;
  travelDate?: string;
  checkOutDate?: string;
  passengers: number;
  price: number;
  status: string;
  paymentStatus: string;
  leadPassengerName?: string;
  travelClass?: string;
  createdAt: string;
  updatedAt: string;
  dataSource: string;
}

export interface AdminAuditLogItem {
  id: string;
  adminUserId: string;
  adminUserEmail: string;
  actionType: string;
  entityType: string;
  entityId: string;
  entityName?: string;
  changeSummary?: string;
  actionResult: string;
  timestamp: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  currentPage: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
}

export interface PricingConfiguration {
  id: string;
  serviceType: string;
  active: boolean;
  taxPercentage?: number;
  taxCode?: string;
  taxLabel?: string;
  fixedCharge?: number;
  fixedCode?: string;
  fixedLabel?: string;
  cancellationPercentage?: number;
  metadata?: Record<string, string>;
  createdAt?: string;
  updatedAt?: string;
  effectiveFrom?: string;
  effectiveUntil?: string;
}

export async function fetchAdminStats(): Promise<AdminStats> {
  return apiRequest<AdminStats>('/api/admin/stats');
}

export async function fetchAdminUsersList(params?: {
  page?: number;
  size?: number;
  search?: string;
  sortBy?: string;
  sortDirection?: string;
}): Promise<PaginatedResponse<AdminUserListItem>> {
  const qs = new URLSearchParams();
  if (params?.page !== undefined) qs.set('page', params.page.toString());
  if (params?.size !== undefined) qs.set('size', params.size.toString());
  if (params?.search) qs.set('search', params.search);
  if (params?.sortBy) qs.set('sortBy', params.sortBy);
  if (params?.sortDirection) qs.set('sortDirection', params.sortDirection);
  const query = qs.toString();
  return apiRequest<PaginatedResponse<AdminUserListItem>>(`/api/admin/users${query ? `?${query}` : ''}`);
}

export async function updateAdminUserRole(userId: string, role: 'USER' | 'ADMIN'): Promise<User> {
  return apiRequest<User>(`/api/admin/users/${encodeURIComponent(userId)}/role`, {
    method: 'PUT',
    body: JSON.stringify({ role }),
  });
}

export async function deactivateAdminUser(userId: string): Promise<User> {
  return apiRequest<User>(`/api/admin/users/${encodeURIComponent(userId)}/deactivate`, {
    method: 'PUT',
  });
}

export async function reactivateAdminUser(userId: string): Promise<User> {
  return apiRequest<User>(`/api/admin/users/${encodeURIComponent(userId)}/reactivate`, {
    method: 'PUT',
  });
}

export async function fetchAdminAllBookings(params?: {
  page?: number;
  size?: number;
  status?: string;
  type?: string;
  sortBy?: string;
  sortDirection?: string;
}): Promise<PaginatedResponse<AdminBookingListItem>> {
  const qs = new URLSearchParams();
  if (params?.page !== undefined) qs.set('page', params.page.toString());
  if (params?.size !== undefined) qs.set('size', params.size.toString());
  if (params?.status) qs.set('status', params.status);
  if (params?.type) qs.set('type', params.type);
  if (params?.sortBy) qs.set('sortBy', params.sortBy);
  if (params?.sortDirection) qs.set('sortDirection', params.sortDirection);
  const query = qs.toString();
  return apiRequest<PaginatedResponse<AdminBookingListItem>>(`/api/admin/bookings${query ? `?${query}` : ''}`);
}

export async function updateAdminBookingStatus(bookingId: string, status: string): Promise<Booking> {
  return apiRequest<Booking>(`/api/admin/bookings/${encodeURIComponent(bookingId)}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  });
}

export async function triggerAdminDatasetImport(): Promise<{ extraAdded: number; datasetImportStats: Record<string, number> }> {
  return apiRequest('/api/admin/tourism/import', { method: 'POST' });
}

export async function broadcastAdminNotification(title: string, message: string, type = 'INFO'): Promise<{ sentCount: number }> {
  return apiRequest<{ sentCount: number }>('/api/admin/notifications/broadcast', {
    method: 'POST',
    body: JSON.stringify({ title, message, type }),
  });
}

export async function fetchAdminErrorLogs(): Promise<AdminErrorLogItem[]> {
  return apiRequest<AdminErrorLogItem[]>('/api/admin/error-logs');
}

export async function fetchAdminProviderStatuses(): Promise<Record<string, { mode: string; providerName?: string; configured?: boolean }>> {
  return apiRequest('/api/admin/providers');
}

export async function fetchAdminAuditLogs(params?: {
  page?: number;
  size?: number;
  sortBy?: string;
  sortDirection?: string;
}): Promise<PaginatedResponse<AdminAuditLogItem>> {
  const qs = new URLSearchParams();
  if (params?.page !== undefined) qs.set('page', params.page.toString());
  if (params?.size !== undefined) qs.set('size', params.size.toString());
  if (params?.sortBy) qs.set('sortBy', params.sortBy);
  if (params?.sortDirection) qs.set('sortDirection', params.sortDirection);
  const query = qs.toString();
  return apiRequest<PaginatedResponse<AdminAuditLogItem>>(`/api/admin/audit-logs${query ? `?${query}` : ''}`);
}

export async function fetchAdminMyAuditLogs(): Promise<AdminAuditLogItem[]> {
  return apiRequest<AdminAuditLogItem[]>('/api/admin/audit-logs/my');
}

// Destination management
export async function fetchAdminDestinations(params?: {
  state?: string;
  district?: string;
  category?: string;
  q?: string;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDirection?: string;
}): Promise<PaginatedResponse<TourismDestination>> {
  const qs = new URLSearchParams();
  if (params?.state) qs.set('state', params.state);
  if (params?.district) qs.set('district', params.district);
  if (params?.category) qs.set('category', params.category);
  if (params?.q) qs.set('search', params.q);
  if (params?.page !== undefined) qs.set('page', params.page.toString());
  if (params?.size !== undefined) qs.set('size', params.size.toString());
  if (params?.sortBy) qs.set('sortBy', params.sortBy);
  if (params?.sortDirection) qs.set('sortDirection', params.sortDirection);
  const query = qs.toString();
  return apiRequest<PaginatedResponse<TourismDestination>>(`/api/admin/destinations${query ? '?' + query : ''}`);
}

export async function createAdminDestination(destination: Partial<TourismDestination>): Promise<TourismDestination> {
  return apiRequest<TourismDestination>('/api/admin/destinations', {
    method: 'POST',
    body: JSON.stringify(destination),
  });
}

export async function updateAdminDestination(id: string, destination: Partial<TourismDestination>): Promise<TourismDestination> {
  return apiRequest<TourismDestination>(`/api/admin/destinations/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(destination),
  });
}

export async function deleteAdminDestination(id: string): Promise<TourismDestination> {
  return apiRequest<TourismDestination>(`/api/admin/destinations/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function reactivateAdminDestination(id: string): Promise<TourismDestination> {
  return apiRequest<TourismDestination>(`/api/admin/destinations/${encodeURIComponent(id)}/reactivate`, {
    method: 'POST',
  });
}

// Flight management
export async function fetchAdminFlights(params?: {
  page?: number;
  size?: number;
  search?: string;
  sortBy?: string;
  sortDirection?: string;
}): Promise<PaginatedResponse<Flight>> {
  const qs = new URLSearchParams();
  if (params?.page !== undefined) qs.set('page', params.page.toString());
  if (params?.size !== undefined) qs.set('size', params.size.toString());
  if (params?.search) qs.set('search', params.search);
  if (params?.sortBy) qs.set('sortBy', params.sortBy);
  if (params?.sortDirection) qs.set('sortDirection', params.sortDirection);
  const query = qs.toString();
  return apiRequest<PaginatedResponse<Flight>>(`/api/admin/flights${query ? `?${query}` : ''}`);
}

export async function createAdminFlight(flight: Partial<Flight>): Promise<Flight> {
  return apiRequest<Flight>('/api/admin/flights', {
    method: 'POST',
    body: JSON.stringify(flight),
  });
}

export async function updateAdminFlight(id: string, flight: Partial<Flight>): Promise<Flight> {
  return apiRequest<Flight>(`/api/admin/flights/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(flight),
  });
}

export async function deleteAdminFlight(id: string): Promise<Flight> {
  return apiRequest<Flight>(`/api/admin/flights/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function reactivateAdminFlight(id: string): Promise<Flight> {
  return apiRequest<Flight>(`/api/admin/flights/${encodeURIComponent(id)}/reactivate`, {
    method: 'POST',
  });
}

// Train management
export async function fetchAdminTrains(params?: {
  page?: number;
  size?: number;
  search?: string;
  sortBy?: string;
  sortDirection?: string;
}): Promise<PaginatedResponse<Train>> {
  const qs = new URLSearchParams();
  if (params?.page !== undefined) qs.set('page', params.page.toString());
  if (params?.size !== undefined) qs.set('size', params.size.toString());
  if (params?.search) qs.set('search', params.search);
  if (params?.sortBy) qs.set('sortBy', params.sortBy);
  if (params?.sortDirection) qs.set('sortDirection', params.sortDirection);
  const query = qs.toString();
  return apiRequest<PaginatedResponse<Train>>(`/api/admin/trains${query ? `?${query}` : ''}`);
}

export async function createAdminTrain(train: Partial<Train>): Promise<Train> {
  return apiRequest<Train>('/api/admin/trains', {
    method: 'POST',
    body: JSON.stringify(train),
  });
}

export async function updateAdminTrain(id: string, train: Partial<Train>): Promise<Train> {
  return apiRequest<Train>(`/api/admin/trains/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(train),
  });
}

export async function deleteAdminTrain(id: string): Promise<Train> {
  return apiRequest<Train>(`/api/admin/trains/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function reactivateAdminTrain(id: string): Promise<Train> {
  return apiRequest<Train>(`/api/admin/trains/${encodeURIComponent(id)}/reactivate`, {
    method: 'POST',
  });
}

// Bus management
export async function fetchAdminBuses(params?: {
  page?: number;
  size?: number;
  search?: string;
  sortBy?: string;
  sortDirection?: string;
}): Promise<PaginatedResponse<Bus>> {
  const qs = new URLSearchParams();
  if (params?.page !== undefined) qs.set('page', params.page.toString());
  if (params?.size !== undefined) qs.set('size', params.size.toString());
  if (params?.search) qs.set('search', params.search);
  if (params?.sortBy) qs.set('sortBy', params.sortBy);
  if (params?.sortDirection) qs.set('sortDirection', params.sortDirection);
  const query = qs.toString();
  return apiRequest<PaginatedResponse<Bus>>(`/api/admin/buses${query ? `?${query}` : ''}`);
}

export async function createAdminBus(bus: Partial<Bus>): Promise<Bus> {
  return apiRequest<Bus>('/api/admin/buses', {
    method: 'POST',
    body: JSON.stringify(bus),
  });
}

export async function updateAdminBus(id: string, bus: Partial<Bus>): Promise<Bus> {
  return apiRequest<Bus>(`/api/admin/buses/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(bus),
  });
}

export async function deleteAdminBus(id: string): Promise<Bus> {
  return apiRequest<Bus>(`/api/admin/buses/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function reactivateAdminBus(id: string): Promise<Bus> {
  return apiRequest<Bus>(`/api/admin/buses/${encodeURIComponent(id)}/reactivate`, {
    method: 'POST',
  });
}

// Cab management
export async function fetchAdminCabs(params?: {
  page?: number;
  size?: number;
  search?: string;
  sortBy?: string;
  sortDirection?: string;
}): Promise<PaginatedResponse<Cab>> {
  const qs = new URLSearchParams();
  if (params?.page !== undefined) qs.set('page', params.page.toString());
  if (params?.size !== undefined) qs.set('size', params.size.toString());
  if (params?.search) qs.set('search', params.search);
  if (params?.sortBy) qs.set('sortBy', params.sortBy);
  if (params?.sortDirection) qs.set('sortDirection', params.sortDirection);
  const query = qs.toString();
  return apiRequest<PaginatedResponse<Cab>>(`/api/admin/cabs${query ? `?${query}` : ''}`);
}

export async function createAdminCab(cab: Partial<Cab>): Promise<Cab> {
  return apiRequest<Cab>('/api/admin/cabs', {
    method: 'POST',
    body: JSON.stringify(cab),
  });
}

export async function updateAdminCab(id: string, cab: Partial<Cab>): Promise<Cab> {
  return apiRequest<Cab>(`/api/admin/cabs/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(cab),
  });
}

export async function deleteAdminCab(id: string): Promise<Cab> {
  return apiRequest<Cab>(`/api/admin/cabs/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function reactivateAdminCab(id: string): Promise<Cab> {
  return apiRequest<Cab>(`/api/admin/cabs/${encodeURIComponent(id)}/reactivate`, {
    method: 'POST',
  });
}

// Hotel management
export async function fetchAdminHotels(params?: {
  page?: number;
  size?: number;
  search?: string;
  sortBy?: string;
  sortDirection?: string;
}): Promise<PaginatedResponse<Hotel>> {
  const qs = new URLSearchParams();
  if (params?.page !== undefined) qs.set('page', params.page.toString());
  if (params?.size !== undefined) qs.set('size', params.size.toString());
  if (params?.search) qs.set('search', params.search);
  if (params?.sortBy) qs.set('sortBy', params.sortBy);
  if (params?.sortDirection) qs.set('sortDirection', params.sortDirection);
  const query = qs.toString();
  return apiRequest<PaginatedResponse<Hotel>>(`/api/admin/hotels${query ? `?${query}` : ''}`);
}

export async function createAdminHotel(hotel: Partial<Hotel>): Promise<Hotel> {
  return apiRequest<Hotel>('/api/admin/hotels', {
    method: 'POST',
    body: JSON.stringify(hotel),
  });
}

export async function updateAdminHotel(id: string, hotel: Partial<Hotel>): Promise<Hotel> {
  return apiRequest<Hotel>(`/api/admin/hotels/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(hotel),
  });
}

export async function deleteAdminHotel(id: string): Promise<Hotel> {
  return apiRequest<Hotel>(`/api/admin/hotels/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function reactivateAdminHotel(id: string): Promise<Hotel> {
  return apiRequest<Hotel>(`/api/admin/hotels/${encodeURIComponent(id)}/reactivate`, {
    method: 'POST',
  });
}

// Restaurant management
export async function fetchAdminRestaurants(params?: {
  page?: number;
  size?: number;
  search?: string;
  sortBy?: string;
  sortDirection?: string;
}): Promise<PaginatedResponse<Restaurant>> {
  const qs = new URLSearchParams();
  if (params?.page !== undefined) qs.set('page', params.page.toString());
  if (params?.size !== undefined) qs.set('size', params.size.toString());
  if (params?.search) qs.set('search', params.search);
  if (params?.sortBy) qs.set('sortBy', params.sortBy);
  if (params?.sortDirection) qs.set('sortDirection', params.sortDirection);
  const query = qs.toString();
  return apiRequest<PaginatedResponse<Restaurant>>(`/api/admin/restaurants${query ? `?${query}` : ''}`);
}

export async function createAdminRestaurant(restaurant: Partial<Restaurant>): Promise<Restaurant> {
  return apiRequest<Restaurant>('/api/admin/restaurants', {
    method: 'POST',
    body: JSON.stringify(restaurant),
  });
}

export async function updateAdminRestaurant(id: string, restaurant: Partial<Restaurant>): Promise<Restaurant> {
  return apiRequest<Restaurant>(`/api/admin/restaurants/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(restaurant),
  });
}

export async function deleteAdminRestaurant(id: string): Promise<Restaurant> {
  return apiRequest<Restaurant>(`/api/admin/restaurants/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function reactivateAdminRestaurant(id: string): Promise<Restaurant> {
  return apiRequest<Restaurant>(`/api/admin/restaurants/${encodeURIComponent(id)}/reactivate`, {
    method: 'POST',
  });
}

// Pricing configuration management
export async function fetchAdminPricingConfigurations(): Promise<PricingConfiguration[]> {
  return apiRequest<PricingConfiguration[]>('/api/admin/pricing/config');
}

export async function fetchAdminActivePricingConfigurations(): Promise<PricingConfiguration[]> {
  return apiRequest<PricingConfiguration[]>('/api/admin/pricing/config/active');
}

export async function fetchAdminPricingConfiguration(serviceType: string): Promise<PricingConfiguration> {
  return apiRequest<PricingConfiguration>(`/api/admin/pricing/config/${encodeURIComponent(serviceType)}`);
}

export async function createAdminPricingConfiguration(config: PricingConfiguration): Promise<PricingConfiguration> {
  return apiRequest<PricingConfiguration>('/api/admin/pricing/config', {
    method: 'POST',
    body: JSON.stringify(config),
  });
}

export async function updateAdminPricingConfiguration(id: string, config: Partial<PricingConfiguration>): Promise<PricingConfiguration> {
  return apiRequest<PricingConfiguration>(`/api/admin/pricing/config/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(config),
  });
}

export async function deleteAdminPricingConfiguration(id: string): Promise<void> {
  return apiRequest(`/api/admin/pricing/config/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
