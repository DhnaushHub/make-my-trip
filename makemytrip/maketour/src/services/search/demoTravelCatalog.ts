import { Bus, CabListing, CatalogSearchQuery, Flight, Hotel, Restaurant, Train } from '../../types';

const airlines = [
  'Air India', 'IndiGo', 'Vistara', 'Akasa Air', 'SpiceJet', 'Alliance Air',
  'Air India Express', 'Go First Demo', 'SkyWays India', 'Deccan Connect',
  'Bharat Airways', 'Coastal Air', 'MetroJet', 'BlueBird Airlines', 'Sunrise Air',
  'Western Skies', 'Eastern Wings', 'Southern Star Air', 'Northern Airlink', 'CityFly',
  'CloudNine Air', 'Horizon India', 'Jetstream Demo', 'AeroVista', 'SwiftAir',
  'GreenJet', 'Royal Deccan', 'Unity Airways', 'SilverLine Air', 'TravelOne Air',
];
const busOperators = [
  'Kaveri Travels', 'Southern Express', 'GreenLine Coaches', 'CityLink Travels', 'Highway Star',
  'ComfortRide', 'MetroMiles', 'Coastal Roadways', 'Royal Route', 'SleeperConnect',
  'Bharat Bus Co.', 'NightOwl Travels', 'RapidRoute', 'BlueRibbon Coaches', 'Sunrise Travels',
  'TravelNest', 'Golden Mile', 'UrbanWay Coaches', 'EasyJourney', 'Western Roadlines',
  'Pioneer Travels', 'DreamRoute', 'Silver Coach', 'CrossCountry Bus', 'ExpressWay',
  'Lotus Travels', 'TransitPro', 'Starline Coaches', 'HappyMiles', 'Voyager Bus',
];
const cabProviders = [
  'CityCab', 'GoRide', 'Metro Cabs', 'QuickTrip', 'GreenWheel', 'Comfort Cars',
  'RouteRunner', 'Urban Taxi', 'TravelCab', 'SwiftRide', 'EasyCab', 'Premier Wheels',
  'Coastal Cabs', 'RoadMate', 'BlueSky Mobility', 'LocalLoop', 'SmartRoute',
  'Reliable Rides', 'DriveWell', 'CityLink Cars', 'GoLocal Cabs', 'Sunrise Mobility',
  'Silver Sedan', 'FamilyRide', 'EcoMotion', 'Horizon Cabs', 'TripMate',
  'Wayfinder Cars', 'Royal Ride', 'Everyday Cabs',
];
const hotelNames = [
  'The Orchid House', 'Cedar & Stone Hotel', 'The Meridian Stay', 'Palm Court Suites',
  'Saffron Bay Retreat', 'Blue Lotus Residency', 'The Travellers’ Rest', 'Amber Palace Inn',
  'Riverbend Rooms', 'The Urban Nest', 'Marigold Grand', 'Monsoon View Hotel',
  'The Quiet Courtyard', 'Coastline Comforts', 'Hilltop Haven', 'The Banyan Residency',
  'Sunset Terrace Hotel', 'Ivory Gate Suites', 'The City Lantern', 'Mango Grove Stay',
  'The Sapphire House', 'Coconut Creek Resort', 'Heritage Lane Hotel', 'The Open Road Inn',
  'Coral Tree Residency', 'The Silver Fern', 'Lakeview Corner', 'The Jasmine Pavilion',
  'Blue Horizon Hotel', 'The Weekend House',
];
const restaurantNames = [
  'Spice Route Kitchen', 'The Pepper Leaf', 'Coconut & Curry', 'The Tandoor Table',
  'Coastal Catch', 'Mango Tree Bistro', 'The Thali Room', 'Saffron Stories',
  'The Namma Café', 'Curry Compass', 'Olive & Tamarind', 'The Rice Boat',
  'Masala Courtyard', 'The Dosa House', 'Cardamom Social', 'The Local Platter',
  'Monsoon Café', 'Little Lotus Dining', 'The Hungry Traveller', 'Ginger & Lime',
  'The Evening Chai', 'Urban Tiffin', 'The Curry Leaf', 'Bay View Kitchen',
  'The Millet Mill', 'Peppercorn Dining', 'The Garden Spoon', 'Coast & Spice',
  'The Friendly Table', 'Weekend Brunch Co.',
];
const trainNames = [
  'Coastal Comfort Express', 'Southern Sunrise Express', 'Western Connector', 'City-to-Coast Express',
  'Deccan Dayliner', 'Heritage Route Express', 'Blue Ridge Mail', 'Green Valley Express',
  'Capital Link Express', 'Mango Coast Intercity', 'Golden Hour Express', 'Riverland Mail',
  'Palace Route Express', 'Mountain View Intercity', 'Unity Superfast', 'Lotus Line Express',
  'Monsoon Mail', 'Bharat Connector', 'Sunbird Intercity', 'Silver Track Express',
  'Coromandel Demo Express', 'Highland Link', 'Western Star Mail', 'Coconut Coast Express',
  'City Lights Intercity', 'Royal Route Express', 'New Horizon Mail', 'Garden City Express',
  'Sapphire Superfast', 'Weekend Explorer Express',
];
const cuisines = ['South Indian', 'North Indian', 'Coastal', 'Chinese', 'Continental', 'Vegetarian'];
const classes = ['Economy', 'Economy', 'Economy', 'Business', 'First'] as const;
const trainClasses = ['SL', '3A', '2A', '1A', 'CC'];
const busTypes = ['AC Sleeper', 'AC Seater', 'Non-AC Sleeper', 'Volvo AC Sleeper', 'AC Semi-Sleeper'];
const vehicleTypes: Array<{ name: string; category: CabListing['category']; seats: number }> = [
  { name: 'Compact Hatchback', category: 'Comfort', seats: 4 },
  { name: 'Premium Sedan', category: 'Premium', seats: 4 },
  { name: 'Family SUV', category: 'Comfort', seats: 6 },
  { name: 'Electric City Car', category: 'Electric', seats: 4 },
  { name: 'Executive SUV', category: 'Premium', seats: 6 },
];

const routeKey = (source: string, destination: string) =>
  `${source.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}-to-${destination.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
const cleanText = (value: string) => value.trim().toLowerCase();
const fareOf = (item: Record<string, unknown>) =>
  Number(item.price ?? item.pricePerNight ?? item.priceRangeMin ?? item.reservationCharge ?? 0);

function filterAndSort<T extends object>(
  items: T[],
  filters?: CatalogSearchQuery,
  searchText = ''
): T[] {
  const search = cleanText(searchText);
  const filtered = items.filter((item) => {
    const row = item as Record<string, unknown>;
    const fare = fareOf(row);
    if (filters?.minPrice != null && fare < filters.minPrice) return false;
    if (filters?.maxPrice != null && fare > filters.maxPrice) return false;
    if (filters?.minRating != null && Number(row.rating ?? 0) < filters.minRating) return false;
    if (filters?.travelClass && !String(row.cabinClass ?? row.trainClass ?? '').toLowerCase().includes(cleanText(filters.travelClass))) return false;
    if (filters?.busType && !String(row.busType ?? '').toLowerCase().includes(cleanText(filters.busType))) return false;
    if (filters?.vehicleCategory && !String(row.category ?? '').toLowerCase().includes(cleanText(filters.vehicleCategory))) return false;
    if (filters?.cuisine && !`${String(row.cuisine ?? '')} ${String(row.name ?? row.restaurantName ?? '')}`.toLowerCase().includes(cleanText(filters.cuisine))) return false;
    if (filters?.amenities && !String(row.amenities ?? '').toLowerCase().includes(cleanText(filters.amenities))) return false;
    if (filters?.rooms != null && Number(row.availableRooms ?? 0) < filters.rooms) return false;
    if (search && !Object.values(row).some((value) => typeof value === 'string' && cleanText(value).includes(search))) return false;
    return true;
  });

  if (filters?.sort === 'priceDesc') filtered.sort((a, b) => fareOf(b as Record<string, unknown>) - fareOf(a as Record<string, unknown>));
  else if (filters?.sort === 'ratingDesc') filtered.sort((a, b) => Number((b as Record<string, unknown>).rating ?? 0) - Number((a as Record<string, unknown>).rating ?? 0));
  else filtered.sort((a, b) => fareOf(a as Record<string, unknown>) - fareOf(b as Record<string, unknown>));
  return filtered;
}

export function createDemoFlights(from: string, to: string, date = ''): Flight[] {
  const route = routeKey(from, to);
  return airlines.map((airline, index) => {
    const hour = 5 + (index * 3) % 18;
    const minutes = index % 2 ? '30' : '00';
    const durationHours = 1 + (index % 4);
    return {
      id: `demo-flight-${route}-${String(index + 1).padStart(2, '0')}`,
      flightNo: `DM${String(410 + index)}`,
      from,
      to,
      departureTime: `${String(hour).padStart(2, '0')}:${minutes}`,
      arrivalTime: `${String((hour + durationHours) % 24).padStart(2, '0')}:${minutes}`,
      duration: `${durationHours}h ${minutes === '30' ? '30m' : ''}`.trim(),
      airline,
      scheduledDate: date,
      price: 2400 + index * 185,
      availableSeats: 4 + (index % 21),
      cabinClass: classes[index % classes.length],
      stops: index % 4 === 0 ? '1 stop' : 'Non-stop',
      dataSource: 'SAMPLE / DEMO',
    };
  });
}

export function createDemoTrains(from: string, to: string, date = ''): Train[] {
  const route = routeKey(from, to);
  return trainNames.map((trainName, index) => ({
    id: `demo-train-${route}-${String(index + 1).padStart(2, '0')}`,
    trainNumber: String(12600 + index * 7),
    trainName,
    source: from,
    destination: to,
    departureTime: `${String((4 + index * 2) % 24).padStart(2, '0')}:${index % 2 ? '45' : '15'}`,
    arrivalTime: `${String((10 + index * 2) % 24).padStart(2, '0')}:${index % 2 ? '20' : '50'}`,
    trainClass: trainClasses[index % trainClasses.length],
    price: 350 + index * 92,
    availableSeats: 8 + (index % 48),
    distanceKm: 180 + index * 26,
    duration: `${3 + (index % 20)}h ${index % 60}m`,
    departureDateStr: date,
    dataSource: 'SAMPLE / DEMO',
  }));
}

export function createDemoBuses(from: string, to: string, date = ''): Bus[] {
  const route = routeKey(from, to);
  return busOperators.map((operatorName, index) => ({
    id: `demo-bus-${route}-${String(index + 1).padStart(2, '0')}`,
    operatorName,
    busNumber: `DM-${String(2000 + index)}`,
    source: from,
    destination: to,
    boardingPoint: `${from} Central Bus Stand`,
    droppingPoint: `${to} Main Bus Terminal`,
    departureTime: `${String((17 + index) % 24).padStart(2, '0')}:${index % 2 ? '30' : '00'}`,
    arrivalTime: `${String((23 + index) % 24).padStart(2, '0')}:${index % 2 ? '15' : '45'}`,
    duration: `${5 + (index % 8)}h ${index % 2 ? '45m' : '15m'}`,
    busType: busTypes[index % busTypes.length],
    price: 480 + index * 115,
    availableSeats: 4 + (index % 31),
    totalSeats: 36,
    bookedSeats: [],
    departureDateStr: date,
    dataSource: 'SAMPLE / DEMO',
  }));
}

export function createDemoCabs(from: string, to: string, date = ''): CabListing[] {
  const route = routeKey(from, to);
  return cabProviders.map((providerName, index) => {
    const vehicle = vehicleTypes[index % vehicleTypes.length];
    return {
      id: `demo-cab-${route}-${String(index + 1).padStart(2, '0')}`,
      providerName,
      source: from,
      destination: to,
      vehicleType: vehicle.name,
      category: vehicle.category,
      availableDate: date,
      price: 700 + index * 140,
      availableSeats: vehicle.seats,
      active: true,
      etaMinutes: 5 + (index % 25),
      distanceKm: 8 + (index % 32),
      perKmRate: 14 + (index % 8),
      dataSource: 'SAMPLE / DEMO',
    };
  });
}

export function createDemoHotels(location: string, checkIn = '', checkOut = ''): Hotel[] {
  const city = location.trim();
  return hotelNames.map((hotelName, index) => ({
    id: `demo-hotel-${routeKey(city, city)}-${String(index + 1).padStart(2, '0')}`,
    hotelName,
    location: city,
    checkInDate: checkIn,
    checkOutDate: checkOut,
    pricePerNight: 1800 + index * 315,
    availableRooms: 2 + (index % 12),
    maxGuests: 2 + (index % 5),
    amenities: ['Wi-Fi, breakfast', 'Pool, Wi-Fi, parking', 'Restaurant, AC, Wi-Fi', 'Spa, breakfast, parking'][index % 4],
    rating: Number((3.5 + (index % 15) / 10).toFixed(1)),
    roomTypes: [
      { roomType: 'Standard Room', pricePerNight: 1800 + index * 315, availableRooms: 1 + (index % 8), maxGuests: 2 },
      { roomType: 'Deluxe Room', pricePerNight: 2600 + index * 350, availableRooms: 1 + (index % 5), maxGuests: 3 },
    ],
    dataSource: 'SAMPLE / DEMO',
  }));
}

export function createDemoRestaurants(location: string): Restaurant[] {
  const city = location.trim();
  return restaurantNames.map((name, index) => ({
    id: `demo-restaurant-${routeKey(city, city)}-${String(index + 1).padStart(2, '0')}`,
    name,
    restaurantName: name,
    location: city,
    city,
    cuisine: cuisines[index % cuisines.length],
    address: `Demo District ${1 + (index % 10)}, ${city}`,
    openingHours: '11:00–23:00',
    rating: Number((3.6 + (index % 14) / 10).toFixed(1)),
    priceCategory: ['₹', '₹₹', '₹₹₹'][index % 3],
    priceRangeMin: 180 + index * 45,
    priceRangeMax: 500 + index * 90,
    guestCapacity: 2 + (index % 7),
    tableNumbers: ['T1', 'T2', 'T3', 'T4', 'T5', 'T6'],
    reservedSlots: [],
    availableTimeSlots: ['12:00', '13:00', '18:30', '19:30', '20:30'],
    reservationCharge: index % 3 === 0 ? 0 : 99 + (index % 5) * 50,
    dataSource: 'SAMPLE / DEMO',
  }));
}

export function searchDemoFlights(from: string, to: string, date: string, filters?: CatalogSearchQuery): Flight[] {
  return filterAndSort(createDemoFlights(from, to, date), filters);
}
export function searchDemoTrains(from: string, to: string, date: string, filters?: CatalogSearchQuery): Train[] {
  return filterAndSort(createDemoTrains(from, to, date), filters);
}
export function searchDemoBuses(from: string, to: string, date: string, filters?: CatalogSearchQuery): Bus[] {
  return filterAndSort(createDemoBuses(from, to, date), filters);
}
export function searchDemoCabs(from: string, to: string, date: string, filters?: CatalogSearchQuery): CabListing[] {
  return filterAndSort(createDemoCabs(from, to, date), filters);
}
export function searchDemoHotels(location: string, checkIn: string, checkOut: string, filters?: CatalogSearchQuery): Hotel[] {
  return filterAndSort(createDemoHotels(location, checkIn, checkOut), filters);
}
export function searchDemoRestaurants(location: string, cuisine: string, filters?: CatalogSearchQuery): Restaurant[] {
  return filterAndSort(createDemoRestaurants(location), filters, cuisine);
}

export function demoUnitPrice(id: string): number {
  const index = Math.max(0, Number(id.match(/-(\d{2})$/)?.[1] || 1) - 1);
  if (id.startsWith('demo-flight-')) return 2400 + index * 185;
  if (id.startsWith('demo-train-')) return 350 + index * 92;
  if (id.startsWith('demo-bus-')) return 480 + index * 115;
  if (id.startsWith('demo-cab-')) return 700 + index * 140;
  if (id.startsWith('demo-hotel-')) return 1800 + index * 315;
  if (id.startsWith('demo-restaurant-')) return index % 3 === 0 ? 0 : 99 + (index % 5) * 50;
  return 0;
}
