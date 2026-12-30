# Razorpay Payment Integration (TEST MODE)

This integration uses Razorpay Standard Checkout in TEST MODE only. No real payments are processed.

## Setup Instructions

### 1. Create Razorpay Test Mode Credentials

1. Go to [Razorpay Dashboard](https://dashboard.razorpay.com/)
2. Sign up or log in
3. Navigate to Settings → API Keys
4. Generate Test Mode API keys:
   - Key ID (public) - starts with `rzp_test_`
   - Key Secret (private - never share)
5. The application automatically rejects live mode configuration

### 2. Configure Environment Variables

Add the following to your `.env` file:

```bash
# Razorpay Payment Gateway (TEST MODE ONLY)
RAZORPAY_MODE=test
RAZORPAY_KEY_ID=your_test_key_id
RAZORPAY_KEY_SECRET=your_test_key_secret
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret
RAZORPAY_API_BASE_URL=https://api.razorpay.com/v1

# Rate Limiting Configuration (MongoDB-backed)
RATE_LIMIT_ENABLED=true
RATE_LIMIT_REQUESTS_PER_MINUTE=30
RATE_LIMIT_PAYMENT_REQUESTS_PER_MINUTE=10
RATE_LIMIT_BURST_CAPACITY=5
```

### 3. Configure Webhook

1. In Razorpay Dashboard, go to Settings → Webhooks
2. Add a new webhook with URL: `https://your-domain.com/api/payments/razorpay/webhook`
3. Set webhook secret (this is your `RAZORPAY_WEBHOOK_SECRET`)
4. Enable events:
   - `payment.captured`
   - `payment.failed`
   - `payment.authorized`
   - `refund.processed`
5. **Important**: Webhook endpoint must be publicly accessible for Razorpay to deliver events

### 4. Payment Flow

1. Customer creates a booking
2. Booking remains in UNPAID status
3. Customer clicks "Pay" on booking details page
4. Frontend calls `/api/payments/razorpay/orders` to create Razorpay order
5. Razorpay checkout opens with TEST MODE enabled
6. Customer completes test payment using test cards
7. Razorpay returns payment details to frontend
8. Frontend sends verification request to `/api/payments/razorpay/verify`
9. Backend verifies signature with Razorpay key secret (HMAC-SHA256)
10. Backend fetches payment status from Razorpay API to confirm
11. If valid and captured, booking status updates to CONFIRMED with TEST_VERIFIED payment status
12. Webhook events provide additional confirmation and handle edge cases

### 5. Test Cards

Use Razorpay's test cards for testing:
- Success: 4111 1111 1111 1111
- Failure: 4111 1111 1111 1111 (with any incorrect expiry or CVV)
- For more test cards, see [Razorpay Test Documentation](https://razorpay.com/docs/payment-gateway/test-card-details/)

## Important Notes

- **NO REAL MONEY**: This is TEST MODE only. No real charges are made.
- **Never use live keys**: Live mode is explicitly rejected by the application at startup.
- **Key Secret**: Never expose `RAZORPAY_KEY_SECRET` to the frontend.
- **Webhook Secret**: Used only for webhook signature verification (separate from key secret).
- **HMAC-SHA256**: Both checkout and webhook signatures use HMAC-SHA256 (not SHA-256 digest).
- **State Machine**: Payment state transitions are validated to prevent state regression.
- **Rate Limiting**: MongoDB-backed distributed rate limiting protects sensitive endpoints.
- **Webhook events**: Duplicate events are handled with idempotency checks.
- **Payment status**: TEST_VERIFIED status indicates successful test payment.
- **Admin monitoring**: Admin can view all test payments in the Payments tab.

## API Endpoints

### Customer Endpoints

- `POST /api/payments/razorpay/orders` - Create payment order (rate limited: 10/min)
- `POST /api/payments/razorpay/verify` - Verify payment signature (rate limited: 10/min)
- `GET /api/payments/razorpay/payments/{bookingId}` - Get payment status
- `GET /api/payments/razorpay/history` - Get payment history
- `POST /api/payments/razorpay/refund/{paymentId}` - Process refund (rate limited: 10/min)
- `POST /api/payments/razorpay/reconcile/{providerOrderId}` - Reconcile payment status (rate limited: 10/min)

### Admin Endpoints

- `GET /api/payments/razorpay/admin/all` - View all payments (ADMIN only)
- `POST /api/payments/razorpay/admin/reconcile-stale` - Reconcile stale payments (ADMIN only)

### Webhook Endpoint

- `POST /api/payments/razorpay/webhook` - Handle Razorpay webhooks (higher rate limit: 100/min)

## Frontend Components

- `RazorpayCheckout.tsx` - Checkout component
- `PaymentHistoryPage.tsx` - Customer payment history
- `AdminPaymentMonitoring.tsx` - Admin payment monitoring

## Security Features

- Backend-only secret storage
- HMAC-SHA256 signature verification for checkout and webhooks
- Constant-time comparison for signatures (prevents timing attacks)
- Idempotency keys for duplicate order prevention
- Booking ownership validation
- Live mode rejection at configuration level
- Payment state machine prevents state regression
- CSRF protection maintained
- JWT authentication required
- MongoDB-backed distributed rate limiting
- Provider status verification before finalizing payments

## Payment State Machine

Valid payment states:
- `TEST_CREATED` - Initial state after order creation
- `TEST_PENDING` - Payment initiated
- `TEST_AUTHORIZED` - Payment authorized by provider
- `TEST_CAPTURED` - Payment successfully captured
- `TEST_FAILED` - Payment failed
- `TEST_CANCELLED` - Payment cancelled
- `TEST_REFUND_PENDING` - Refund initiated
- `TEST_REFUNDED` - Refund completed

State transitions are enforced to prevent:
- Regression from CAPTURED to FAILED
- Regression from REFUNDED to CAPTURED
- Transition from FAILED to CAPTURED

## Rate Limiting

MongoDB-backed distributed rate limiting is implemented with atomic operations:
- Token bucket algorithm with automatic refill
- Per-user/IP rate limits by endpoint group
- Atomic operations using MongoDB `findOneAndUpdate` and `findAndModify`
- Optimistic locking to prevent race conditions
- Retry logic for concurrent request handling
- Fail-open behavior when rate limiting fails (allows request)
- Endpoint groups:
  - PAYMENT: 10 requests/minute (order creation, verification, refund, reconciliation)
  - AUTH: 30 requests/minute (login, signup, password reset)
  - WEBHOOK: 100 requests/minute (provider retries)
  - GENERAL: 30 requests/minute (all other endpoints)

## Reconciliation

Payment reconciliation service handles interrupted flows:
- Customer closes browser after provider payment succeeds
- Webhook arrives before checkout verification
- Provider API request times out
- Database update fails after provider payment succeeds

Reconciliation safely:
- Fetches provider status before creating new orders
- Validates state transitions
- Prevents duplicate processing
- Preserves provider event history
- Admin endpoint for batch reconciliation of stale payments

New reconciliation endpoints:
- `POST /api/payments/razorpay/reconcile/{providerOrderId}` - Customer-triggered reconciliation
- `POST /api/payments/razorpay/admin/reconcile-stale` - Admin batch reconciliation

## Automated Tests

Backend integration tests:
- `RazorpayPropertiesTest` - Configuration validation and TEST MODE enforcement
- `RazorpayOrderServiceTest` - Order creation scenarios, timeout handling, idempotency
- `RazorpaySignatureVerificationTest` - HMAC-SHA256 verification, constant-time comparison
- `PaymentStateMachineTest` - State transition validation, regression prevention
- `PaymentRateLimitTest` - Rate limiting behavior, token bucket algorithm
- `RazorpayWebhookTest` - Webhook processing, duplicate handling, state regression
- `RazorpayControllerTest` - Payment verification, amount/currency validation
- `RazorpayRefundTest` - Refund processing, provider verification

Frontend component tests:
- `RazorpayCheckout.test.tsx` - Checkout component behavior
- `PaymentHistoryPage.test.tsx` - Payment history display, TEST MODE indicators
- `AdminPaymentMonitoring.test.tsx` - Admin monitoring, filtering, search

## Limitations

- TEST MODE only - no live payments
- MongoDB rate limiting (fallback from Redis for simplicity)
- No multi-document MongoDB transactions
- Test refund support depends on Razorpay API availability
- Webhook endpoint must be publicly accessible with HTTPS
- Rate limit token cleanup requires scheduled job (not automated)

## Monitoring

Payment events are logged with correlation IDs:
- Order creation attempts
- Signature verification results
- Webhook processing status
- Rate limit violations
- Provider API timeouts
- Reconciliation operations

Logs exclude sensitive data:
- Never log Key Secret or Webhook Secret
- Never log raw signatures
- Never log full payment payloads
- Log only payment IDs and status codes
