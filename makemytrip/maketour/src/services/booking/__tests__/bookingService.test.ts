import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '../../mock-api/apiClient';
import { initiatePayment } from '../bookingService';

vi.mock('../../mock-api/apiClient', () => ({
  apiRequest: vi.fn(),
}));

describe('initiatePayment', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('uses the backend providerOrderId when preparing demo payment verification', async () => {
    vi.mocked(apiRequest).mockResolvedValue({
      payment: {
        id: 'payment-id',
        bookingId: 'booking-id',
        gateway: 'DEMO_SANDBOX',
        providerOrderId: 'order-id',
        amount: 1250,
        currency: 'INR',
        status: 'INITIATED',
      },
      razorpayConfigured: false,
      note: 'Demo mode',
    });

    const result = await initiatePayment('booking-id');

    expect(result.payment.orderId).toBe('order-id');
  });

  it('reports an actionable error when the backend omits the payment order ID', async () => {
    vi.mocked(apiRequest).mockResolvedValue({
      payment: {
        id: 'payment-id',
        bookingId: 'booking-id',
        gateway: 'DEMO_SANDBOX',
        amount: 1250,
        currency: 'INR',
        status: 'INITIATED',
      },
      razorpayConfigured: false,
      note: 'Demo mode',
    });

    await expect(initiatePayment('booking-id')).rejects.toThrow(
      'The payment service did not return an order ID.'
    );
  });
});
