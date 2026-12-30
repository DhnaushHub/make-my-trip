import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { PaymentHistoryPage } from '../PaymentHistoryPage';
import { paymentService } from '../../services/payment/paymentService';

// Mock the payment service
vi.mock('../../services/payment/paymentService', () => ({
  paymentService: {
    getPaymentHistory: vi.fn(),
  },
}));

describe('PaymentHistoryPage Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state initially', () => {
    vi.mocked(paymentService.getPaymentHistory).mockImplementation(() => new Promise(() => {}));

    render(<PaymentHistoryPage />);

    expect(screen.getByText('Loading payment history...')).toBeInTheDocument();
  });

  it('renders TEST MODE banner', async () => {
    vi.mocked(paymentService.getPaymentHistory).mockResolvedValue([]);

    render(<PaymentHistoryPage />);

    await waitFor(() => {
      expect(screen.getByText('TEST MODE:')).toBeInTheDocument();
    });
  });

  it('renders empty state when no payments', async () => {
    vi.mocked(paymentService.getPaymentHistory).mockResolvedValue([]);

    render(<PaymentHistoryPage />);

    await waitFor(() => {
      expect(screen.getByText('No payment history found.')).toBeInTheDocument();
    });
  });

  it('renders payment history table', async () => {
    vi.mocked(paymentService.getPaymentHistory).mockResolvedValue([
      {
        id: 'payment1',
        bookingId: 'booking1',
        userId: 'user1',
        bookingReference: 'HT-DEMO-ABCD1234',
        gateway: 'RAZORPAY',
        providerOrderId: 'order_123',
        providerPaymentId: 'pay_123',
        amount: 1000,
        amountInPaise: 100000,
        currency: 'INR',
        status: 'TEST_CAPTURED',
        paymentMode: 'card',
        createdAt: '2024-01-01T00:00:00',
        updatedAt: '2024-01-01T00:00:00',
      },
      {
        id: 'payment2',
        bookingId: 'booking2',
        userId: 'user1',
        bookingReference: 'HT-DEMO-XYZ5678',
        gateway: 'RAZORPAY',
        providerOrderId: 'order_456',
        providerPaymentId: 'pay_456',
        amount: 500,
        amountInPaise: 50000,
        currency: 'INR',
        status: 'TEST_FAILED',
        paymentMode: 'upi',
        createdAt: '2024-01-02T00:00:00',
        updatedAt: '2024-01-02T00:00:00',
      },
    ]);

    render(<PaymentHistoryPage />);

    await waitFor(() => {
      expect(screen.getByText('HT-DEMO-ABCD1234')).toBeInTheDocument();
      expect(screen.getByText('HT-DEMO-XYZ5678')).toBeInTheDocument();
      expect(screen.getByText('₹1,000.00')).toBeInTheDocument();
      expect(screen.getByText('₹500.00')).toBeInTheDocument();
    });
  });

  it('renders error state on API failure', async () => {
    vi.mocked(paymentService.getPaymentHistory).mockRejectedValue(new Error('API Error'));

    render(<PaymentHistoryPage />);

    await waitFor(() => {
      expect(screen.getByText('Failed to load payment history')).toBeInTheDocument();
    });
  });

  it('displays correct status badges', async () => {
    vi.mocked(paymentService.getPaymentHistory).mockResolvedValue([
      {
        id: 'payment1',
        bookingId: 'booking1',
        userId: 'user1',
        bookingReference: 'HT-DEMO-ABCD1234',
        gateway: 'RAZORPAY',
        providerOrderId: 'order_123',
        providerPaymentId: 'pay_123',
        amount: 1000,
        amountInPaise: 100000,
        currency: 'INR',
        status: 'TEST_CAPTURED',
        paymentMode: 'card',
        createdAt: '2024-01-01T00:00:00',
        updatedAt: '2024-01-01T00:00:00',
      },
      {
        id: 'payment2',
        bookingId: 'booking2',
        userId: 'user1',
        bookingReference: 'HT-DEMO-XYZ5678',
        gateway: 'RAZORPAY',
        providerOrderId: 'order_456',
        providerPaymentId: 'pay_456',
        amount: 500,
        amountInPaise: 50000,
        currency: 'INR',
        status: 'TEST_FAILED',
        paymentMode: 'upi',
        createdAt: '2024-01-02T00:00:00',
        updatedAt: '2024-01-02T00:00:00',
      },
      {
        id: 'payment3',
        bookingId: 'booking3',
        userId: 'user1',
        bookingReference: 'HT-DEMO-DEF9012',
        gateway: 'RAZORPAY',
        providerOrderId: 'order_789',
        providerPaymentId: 'pay_789',
        amount: 750,
        amountInPaise: 75000,
        currency: 'INR',
        status: 'TEST_REFUNDED',
        paymentMode: 'card',
        createdAt: '2024-01-03T00:00:00',
        updatedAt: '2024-01-03T00:00:00',
      },
    ]);

    render(<PaymentHistoryPage />);

    await waitFor(() => {
      expect(screen.getByText('CAPTURED')).toBeInTheDocument();
      expect(screen.getByText('FAILED')).toBeInTheDocument();
      expect(screen.getByText('REFUNDED')).toBeInTheDocument();
    });
  });

  it('displays TEST MODE indicator', async () => {
    vi.mocked(paymentService.getPaymentHistory).mockResolvedValue([]);

    render(<PaymentHistoryPage />);

    await waitFor(() => {
      expect(screen.getByText('All payments shown are test transactions. No real money was charged.')).toBeInTheDocument();
    });
  });
});
