import React, { useState, useEffect } from 'react';
import { paymentService } from '../../services/payment/paymentService';
import { RazorpayOrderResponse } from '../../types/payment';
import { formatCurrencyFixed } from '../../utils/format';

declare global {
  interface Window {
    Razorpay: any;
  }
}

interface RazorpayCheckoutProps {
  bookingId: string;
  bookingReference: string;
  amount: number;
  onPaymentSuccess: () => void;
  onPaymentFailure: (error: string) => void;
  onCancel: () => void;
}

const RazorpayCheckout: React.FC<RazorpayCheckoutProps> = ({
  bookingId,
  bookingReference,
  amount,
  onPaymentSuccess,
  onPaymentFailure,
  onCancel,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderData, setOrderData] = useState<RazorpayOrderResponse | null>(null);

  const loadRazorpayScript = (): Promise<void> => {
    if (window.Razorpay) return Promise.resolve();

    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve();
      script.onerror = () => {
        script.remove();
        reject(new Error('Unable to load Razorpay checkout. Please try again.'));
      };
      document.body.appendChild(script);
    });
  };

  const initiatePayment = async () => {
    try {
      setLoading(true);
      setError(null);

      // Load Razorpay script
      await loadRazorpayScript();

      // Create order
      const order = await paymentService.createOrder(bookingId);
      setOrderData(order);

      // Initialize Razorpay checkout
      const options = {
        key: order.keyId,
        amount: order.amount * 100, // Convert to paise
        currency: order.currency,
        name: 'MakeMyTrip Demo',
        description: `Booking: ${order.bookingReference}`,
        order_id: order.orderId,
        handler: async (response: any) => {
          try {
            // Verify payment on backend
            const verifyResponse = await paymentService.verifyPayment({
              bookingId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });

            if (verifyResponse.success) {
              onPaymentSuccess();
            } else {
              onPaymentFailure(verifyResponse.message || 'Payment verification failed');
            }
          } catch (err) {
            onPaymentFailure('Payment verification failed. Please contact support.');
          }
        },
        prefill: {
          name: '',
          email: '',
          contact: '',
        },
        theme: {
          color: '#e73e37',
        },
        modal: {
          ondismiss: () => {
            onCancel();
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
      setLoading(false);

    } catch (err: any) {
      console.error('Payment initiation error:', err);
      setError(
        err?.response?.data?.message ||
          (err instanceof Error ? err.message : 'Failed to initiate payment. Please try again.')
      );
      setLoading(false);
    }
  };

  return (
    <div className="razorpay-checkout">
      <div className="checkout-summary">
        <h3>Payment Summary</h3>
        <div className="summary-row">
          <span>Booking Reference:</span>
          <span>{bookingReference}</span>
        </div>
        <div className="summary-row">
          <span>Amount:</span>
          <span>{formatCurrencyFixed(amount)}</span>
        </div>
        <div className="test-mode-badge">
          TEST MODE - NO REAL MONEY
        </div>
      </div>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      <button
        className="pay-button"
        onClick={initiatePayment}
        disabled={loading}
      >
        {loading ? 'Processing...' : 'Pay with Razorpay'}
      </button>

      <div className="payment-disclaimer">
        <p>⚠️ This is a TEST MODE payment. No real money will be charged.</p>
        <p>Use test card details provided by Razorpay for testing.</p>
      </div>
    </div>
  );
};

export { RazorpayCheckout };
