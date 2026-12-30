import { Booking, NotificationItem } from '../../types';
import { apiRequest } from '../mock-api/apiClient';

export type BookingRequest = Omit<Booking, 'id' | 'createdAt' | 'status' | 'bookingReference'> & {
  promoCode?: string;
};

export interface CancellationPreview {
  bookingId: string;
  bookingReference: string;
  bookingType: string;
  totalAmount: number;
  hoursSinceBooking: number;
  refundPercent: number;
  cancellationCharge: number;
  estimatedRefund: number;
  refundStatus: string;
  processingDays: number;
  expectedCompletionDate: string;
  isTimeBasedPolicy: boolean;
  note: string;
}

export interface CancellationReason {
  key: string;
  label: string;
  description: string;
}

export interface CancellationRecordResponse {
  id: string;
  bookingId: string;
  bookingReference: string;
  reason: string;
  cancellationFee: number;
  refundAmount: number;
  refundStatus: string;
  cancelledAt: string;
  expectedCompletionDate?: string;
}

export interface PaymentRecord {
  id: string;
  bookingId: string;
  gateway: string;
  orderId?: string;
  providerOrderId?: string;
  paymentId?: string;
  amount: number;
  currency: string;
  status: string;
  failureReason?: string;
  createdAt?: string;
}

export async function createBookingRequest(payload: BookingRequest): Promise<Booking> {
  return apiRequest<Booking>('/api/bookings', {
    method: 'POST',
    body: JSON.stringify(payload),
    loadingLabel: 'Submitting booking request...',
  });
}

export async function fetchUserBookings(): Promise<Booking[]> {
  return apiRequest<Booking[]>('/api/bookings', {
    loadingLabel: 'Loading your bookings...',
  });
}

export async function fetchBookingById(id: string): Promise<Booking> {
  return apiRequest<Booking>(`/api/bookings/${encodeURIComponent(id)}`);
}

export async function fetchCancellationPreview(id: string): Promise<CancellationPreview> {
  return apiRequest<CancellationPreview>(`/api/bookings/${encodeURIComponent(id)}/cancellation-preview`);
}

export async function cancelBookingWithReason(id: string, reason?: string): Promise<Booking> {
  return apiRequest<Booking>(`/api/bookings/${encodeURIComponent(id)}/cancel`, {
    method: 'POST',
    body: JSON.stringify({ reason: reason?.trim() || 'Customer requested cancellation' }),
    loadingLabel: 'Cancelling booking & computing demo refund...',
  });
}

export async function fetchCancellationRecord(bookingId: string): Promise<CancellationRecordResponse | null> {
  try {
    return await apiRequest<CancellationRecordResponse>(`/api/bookings/${encodeURIComponent(bookingId)}/cancellation`);
  } catch {
    return null;
  }
}

export async function fetchCancellationReasons(): Promise<CancellationReason[]> {
  try {
    const response = await apiRequest<{ reasons: CancellationReason[] }>('/api/bookings/cancellation-reasons');
    return response.reasons;
  } catch {
    return [];
  }
}

export async function cancelUserBooking(id: string): Promise<void> {
  await apiRequest<void>(`/api/bookings/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function initiatePayment(
  bookingId: string,
  gateway: 'DEMO_SANDBOX' | 'RAZORPAY' = 'DEMO_SANDBOX'
): Promise<{
  payment: PaymentRecord & { orderId: string };
  razorpayConfigured: boolean;
  razorpayKeyId?: string;
  note: string;
}> {
  const result = await apiRequest<{
    payment: PaymentRecord;
    razorpayConfigured: boolean;
    razorpayKeyId?: string;
    note: string;
  }>('/api/payments/initiate', {
    method: 'POST',
    body: JSON.stringify({ bookingId, gateway }),
    loadingLabel: 'Initializing payment order...',
  });
  const orderId = result.payment.orderId || result.payment.providerOrderId;
  if (!orderId?.trim()) {
    throw new Error('The payment service did not return an order ID.');
  }
  return {
    ...result,
    payment: { ...result.payment, orderId },
  };
}

export async function verifyPayment(
  orderId: string,
  paymentId: string,
  signature?: string,
  simulateFailure = false
): Promise<{ payment: PaymentRecord; booking: Booking }> {
  return apiRequest('/api/payments/verify', {
    method: 'POST',
    body: JSON.stringify({ orderId, paymentId, signature, simulateFailure }),
    loadingLabel: 'Verifying demo payment...',
  });
}

export async function fetchPaymentForBooking(bookingId: string): Promise<PaymentRecord | null> {
  try {
    return await apiRequest<PaymentRecord>(`/api/payments/booking/${encodeURIComponent(bookingId)}`);
  } catch {
    return null;
  }
}

export async function fetchNotifications(): Promise<NotificationItem[]> {
  return apiRequest<NotificationItem[]>('/api/notifications');
}

export async function markNotificationRead(id: string): Promise<NotificationItem[]> {
  await apiRequest(`/api/notifications/${encodeURIComponent(id)}/read`, {
    method: 'PUT',
  });
  return fetchNotifications();
}

export async function markAllNotificationsRead(): Promise<NotificationItem[]> {
  await apiRequest('/api/notifications/read-all', { method: 'PUT' });
  return fetchNotifications();
}

export async function fetchUnreadCount(): Promise<{ count: number }> {
  return apiRequest<{ count: number }>('/api/notifications/unread-count');
}

// Ticket-related functions
export async function generateQrToken(bookingId: string): Promise<{ token: string; qrUrl: string }> {
  return apiRequest<{ token: string; qrUrl: string }>(`/api/tickets/bookings/${encodeURIComponent(bookingId)}/qr`, {
    method: 'POST',
    loadingLabel: 'Generating ticket QR code...',
  });
}

export async function fetchQrCodeImage(bookingId: string): Promise<Blob> {
  const response = await fetch(`/api/tickets/bookings/${encodeURIComponent(bookingId)}/qr-image`, {
    credentials: 'include',
  });
  if (!response.ok) {
    throw new Error('Failed to load QR code');
  }
  return response.blob();
}

export async function downloadTicketPdf(bookingId: string): Promise<Blob> {
  const response = await fetch(`/api/tickets/bookings/${encodeURIComponent(bookingId)}/pdf`, {
    credentials: 'include',
  });
  if (!response.ok) {
    throw new Error('Failed to download ticket PDF');
  }
  return response.blob();
}

export async function verifyTicketToken(token: string): Promise<{
  status: 'VALID' | 'CANCELLED' | 'INVALID' | 'PENDING';
  isDemo: boolean;
  bookingReference?: string;
  category?: string;
  travelDate?: string;
  bookingStatus?: string;
}> {
  return apiRequest(`/api/tickets/verify/${encodeURIComponent(token)}`);
}
