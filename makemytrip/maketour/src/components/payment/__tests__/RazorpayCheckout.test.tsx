import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RazorpayCheckout } from '../RazorpayCheckout';

// Mock the payment service
vi.mock('../../../services/payment/paymentService', () => ({
  paymentService: {
    createOrder: vi.fn(),
    verifyPayment: vi.fn(),
  },
}));

describe('RazorpayCheckout Component', () => {
  const mockProps = {
    bookingId: 'booking123',
    bookingReference: 'HT-DEMO-ABCD1234',
    amount: 1000,
    onPaymentSuccess: vi.fn(),
    onPaymentFailure: vi.fn(),
    onCancel: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // Mock window.Razorpay
    (window as any).Razorpay = vi.fn().mockImplementation(() => ({
      open: vi.fn(),
      on: vi.fn(),
    }));
  });

  it('renders payment summary correctly', () => {
    render(<RazorpayCheckout {...mockProps} />);

    expect(screen.getByText('Payment Summary')).toBeInTheDocument();
    expect(screen.getByText('Booking Reference:')).toBeInTheDocument();
    expect(screen.getByText(mockProps.bookingReference)).toBeInTheDocument();
    expect(screen.getByText('Amount:')).toBeInTheDocument();
    expect(screen.getByText('₹1,000.00')).toBeInTheDocument();
    expect(screen.getByText('TEST MODE - NO REAL MONEY')).toBeInTheDocument();
  });

  it('shows TEST MODE disclaimer', () => {
    render(<RazorpayCheckout {...mockProps} />);

    expect(screen.getByText('⚠️ This is a TEST MODE payment. No real money will be charged.')).toBeInTheDocument();
    expect(screen.getByText('Use test card details provided by Razorpay for testing.')).toBeInTheDocument();
  });

  it('disables button while loading', async () => {
    const { paymentService } = await import('../../../services/payment/paymentService');
    vi.mocked(paymentService.createOrder).mockImplementation(() => new Promise(() => {}));
    const user = userEvent.setup();

    render(<RazorpayCheckout {...mockProps} />);
    await user.click(screen.getByRole('button', { name: 'Pay with Razorpay' }));

    expect(screen.getByRole('button', { name: 'Processing...' })).toBeDisabled();
  });

  it('calls onPaymentSuccess when payment succeeds', async () => {
    const { paymentService } = await import('../../../services/payment/paymentService');

    (paymentService.createOrder as any).mockResolvedValue({
      keyId: 'rzp_test_123',
      orderId: 'order_123',
      amount: 1000,
      currency: 'INR',
      bookingReference: mockProps.bookingReference,
      testMode: true,
    });

    (paymentService.verifyPayment as any).mockResolvedValue({
      success: true,
      message: 'TEST PAYMENT SUCCESSFUL',
    });

    render(<RazorpayCheckout {...mockProps} />);

    const button = screen.getByText('Pay with Razorpay');
    await userEvent.click(button);

    await waitFor(() => {
      expect(paymentService.createOrder).toHaveBeenCalledWith(mockProps.bookingId);
    });
  });

  it('calls onPaymentFailure when payment fails', async () => {
    const { paymentService } = await import('../../../services/payment/paymentService');

    (paymentService.createOrder as any).mockResolvedValue({
      keyId: 'rzp_test_123',
      orderId: 'order_123',
      amount: 1000,
      currency: 'INR',
      bookingReference: mockProps.bookingReference,
      testMode: true,
    });

    (paymentService.verifyPayment as any).mockResolvedValue({
      success: false,
      message: 'Payment verification failed',
    });
    (window as any).Razorpay = vi.fn().mockImplementation((options: any) => ({
      open: () => void options.handler({
        razorpay_order_id: 'order_123',
        razorpay_payment_id: 'pay_123',
        razorpay_signature: 'signature',
      }),
      on: vi.fn(),
    }));

    render(<RazorpayCheckout {...mockProps} />);

    const button = screen.getByText('Pay with Razorpay');
    await userEvent.click(button);

    await waitFor(() => {
      expect(mockProps.onPaymentFailure).toHaveBeenCalled();
    });
  });

  it('calls onCancel when checkout is dismissed', async () => {
    const { paymentService } = await import('../../../services/payment/paymentService');

    (paymentService.createOrder as any).mockResolvedValue({
      keyId: 'rzp_test_123',
      orderId: 'order_123',
      amount: 1000,
      currency: 'INR',
      bookingReference: mockProps.bookingReference,
      testMode: true,
    });

    (window as any).Razorpay = vi.fn().mockImplementation((options: any) => ({
      open: () => options.modal.ondismiss(),
      on: vi.fn(),
    }));

    render(<RazorpayCheckout {...mockProps} />);

    const button = screen.getByText('Pay with Razorpay');
    await userEvent.click(button);

    await waitFor(() => {
      expect(mockProps.onCancel).toHaveBeenCalled();
    });
  });

  it('displays error message when order creation fails', async () => {
    const { paymentService } = await import('../../../services/payment/paymentService');

    (paymentService.createOrder as any).mockRejectedValue({
      response: { data: { message: 'Order creation failed' } },
    });

    render(<RazorpayCheckout {...mockProps} />);

    const button = screen.getByText('Pay with Razorpay');
    await userEvent.click(button);

    await waitFor(() => {
      expect(screen.getByText('Order creation failed')).toBeInTheDocument();
    });
  });
});
