import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { AdminPaymentMonitoring } from '../AdminPaymentMonitoring';
import { Payment } from '../../../types/payment';

describe('AdminPaymentMonitoring Component', () => {
  const mockPayments: Payment[] = [
    {
      id: 'payment1',
      bookingId: 'booking1',
      userId: 'user1',
      bookingReference: 'HT-DEMO-ABCD1234',
      amount: 1000,
      status: 'TEST_CAPTURED',
      paymentMode: 'card',
      providerOrderId: 'order_123',
      providerPaymentId: 'pay_123',
      gateway: 'RAZORPAY',
      amountInPaise: 100000,
      currency: 'INR',
      createdAt: '2024-01-01T00:00:00',
      updatedAt: '2024-01-01T00:00:00',
    },
    {
      id: 'payment2',
      bookingId: 'booking2',
      userId: 'user2',
      bookingReference: 'HT-DEMO-XYZ5678',
      amount: 500,
      status: 'TEST_FAILED',
      paymentMode: 'upi',
      providerOrderId: 'order_456',
      providerPaymentId: 'pay_456',
      gateway: 'RAZORPAY',
      amountInPaise: 50000,
      currency: 'INR',
      createdAt: '2024-01-02T00:00:00',
      updatedAt: '2024-01-02T00:00:00',
    },
  ];

  const mockRefresh = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the payment activity dashboard and refresh action', () => {
    render(<AdminPaymentMonitoring payments={mockPayments} onRefresh={mockRefresh} />);

    expect(screen.getByRole('heading', { name: 'Payment activity' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Refresh transactions' })).toBeInTheDocument();
  });

  it('renders TEST MODE banner', () => {
    render(<AdminPaymentMonitoring payments={mockPayments} onRefresh={mockRefresh} />);

    expect(screen.getByRole('note')).toHaveTextContent('TEST / DEMO MODE');
    expect(screen.getByRole('note')).toHaveTextContent('No live revenue is represented here.');
  });

  it('renders status filter dropdown', () => {
    render(<AdminPaymentMonitoring payments={mockPayments} onRefresh={mockRefresh} />);

    expect(screen.getByLabelText('Filter payment status')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'All statuses' })).toBeInTheDocument();
  });

  it('renders search input', () => {
    render(<AdminPaymentMonitoring payments={mockPayments} onRefresh={mockRefresh} />);

    expect(screen.getByLabelText('Search payments')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Reference, order, user...')).toBeInTheDocument();
  });

  it('renders payment table with data', () => {
    render(<AdminPaymentMonitoring payments={mockPayments} onRefresh={mockRefresh} />);

    expect(screen.getByText('HT-DEMO-ABCD1234')).toBeInTheDocument();
    expect(screen.getByText('HT-DEMO-XYZ5678')).toBeInTheDocument();
    expect(screen.getByText('user1')).toBeInTheDocument();
    expect(screen.getByText('user2')).toBeInTheDocument();
    expect(screen.getByText('order_123')).toBeInTheDocument();
    expect(screen.getByText('pay_123')).toBeInTheDocument();
  });

  it('filters payments by status', () => {
    render(<AdminPaymentMonitoring payments={mockPayments} onRefresh={mockRefresh} />);

    const filterSelect = screen.getByLabelText('Filter payment status');
    fireEvent.change(filterSelect, { target: { value: 'TEST_CAPTURED' } });

    // Only captured payment should be visible
    expect(screen.getByText('HT-DEMO-ABCD1234')).toBeInTheDocument();
    expect(screen.queryByText('HT-DEMO-XYZ5678')).not.toBeInTheDocument();
  });

  it('filters payments by search term', () => {
    render(<AdminPaymentMonitoring payments={mockPayments} onRefresh={mockRefresh} />);

    const searchInput = screen.getByLabelText('Search payments');
    fireEvent.change(searchInput, { target: { value: 'ABCD' } });

    // Only matching payment should be visible
    expect(screen.getByText('HT-DEMO-ABCD1234')).toBeInTheDocument();
    expect(screen.queryByText('HT-DEMO-XYZ5678')).not.toBeInTheDocument();
  });

  it('renders summary metrics from payment statuses', () => {
    render(<AdminPaymentMonitoring payments={mockPayments} onRefresh={mockRefresh} />);

    expect(screen.getByText('Captured volume')).toBeInTheDocument();
    expect(screen.getByText('1 successful')).toBeInTheDocument();
    expect(screen.getByText('Failed')).toBeInTheDocument();
    expect(screen.getByText('Needs review')).toBeInTheDocument();
  });

  it('calls refresh callback when refresh button clicked', () => {
    render(<AdminPaymentMonitoring payments={mockPayments} onRefresh={mockRefresh} />);

    fireEvent.click(screen.getByRole('button', { name: 'Refresh transactions' }));

    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  it('does not expose sensitive payment details', () => {
    render(<AdminPaymentMonitoring payments={mockPayments} onRefresh={mockRefresh} />);

    // Ensure key secret or webhook secret is not displayed
    expect(screen.queryByText(/secret/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/key/i)).not.toBeInTheDocument();
  });

  it('shows no data message when no payments match filter', () => {
    render(<AdminPaymentMonitoring payments={[]} onRefresh={mockRefresh} />);

    expect(screen.getByText('No payment records match these filters.')).toBeInTheDocument();
  });

  it('renders correct status badges', () => {
    render(<AdminPaymentMonitoring payments={mockPayments} onRefresh={mockRefresh} />);

    expect(screen.getAllByText('CAPTURED')).toHaveLength(2);
    expect(screen.getAllByText('FAILED')).toHaveLength(2);
  });

  it('opens transaction details when a payment row is selected', () => {
    render(<AdminPaymentMonitoring payments={mockPayments} onRefresh={mockRefresh} />);

    fireEvent.click(screen.getByRole('row', { name: 'View payment HT-DEMO-ABCD1234' }));

    expect(screen.getByRole('complementary', { name: 'Payment details' })).toBeInTheDocument();
    expect(screen.getByText('RAZORPAY')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close payment details' })).toBeInTheDocument();
  });
});
