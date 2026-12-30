import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Booking, GeoLocationState, NotificationItem } from '../types';
import { DraftBooking, useBookingStore } from '../store/useBookingStore';
import {
  cancelBookingWithReason,
  createBookingRequest,
  fetchNotifications,
  fetchUserBookings,
  initiatePayment,
  markAllNotificationsRead,
  markNotificationRead,
  verifyPayment,
} from '../services/booking/bookingService';
import { detectBrowserLocation } from '../services/location/geolocationService';
import { useAuth } from './AuthContext';
import { loadTravelProfile, saveTravelProfile } from '../services/search/travelPreferences';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'error';
}

export interface ConfirmBookingExtras {
  seatOrRoom?: string;
  promoCode?: string;
  leadPassengerName?: string;
  reservationTime?: string;
  tableNumber?: string;
  occasion?: string;
  specialRequest?: string;
}

interface BookingContextValue {
  bookings: Booking[];
  draftBooking: DraftBooking | null;
  notifications: NotificationItem[];
  notificationsLoading: boolean;
  notificationsError: string | null;
  unreadCount: number;
  geoLocation: GeoLocationState | null;
  isLocating: boolean;
  toasts: ToastMessage[];
  notify: (text: string, tone?: 'info' | 'success' | 'error') => void;
  dismissToast: (id: string) => void;
  startBooking: (draft: DraftBooking) => void;
  clearDraft: () => void;
  confirmBooking: (
    seatOrRoom?: string,
    promoCode?: string,
    leadPassengerName?: string,
    extras?: ConfirmBookingExtras
  ) => Promise<Booking>;
  completeDemoPayment: (bookingId: string, simulateFailure?: boolean) => Promise<Booking>;
  cancelBooking: (id: string, reason?: string) => Promise<Booking>;
  refreshBookings: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  detectLocation: () => Promise<GeoLocationState>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
}

const BookingContext = createContext<BookingContextValue | undefined>(undefined);

export const BookingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const {
    bookings,
    draftBooking,
    setBookings,
    addBookingLocal,
    updateBookingLocal,
    setDraftBooking,
    setLoading,
  } = useBookingStore();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsError, setNotificationsError] = useState<string | null>(null);
  const [geoLocation, setGeoLocation] = useState<GeoLocationState | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (text: string, tone: 'info' | 'success' | 'error' = 'info') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast]
  );

  const syncNotifications = useCallback(async () => {
    if (!isAuthenticated) {
      setNotifications([]);
      setNotificationsError(null);
      setNotificationsLoading(false);
      return;
    }
    setNotificationsLoading(true);
    setNotificationsError(null);
    try {
      setNotifications(await fetchNotifications());
    } catch (error) {
      setNotificationsError(
        error instanceof Error ? error.message : 'Unable to load notifications.'
      );
    } finally {
      setNotificationsLoading(false);
    }
  }, [isAuthenticated]);

  const refreshBookings = useCallback(async () => {
    if (!isAuthenticated) {
      setBookings([]);
      setNotifications([]);
      return;
    }
    setLoading(true);
    try {
      setBookings(await fetchUserBookings());
      await syncNotifications();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to load your bookings.';
      notify(message, 'error');
      throw error;
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, notify, setBookings, setLoading, syncNotifications]);

  useEffect(() => {
    refreshBookings().catch(() => undefined);
  }, [isAuthenticated, refreshBookings]);

  const startBooking = useCallback(
    (draft: DraftBooking) => {
      setDraftBooking(draft);
    },
    [setDraftBooking]
  );

  const clearDraft = useCallback(() => setDraftBooking(null), [setDraftBooking]);

  const confirmBooking = useCallback(
    async (
      seatOrRoom?: string,
      promoCode?: string,
      leadPassengerName?: string,
      extras?: ConfirmBookingExtras
    ) => {
      if (!draftBooking) {
        throw new Error('No active booking draft.');
      }
      if (!isAuthenticated) {
        throw new Error('Sign in before submitting a booking request.');
      }

      const booking = await createBookingRequest({
        bookingType: draftBooking.bookingType,
        referenceId: draftBooking.referenceId,
        destination: draftBooking.destination,
        origin: draftBooking.origin,
        travelDate: draftBooking.travelDate,
        checkOutDate: draftBooking.checkOutDate,
        passengers: draftBooking.passengers,
        adults: draftBooking.adults,
        children: draftBooking.children,
        infants: draftBooking.infants,
        rooms: draftBooking.rooms,
        roomsBooked: draftBooking.rooms,
        roomTypeName: draftBooking.roomTypeName || draftBooking.travelClass,
        travelClass: draftBooking.travelClass,
        selectedSeats: draftBooking.selectedSeats,
        reservationTime: extras?.reservationTime || draftBooking.reservationTime,
        tableNumber: extras?.tableNumber || draftBooking.tableNumber,
        occasion: extras?.occasion || draftBooking.occasion,
        specialRequest: extras?.specialRequest || draftBooking.specialRequest,
        price: 0,
        seatOrRoom: seatOrRoom || draftBooking.seatOrRoom,
        title: draftBooking.title,
        promoCode: (promoCode || draftBooking.promoCode || '').trim() || undefined,
        leadPassengerName: leadPassengerName?.trim() || undefined,
      });

      addBookingLocal(booking);
      await syncNotifications();
      if (booking.status === 'CONFIRMED') {
        notify(`Reservation ${booking.bookingReference || booking.id} confirmed!`, 'success');
      } else {
        notify(`Booking ${booking.bookingReference || booking.id} created (Pending Payment Verification).`, 'info');
      }
      return booking;
    },
    [draftBooking, isAuthenticated, addBookingLocal, syncNotifications, notify]
  );

  const completeDemoPayment = useCallback(
    async (bookingId: string, simulateFailure = false) => {
      const init = await initiatePayment(bookingId, 'DEMO_SANDBOX');
      const paymentId = `DEMO-PAY-${Date.now().toString(36).toUpperCase()}`;
      const result = await verifyPayment(init.payment.orderId, paymentId, undefined, simulateFailure);
      updateBookingLocal(result.booking);
      await syncNotifications();
      notify(
        `Demo payment verified! Booking ${result.booking.bookingReference || result.booking.id} confirmed.`,
        'success'
      );
      return result.booking;
    },
    [updateBookingLocal, syncNotifications, notify]
  );

  const cancelBooking = useCallback(
    async (id: string, reason?: string) => {
      const cancelled = await cancelBookingWithReason(id, reason);
      updateBookingLocal(cancelled);
      await syncNotifications();
      const refundText =
        typeof cancelled.refundAmount === 'number' && cancelled.refundAmount > 0
          ? ` Refund initiated: ₹${cancelled.refundAmount.toLocaleString('en-IN')}.`
          : '';
      notify(
        `Booking ${cancelled.bookingReference || id} cancelled.${refundText}`,
        'info'
      );
      return cancelled;
    },
    [updateBookingLocal, syncNotifications, notify]
  );

  const detectLocation = useCallback(async () => {
    setIsLocating(true);
    try {
      const loc = await detectBrowserLocation();
      setGeoLocation(loc);
      const profile = loadTravelProfile();
      saveTravelProfile({
        ...profile,
        nativePlace: profile.nativePlace || loc.city,
        country: loc.country,
        coordinates: [loc.lat, loc.lon],
      });
      notify(`Detected location: ${loc.displayLabel} (Hub ${loc.nearestAirportCode})`, 'success');
      return loc;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to detect location.';
      notify(msg, 'error');
      throw err;
    } finally {
      setIsLocating(false);
    }
  }, [notify]);

  const markRead = useCallback(async (id: string) => {
    const next = await markNotificationRead(id);
    setNotifications(next);
  }, []);

  const markAllRead = useCallback(async () => {
    const next = await markAllNotificationsRead();
    setNotifications(next);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <BookingContext.Provider
      value={{
        bookings,
        draftBooking,
        notifications,
        notificationsLoading,
        notificationsError,
        unreadCount,
        geoLocation,
        isLocating,
        toasts,
        notify,
        dismissToast,
        startBooking,
        clearDraft,
        confirmBooking,
        completeDemoPayment,
        cancelBooking,
        refreshBookings,
        refreshNotifications: syncNotifications,
        detectLocation,
        markRead,
        markAllRead,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
};

export function useBooking(): BookingContextValue {
  const ctx = useContext(BookingContext);
  if (!ctx) throw new Error('useBooking must be used inside BookingProvider');
  return ctx;
}
