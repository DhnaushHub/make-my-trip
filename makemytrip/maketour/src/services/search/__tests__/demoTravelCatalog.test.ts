import { describe, expect, it } from 'vitest';
import {
  searchDemoBuses,
  searchDemoCabs,
  searchDemoFlights,
  searchDemoHotels,
  searchDemoRestaurants,
  searchDemoTrains,
} from '../demoTravelCatalog';

describe('local demo travel catalog', () => {
  it('provides at least 30 distinct listings for every supported category', () => {
    const catalogs = [
      searchDemoFlights('Thanjavur', 'Chennai', '2026-12-20'),
      searchDemoTrains('Thanjavur', 'Chennai', '2026-12-20'),
      searchDemoBuses('Thanjavur', 'Chennai', '2026-12-20'),
      searchDemoCabs('Thanjavur', 'Chennai', '2026-12-20'),
      searchDemoHotels('Chennai', '2026-12-20', '2026-12-22'),
      searchDemoRestaurants('Chennai', ''),
    ];

    catalogs.forEach((listings) => {
      expect(listings).toHaveLength(30);
      expect(new Set(listings.map((item) => item.id)).size).toBe(30);
    });
  });

  it('uses the searched route and filters generated listings', () => {
    const flights = searchDemoFlights('Thanjavur', 'Chennai', '2026-12-20', {
      minPrice: 3000,
      travelClass: 'Business',
      sort: 'priceAsc',
    });

    expect(flights.length).toBeGreaterThan(0);
    expect(flights.every((flight) =>
      flight.from === 'Thanjavur' &&
      flight.to === 'Chennai' &&
      flight.price >= 3000 &&
      flight.cabinClass === 'Business'
    )).toBe(true);
  });

  it('matches dining searches by restaurant name or cuisine', () => {
    const byName = searchDemoRestaurants('Chennai', 'Pepper Leaf');
    const byCuisine = searchDemoRestaurants('Chennai', 'South Indian');

    expect(byName).toHaveLength(1);
    expect(byName[0].name).toBe('The Pepper Leaf');
    expect(byCuisine.length).toBeGreaterThan(0);
    expect(byCuisine.every((restaurant) => restaurant.cuisine === 'South Indian')).toBe(true);
  });
});
