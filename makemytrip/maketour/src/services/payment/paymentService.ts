import axios from 'axios';
import { RazorpayOrderResponse, RazorpayVerifyRequest, Payment, PaymentStatusResponse } from '../../types/payment';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export const paymentService = {
  // Create Razorpay order
  createOrder: async (bookingId: string, idempotencyKey?: string): Promise<RazorpayOrderResponse> => {
    const response = await axios.post(`${API_BASE}/api/payments/razorpay/orders`, {
      bookingId,
      idempotencyKey,
    }, {
      withCredentials: true,
      headers: {
        'Content-Type': 'application/json',
      },
    });
    return response.data;
  },

  // Verify payment
  verifyPayment: async (data: RazorpayVerifyRequest): Promise<any> => {
    const response = await axios.post(`${API_BASE}/api/payments/razorpay/verify`, data, {
      withCredentials: true,
      headers: {
        'Content-Type': 'application/json',
      },
    });
    return response.data;
  },

  // Get payment status for booking
  getPaymentStatus: async (bookingId: string): Promise<PaymentStatusResponse> => {
    const response = await axios.get(`${API_BASE}/api/payments/razorpay/payments/${bookingId}`, {
      withCredentials: true,
    });
    return response.data;
  },

  // Get payment history
  getPaymentHistory: async (): Promise<Payment[]> => {
    const response = await axios.get(`${API_BASE}/api/payments/razorpay/history`, {
      withCredentials: true,
    });
    return response.data;
  },

  // Admin: Get all payments
  getAllPayments: async (): Promise<Payment[]> => {
    const response = await axios.get(`${API_BASE}/api/payments/razorpay/admin/all`, {
      withCredentials: true,
    });
    return response.data;
  },

  // Process refund
  processRefund: async (paymentId: string, amount: number): Promise<any> => {
    const response = await axios.post(`${API_BASE}/api/payments/razorpay/refund/${paymentId}`, {
      amount,
    }, {
      withCredentials: true,
      headers: {
        'Content-Type': 'application/json',
      },
    });
    return response.data;
  },
};
