import { describe, expect, it } from 'vitest';
import { fetchBusQuote, fetchHotelQuote } from '../pricingService';

describe('local demo pricing', () => {
  it('calculates a demo bus fare using selected seats without calling the backend', async () => {
    const quote = await fetchBusQuote({
      busId: 'demo-bus-thanjavur-to-chennai-01',
      seatCount: 3,
      selectedSeats: ['1L', '2L'],
      busType: 'AC Sleeper',
    });

    expect(quote.serviceType).toBe('BUS');
    expect(quote.baseAmount).toBe(960);
    expect(quote.finalAmount).toBe(960);
    expect(quote.demoBadge).toBe('SAMPLE / DEMO');
    expect(quote.disclaimer).toContain('Illustrative local demo estimate');
  });

  it('scales hotel demo rates by nights and rooms', async () => {
    const quote = await fetchHotelQuote({
      hotelId: 'demo-hotel-chennai-to-chennai-01',
      checkInDate: '2026-12-20',
      checkOutDate: '2026-12-23',
      rooms: 2,
    });

    expect(quote.baseAmount).toBe(10800);
    expect(quote.finalAmount).toBe(10800);
  });
});
