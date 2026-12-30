export type PricingServiceType = 'FLIGHT' | 'TRAIN' | 'BUS' | 'CAB' | 'HOTEL' | 'RESTAURANT';

export interface PricingLineItem {
  code: string;
  label: string;
  category: 'BASE' | 'DISTANCE' | 'TAX' | 'FEE' | 'EXTRA' | string;
  rateType: string;
  rateValue: number;
  amount: number;
  demoLabel: string;
}

export interface PassengerFareLine {
  passengerType: string;
  count: number;
  unitFare: number;
  subtotal: number;
  note: string;
}

export interface PricingQuoteResponse {
  serviceType: PricingServiceType;
  serviceId: string;
  serviceTitle: string;
  currency: string;
  baseAmount: number | null;
  distanceAmount: number | null;
  taxesTotal: number;
  chargesTotal: number;
  extrasTotal: number;
  finalAmount: number | null;
  chargeApplicable: boolean;
  estimate: boolean;
  pricingStatus: string;
  demoBadge: string;
  disclaimer: string;
  calculationFormula: string;
  calculationSteps: string[];
  details: Record<string, unknown>;
  passengerBreakdown: PassengerFareLine[];
  chargeBreakdown: PricingLineItem[];
  calculatedAt: string;
}

export interface FlightQuoteRequest {
  flightId: string;
  adults?: number;
  children?: number;
  infants?: number;
  passengers?: number;
  travelClass?: string;
  selectedAddOns?: string[];
}

export interface TrainQuoteRequest {
  trainId: string;
  travelClass?: string;
  passengerCount: number;
}

export interface BusQuoteRequest {
  busId: string;
  seatCount?: number;
  selectedSeats?: string[];
  busType?: string;
}

export interface CabQuoteRequest {
  cabId: string;
  pickupLocation?: string;
  dropLocation?: string;
  vehicleCategory?: string;
  passengers?: number;
  waitingMinutes?: number;
}

export interface HotelQuoteRequest {
  hotelId: string;
  roomType?: string;
  checkInDate: string;
  checkOutDate: string;
  rooms: number;
  adults?: number;
  children?: number;
  selectedExtras?: string[];
}

export interface RestaurantQuoteRequest {
  restaurantId: string;
  reservationDate: string;
  reservationTime?: string;
  guests: number;
}
