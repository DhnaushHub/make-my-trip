import { apiRequest } from '../mock-api/apiClient';
import {
  BusQuoteRequest,
  CabQuoteRequest,
  FlightQuoteRequest,
  HotelQuoteRequest,
  PricingQuoteResponse,
  RestaurantQuoteRequest,
  TrainQuoteRequest,
} from '../../types/pricing';
import { demoUnitPrice } from '../search/demoTravelCatalog';
import { nightCount } from '../../utils/demoPricing';

function localDemoQuote(
  serviceType: PricingQuoteResponse['serviceType'],
  serviceId: string,
  units: number,
  details: Record<string, unknown> = {},
  unitFare = demoUnitPrice(serviceId)
): PricingQuoteResponse {
  const amount = Math.round(unitFare * Math.max(1, units) * 100) / 100;
  const now = new Date().toISOString();
  return {
    serviceType,
    serviceId,
    serviceTitle: `Demo ${serviceType.toLowerCase()} listing`,
    currency: 'INR',
    baseAmount: amount,
    distanceAmount: null,
    taxesTotal: 0,
    chargesTotal: 0,
    extrasTotal: 0,
    finalAmount: amount,
    chargeApplicable: amount > 0,
    estimate: true,
    pricingStatus: 'DEMO_ESTIMATE',
    demoBadge: 'SAMPLE / DEMO',
    disclaimer: 'Illustrative local demo estimate only. No live provider price, taxes, or availability are included.',
    calculationFormula: `${unitFare} × ${Math.max(1, units)} demo unit(s)`,
    calculationSteps: [`Applied the generated demo rate of ₹${unitFare} per unit.`, 'No live provider price or inventory was consulted.'],
    details,
    passengerBreakdown: [],
    chargeBreakdown: [{
      code: 'LOCAL_DEMO_BASE',
      label: 'Sample base fare',
      category: 'BASE',
      rateType: 'PER_UNIT',
      rateValue: unitFare,
      amount,
      demoLabel: 'SAMPLE / DEMO',
    }],
    calculatedAt: now,
  };
}

function isLocalDemoId(id: string, prefix: string): boolean {
  return id.startsWith(`demo-${prefix}-`);
}

function fetchQuote(payload: object, endpoint: string): Promise<PricingQuoteResponse> {
  const body = JSON.stringify(payload);
  return apiRequest<PricingQuoteResponse>(endpoint, {
    method: 'POST',
    body,
    dedupeKey: `POST:${endpoint}:${body}`,
  });
}

export function fetchFlightQuote(payload: FlightQuoteRequest): Promise<PricingQuoteResponse> {
  if (isLocalDemoId(payload.flightId, 'flight')) {
    const units = (payload.adults ?? payload.passengers ?? 1) + (payload.children ?? 0) + (payload.infants ?? 0);
    return Promise.resolve(localDemoQuote('FLIGHT', payload.flightId, units, { selectedAddOns: payload.selectedAddOns || [] }));
  }
  return fetchQuote(payload, '/api/pricing/flights/quote');
}

export function fetchTrainQuote(payload: TrainQuoteRequest): Promise<PricingQuoteResponse> {
  if (isLocalDemoId(payload.trainId, 'train')) {
    return Promise.resolve(localDemoQuote('TRAIN', payload.trainId, payload.passengerCount, { travelClass: payload.travelClass }));
  }
  return fetchQuote(payload, '/api/pricing/trains/quote');
}

export function fetchBusQuote(payload: BusQuoteRequest): Promise<PricingQuoteResponse> {
  if (isLocalDemoId(payload.busId, 'bus')) {
    const seats = payload.selectedSeats?.length || payload.seatCount || 1;
    return Promise.resolve(localDemoQuote('BUS', payload.busId, seats, { busType: payload.busType, seats }));
  }
  return fetchQuote(payload, '/api/pricing/buses/quote');
}

export function fetchCabQuote(payload: CabQuoteRequest): Promise<PricingQuoteResponse> {
  if (isLocalDemoId(payload.cabId, 'cab')) {
    return Promise.resolve(localDemoQuote('CAB', payload.cabId, 1, {
      pickupLocation: payload.pickupLocation,
      dropLocation: payload.dropLocation,
      vehicleCategory: payload.vehicleCategory,
    }));
  }
  return fetchQuote(payload, '/api/pricing/cabs/quote');
}

export function fetchHotelQuote(payload: HotelQuoteRequest): Promise<PricingQuoteResponse> {
  if (isLocalDemoId(payload.hotelId, 'hotel')) {
    const nights = nightCount(payload.checkInDate, payload.checkOutDate);
    const index = Math.max(0, Number(payload.hotelId.match(/-(\d{2})$/)?.[1] || 1) - 1);
    const isDeluxe = payload.roomType?.toLowerCase().includes('deluxe');
    const unitFare = isDeluxe ? 2600 + index * 350 : demoUnitPrice(payload.hotelId);
    return Promise.resolve(localDemoQuote('HOTEL', payload.hotelId, nights * payload.rooms, { nights, rooms: payload.rooms, roomType: payload.roomType }, unitFare));
  }
  return fetchQuote(payload, '/api/pricing/hotels/quote');
}

export function fetchRestaurantQuote(payload: RestaurantQuoteRequest): Promise<PricingQuoteResponse> {
  if (isLocalDemoId(payload.restaurantId, 'restaurant')) {
    return Promise.resolve(localDemoQuote('RESTAURANT', payload.restaurantId, 1, {
      reservationDate: payload.reservationDate,
      reservationTime: payload.reservationTime,
      guests: payload.guests,
    }));
  }
  return fetchQuote(payload, '/api/pricing/restaurants/quote');
}
