export * from './pricing';
export type UserRole = 'USER' | 'ADMIN';

export interface TourismDestination {
  id: string;
  destinationCode?: string;
  name: string;
  country: string;
  state: string;
  district?: string;
  townOrVillage?: string;
  category?: string;
  description?: string;
  bestSeason?: string;
  popularAttractions?: string[];
  latitude?: number | null;
  longitude?: number | null;
  imageUrl?: string | null;
  imageSource?: string;
  verified?: boolean;
  popular?: boolean;
  active?: boolean;
  nearbyHub?: string;
  tags?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  roll?: string; // Backend field name is `roll` (USER | ADMIN)
  role?: UserRole;
  phone: string;
  countryCode?: string;
  country?: string;
  state?: string;
  district?: string;
  cityOrVillage?: string;
  locationConsent?: boolean;
  latitude?: number | null;
  longitude?: number | null;
  preferredLanguage?: string;
  travelPreferences?: string[];
  emailVerified?: boolean;
  mobileVerified?: boolean;
  bookings?: Booking[];
}

export interface AuthResponse {
  user: User;
}

export interface CsrfTokenResponse {
  token: string | null;
  headerName: string;
}

export interface Flight {
  id: string;
  flightNo: string;
  from: string;
  to: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  airline: string;
  scheduledDate?: string;
  price: number;
  availableSeats: number;
  cabinClass?: 'Economy' | 'Business' | 'First';
  liveStatus?: string;
  coordsFrom?: [number, number];
  coordsTo?: [number, number];
  imageUrl?: string;
  destinationId?: string;
  demoRecordId?: string;
  baggageAllowanceKg?: number;
  baggageInfo?: string;
  stops?: string;
  dataSource?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Hotel {
  id: string;
  hotelName: string;
  location: string;
  checkInDate: string;
  checkOutDate: string;
  pricePerNight: number;
  availableRooms: number;
  maxGuests?: number;
  amenities: string;
  rating?: number;
  coordinates?: [number, number];
  imageUrl?: string;
  summary?: string;
  dataSource?: string;
  roomTypes?: Array<{
    roomType: string;
    pricePerNight: number;
    availableRooms: number;
    maxGuests?: number;
  }>;
  supportedExtras?: Array<{
    code: string;
    label: string;
    price: number;
    perNight: boolean;
  }>;
}

export interface Train {
  id: string;
  trainNumber: string;
  trainName: string;
  source: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  trainClass: string; // 1A, 2A, 3A, SL, CC
  price: number;
  availableSeats: number;
  distanceKm?: number;
  imageUrl?: string;
  destinationId?: string;
  demoRecordId?: string;
  duration?: string;
  runningDays?: string[];
  availableClasses?: string[];
  runningStatus?: string;
  coach?: string;
  departureDateStr?: string;
  dataSource?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Bus {
  id: string;
  operatorName: string;
  busNumber?: string;
  source: string;
  destination: string;
  boardingPoint?: string;
  droppingPoint?: string;
  boardingLocation?: string;
  droppingLocation?: string;
  departureTime: string;
  arrivalTime?: string | null;
  duration?: string;
  busType: string; // AC Sleeper, Non-AC Seater, etc.
  price: number;
  availableSeats: number;
  totalSeats?: number;
  bookedSeats?: string[];
  imageUrl?: string;
  destinationId?: string;
  demoRecordId?: string;
  departureDateStr?: string;
  dataSource?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CabOption {
  id: string;
  vehicleName: string;
  category: 'Comfort' | 'Electric' | 'Premium';
  from: string;
  to: string;
  etaMinutes: number;
  distanceKm: number;
  price: number;
  seats: number;
  driverName: string;
  plateNumber: string;
}

export interface CabListing {
  id: string;
  providerName: string;
  source: string;
  destination: string;
  vehicleType: string;
  availableDate: string;
  price: number;
  availableSeats: number;
  active: boolean;
  category?: string;
  etaMinutes?: number;
  distanceKm?: number;
  perKmRate?: number;
  waitingChargePerHour?: number;
  dataSource?: string;
}

export interface Cab {
  id: string;
  providerName: string;
  source: string;
  destination: string;
  vehicleType: string;
  vehicleNumber?: string;
  driverName?: string;
  driverPhone?: string;
  availableDate: string;
  pickupTime?: string;
  price: number;
  baseFare?: number;
  perKmRate?: number;
  waitingChargePerHour?: number;
  availableSeats: number;
  active: boolean;
  category?: string;
  etaMinutes?: number;
  distanceKm?: number;
  estimatedDurationMinutes?: number;
  dataSource?: string;
}

export interface Restaurant {
  id: string;
  name: string;
  restaurantName?: string;
  destinationId?: string;
  location: string;
  city?: string;
  cuisine: string;
  address?: string;
  openingHours?: string;
  rating?: number;
  sampleRating?: number;
  priceCategory?: string;
  priceRangeMin?: number;
  priceRangeMax?: number;
  guestCapacity: number;
  tableNumbers?: string[];
  reservedSlots?: string[];
  availableTimeSlots?: string[];
  reservationCharge?: number;
  reservationChargeRule?: string;
  imageUrl?: string | null;
  dataSource?: string;
}

export interface DestinationSuggestion {
  id?: string | null;
  name: string;
  city: string;
  state: string;
  country: string;
  category?: string;
}

export interface AlternativeModeHint {
  category: string;
  label: string;
  matchingListings: number;
  sampleMinFareInr?: number | null;
  path: string;
}

export type TravelSearchStatus =
  | 'RESULTS'
  | 'NO_RESULTS'
  | 'INVALID_ROUTE'
  | 'INVALID_TRAVEL_DATE'
  | 'PROVIDER_NOT_CONFIGURED'
  | 'PROVIDER_UNAVAILABLE'
  | 'DATABASE_UNAVAILABLE'
  | 'RATE_LIMITED'
  | 'SERVICE_UNAVAILABLE';

export interface ProviderConnection {
  configured: boolean;
  available: boolean;
  provider: string | null;
  message: string;
}

export interface TravelSearchResponse<T> {
  status: Exclude<TravelSearchStatus, 'RATE_LIMITED' | 'SERVICE_UNAVAILABLE'>;
  items: T[];
  message: string;
  provider: ProviderConnection;
  page: number;
  size: number;
  total?: number;
  alternatives?: AlternativeModeHint[];
}

export interface NearbyServicesResponse {
  location: string;
  hotels: Hotel[];
  restaurants: Restaurant[];
  attractions: Array<{ id?: string; name: string; district?: string; state?: string; category?: string }>;
  unavailable: string[];
}

export interface CatalogSearchQuery {
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
  travelClass?: string;
  busType?: string;
  vehicleCategory?: string;
  cuisine?: string;
  minRating?: number;
  amenities?: string;
  rooms?: number;
}

export interface HolidayPackage {
  id: string;
  name: string;
  place: string;
  country: string;
  durationDays: number;
  price: number;
  rating: string;
  highlights: string[];
  imageUrl: string;
  coordinates: [number, number];
}

export type BookingKind = 'FLIGHT' | 'HOTEL' | 'TRAIN' | 'BUS' | 'CAB' | 'RESTAURANT' | 'HOLIDAY';

export interface Booking {
  id: string;
  userId?: string;
  bookingType: BookingKind;
  referenceId: string;
  destination: string;
  origin?: string;
  travelDate: string;
  checkOutDate?: string;
  passengers: number;
  price: number;
  status: 'REQUESTED' | 'PENDING' | 'CONFIRMED' | 'DEMO_CONFIRMED' | 'CANCELLED' | 'COMPLETED' | 'FAILED';
  bookingReference?: string;
  leadPassengerName?: string;
  passengerNames?: string[];
  promoCode?: string;
  seatOrRoom?: string;
  travelClass?: string;
  rooms?: number;
  roomsBooked?: number;
  roomTypeName?: string;
  adults?: number;
  children?: number;
  infants?: number;
  selectedSeats?: string[];
  reservationTime?: string;
  tableNumber?: string;
  occasion?: string;
  specialRequest?: string;
  pnrDemo?: string;
  driverName?: string;
  driverPhone?: string;
  vehicleNumber?: string;
  distanceKm?: number;
  estimatedDurationMinutes?: number;
  paymentStatus?: string;
  paymentId?: string;
  cancellationReason?: string;
  cancellationCharge?: number;
  refundAmount?: number;
  refundStatus?: string;
  cancellationDate?: string;
  baseAmount?: number;
  taxAmount?: number;
  feeAmount?: number;
  chargesAmount?: number;
  addonAmount?: number;
  extrasAmount?: number;
  currency?: string;
  dataSource?: string;
  pricingStatus?: string;
  title?: string;
  createdAt?: string;
  qrToken?: string;
  qrValid?: boolean;
  qrGeneratedAt?: string;
}

export interface NotificationItem {
  id: string;
  userId?: string;
  title: string;
  message: string;
  type: 'SUCCESS' | 'ERROR' | 'WARNING' | 'INFO';
  read: boolean;
  createdAt: string;
}

export interface DestinationPlace {
  id: string;
  name: string;
  region: string;
  category: 'coast' | 'culture' | 'nature';
  tag: string;
  startingPrice: number;
  coordinates: [number, number]; // [lat, lon]
  description: string;
  fallbackImage: string;
}

export interface OfferItem {
  id: string;
  code: string;
  eyebrow: string;
  title: string;
  description: string;
  discountPercent: number;
  category: 'flight' | 'hotel' | 'all';
}

export interface ResolvedPlace {
  query: string;
  displayName: string;
  shortName: string;
  country?: string;
  lat: number;
  lon: number;
  coordinatesResolved: boolean;
  imageUrl: string;
  summary: string;
  wikipediaUrl?: string;
  googleSearchUrl: string;
  googleMapsUrl: string;
  googleFlightsUrl: string;
  googleHotelsUrl: string;
  nearestHubCode: string;
  source: 'wikipedia+nominatim' | 'nominatim' | 'curated';
}

export interface GeoLocationState {
  lat: number;
  lon: number;
  city: string;
  state?: string;
  country: string;
  displayLabel: string;
  nearestAirportCode: string;
  nearestStation: string;
  timestamp: number;
}
