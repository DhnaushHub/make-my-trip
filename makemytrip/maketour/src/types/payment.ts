export interface RazorpayOrderResponse {
  keyId: string;
  orderId: string;
  amount: number;
  currency: string;
  bookingReference: string;
  testMode: boolean;
}

export interface RazorpayVerifyRequest {
  bookingId: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface Payment {
  id: string;
  bookingId: string;
  userId: string;
  bookingReference: string;
  gateway: string;
  providerOrderId: string;
  providerPaymentId: string;
  amount: number;
  amountInPaise: number;
  currency: string;
  paymentMode: string;
  status: string;
  failureCode?: string;
  failureReason?: string;
  refundId?: string;
  refundAmount?: number;
  refundStatus?: string;
  createdAt: string;
  updatedAt: string;
  verifiedAt?: string;
  capturedAt?: string;
}

export interface PaymentStatusResponse {
  bookingId: string;
  bookingReference: string;
  bookingPaymentStatus: string;
  payment: Payment | null;
  testMode: boolean;
}
