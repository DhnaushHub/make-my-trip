import { create } from 'zustand';
import { Booking, BookingKind } from '../types';

export interface DraftBooking {
  bookingType: BookingKind;
  referenceId: string;
  title: string;
  subtitle: string;
  origin?: string;
  destination: string;
  travelDate: string;
  checkOutDate?: string;
  passengers: number;
  adults?: number;
  children?: number;
  infants?: number;
  rooms?: number;
  roomTypeName?: string;
  travelClass?: string;
  selectedSeats?: string[];
  selectedExtras?: string[];
  reservationTime?: string;
  tableNumber?: string;
  occasion?: string;
  specialRequest?: string;
  unitPrice: number;
  seatOrRoom?: string;
  promoCode?: string;
}

interface BookingStoreState {
  bookings: Booking[];
  draftBooking: DraftBooking | null;
  isLoading: boolean;
  setBookings: (bookings: Booking[]) => void;
  addBookingLocal: (booking: Booking) => void;
  updateBookingLocal: (booking: Booking) => void;
  removeBookingLocal: (id: string) => void;
  setDraftBooking: (draft: DraftBooking | null) => void;
  updateDraftSeat: (seatOrRoom: string) => void;
  setLoading: (loading: boolean) => void;
}

export const useBookingStore = create<BookingStoreState>((set) => ({
  bookings: [],
  draftBooking: null,
  isLoading: false,
  setBookings: (bookings) => set({ bookings }),
  addBookingLocal: (booking) =>
    set((state) => ({
      bookings: [booking, ...state.bookings.filter((existing) => existing.id !== booking.id)],
    })),
  updateBookingLocal: (booking) =>
    set((state) => ({
      bookings: state.bookings.some((existing) => existing.id === booking.id)
        ? state.bookings.map((existing) => (existing.id === booking.id ? booking : existing))
        : [booking, ...state.bookings],
    })),
  removeBookingLocal: (id) =>
    set((state) => ({ bookings: state.bookings.filter((booking) => booking.id !== id) })),
  setDraftBooking: (draftBooking) => set({ draftBooking }),
  updateDraftSeat: (seatOrRoom) =>
    set((state) => ({
      draftBooking: state.draftBooking ? { ...state.draftBooking, seatOrRoom } : null,
    })),
  setLoading: (isLoading) => set({ isLoading }),
}));
