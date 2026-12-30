package com.makemytrip.makemytrip.controllers;

import com.makemytrip.makemytrip.models.Booking;
import com.makemytrip.makemytrip.models.Payment;
import com.makemytrip.makemytrip.repositories.BookingRepository;
import com.makemytrip.makemytrip.repositories.PaymentRepository;
import com.makemytrip.makemytrip.services.PaymentReconciliationService;
import com.makemytrip.makemytrip.services.PaymentStateMachine;
import com.makemytrip.makemytrip.services.RazorpayService;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/payments/razorpay")
public class RazorpayController {

    private static final Logger logger = LoggerFactory.getLogger(RazorpayController.class);

    private final RazorpayService razorpayService;
    private final BookingRepository bookingRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentStateMachine paymentStateMachine;
    private final PaymentReconciliationService paymentReconciliationService;

    public RazorpayController(
            RazorpayService razorpayService,
            BookingRepository bookingRepository,
            PaymentRepository paymentRepository,
            PaymentStateMachine paymentStateMachine,
            PaymentReconciliationService paymentReconciliationService
    ) {
        this.razorpayService = razorpayService;
        this.bookingRepository = bookingRepository;
        this.paymentRepository = paymentRepository;
        this.paymentStateMachine = paymentStateMachine;
        this.paymentReconciliationService = paymentReconciliationService;
    }

    /**
     * Create a Razorpay order for a booking
     */
    @PreAuthorize("isAuthenticated()")
    @PostMapping("/orders")
    public ResponseEntity<Map<String, Object>> createOrder(
            @RequestBody Map<String, String> request,
            Authentication authentication
    ) {
        String bookingId = request.get("bookingId");
        String idempotencyKey = request.get("idempotencyKey");
        String userId = authentication.getName();

        // Generate idempotency key if not provided
        if (idempotencyKey == null || idempotencyKey.isBlank()) {
            idempotencyKey = UUID.randomUUID().toString();
        }

        logger.info("Creating Razorpay order for booking {} user {} with idempotency key {}", bookingId, userId, idempotencyKey);
        Map<String, Object> orderData = razorpayService.createOrder(bookingId, userId, idempotencyKey);
        return ResponseEntity.ok(orderData);
    }

    /**
     * Verify Razorpay payment signature and update booking status
     */
    @PreAuthorize("isAuthenticated()")
    @PostMapping("/verify")
    public ResponseEntity<Map<String, Object>> verifyPayment(
            @RequestBody Map<String, String> request,
            Authentication authentication
    ) {
        String bookingId = request.get("bookingId");
        String orderId = request.get("razorpay_order_id");
        String paymentId = request.get("razorpay_payment_id");
        String signature = request.get("razorpay_signature");
        String userId = authentication.getName();

        // Verify booking ownership
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found"));

        if (!booking.getUserId().equals(userId)) {
            throw new IllegalArgumentException("You can only verify payments for your own bookings.");
        }

        // Verify signature
        boolean signatureValid = razorpayService.verifySignature(orderId, paymentId, signature);
        if (!signatureValid) {
            throw new IllegalArgumentException("Invalid payment signature");
        }

        // Verify order ID matches our records
        Payment payment = paymentRepository.findByProviderOrderIdAndUserId(orderId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Payment order not found"));

        // Check if payment was already verified (idempotency - prevent replay)
        if ("TEST_CAPTURED".equals(payment.getStatus()) || "TEST_REFUNDED".equals(payment.getStatus())) {
            Map<String, Object> result = new HashMap<>();
            result.put("success", true);
            result.put("message", "Payment already verified");
            result.put("bookingReference", booking.getBookingReference());
            result.put("paymentStatus", payment.getStatus());
            return ResponseEntity.ok(result);
        }

        // Fetch payment status from Razorpay to verify from provider
        Map<String, Object> paymentStatus = razorpayService.fetchPaymentStatus(paymentId);

        // Verify payment ID matches
        if (!paymentId.equals(paymentStatus.get("id"))) {
            throw new IllegalArgumentException("Payment ID mismatch");
        }

        // Verify amount matches - prevent tampering
        long expectedAmountInPaise = payment.getAmountInPaise();
        long actualAmountInPaise = (Long) paymentStatus.get("amount");
        if (expectedAmountInPaise != actualAmountInPaise) {
            throw new IllegalArgumentException("Payment amount mismatch");
        }

        // Verify currency matches
        String expectedCurrency = payment.getCurrency();
        String actualCurrency = (String) paymentStatus.get("currency");
        if (!expectedCurrency.equals(actualCurrency)) {
            throw new IllegalArgumentException("Payment currency mismatch");
        }

        // Check payment status - only captured payments should succeed
        String status = (String) paymentStatus.get("status");
        boolean captured = (Boolean) paymentStatus.get("captured");

        if (captured && ("captured".equalsIgnoreCase(status) || "authorized".equalsIgnoreCase(status))) {
            // Validate state transition before updating
            paymentStateMachine.transition(payment.getStatus(), "TEST_CAPTURED");

            // Payment was captured successfully
            payment.setProviderPaymentId(paymentId);
            payment.setPaymentMode((String) paymentStatus.get("method"));
            payment.setStatus("TEST_CAPTURED");
            payment.setVerifiedAt(java.time.LocalDateTime.now());
            payment.setCapturedAt(java.time.LocalDateTime.now());
            paymentRepository.save(payment);

            // Update booking payment status
            booking.setPaymentId(paymentId);
            booking.setPaymentStatus("TEST_VERIFIED");
            booking.setStatus("CONFIRMED");
            booking.setUpdatedAt(java.time.LocalDateTime.now());
            bookingRepository.save(booking);

            Map<String, Object> result = new HashMap<>();
            result.put("success", true);
            result.put("message", "TEST PAYMENT SUCCESSFUL – NO REAL MONEY WAS CHARGED");
            result.put("bookingReference", booking.getBookingReference());
            result.put("paymentStatus", "TEST_VERIFIED");
            return ResponseEntity.ok(result);

        } else {
            // Validate state transition before updating
            paymentStateMachine.transition(payment.getStatus(), "TEST_FAILED");

            // Payment failed or not captured
            payment.setProviderPaymentId(paymentId);
            payment.setPaymentMode((String) paymentStatus.get("method"));
            payment.setStatus("TEST_FAILED");
            payment.setFailureCode(status);
            payment.setFailureReason("Payment not captured: " + status);
            payment.setVerifiedAt(java.time.LocalDateTime.now());
            paymentRepository.save(payment);

            Map<String, Object> result = new HashMap<>();
            result.put("success", false);
            result.put("message", "Payment verification failed: " + status);
            result.put("status", status);
            return ResponseEntity.badRequest().body(result);
        }
    }

    /**
     * Get payment status for a booking
     */
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/payments/{bookingId}")
    public ResponseEntity<Map<String, Object>> getPaymentStatus(
            @PathVariable String bookingId,
            Authentication authentication
    ) {
        String userId = authentication.getName();

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found"));

        if (!booking.getUserId().equals(userId)) {
            throw new IllegalArgumentException("You can only view payments for your own bookings.");
        }

        Payment payment = paymentRepository.findTopByBookingIdAndUserIdOrderByCreatedAtDesc(bookingId, userId)
                .orElse(null);

        Map<String, Object> result = new HashMap<>();
        result.put("bookingId", bookingId);
        result.put("bookingReference", booking.getBookingReference());
        result.put("bookingPaymentStatus", booking.getPaymentStatus());
        result.put("payment", payment);
        result.put("testMode", true);

        return ResponseEntity.ok(result);
    }

    /**
     * Get payment history for user
     */
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/history")
    public ResponseEntity<List<Payment>> getPaymentHistory(Authentication authentication) {
        String userId = authentication.getName();
        List<Payment> payments = paymentRepository.findByUserIdOrderByCreatedAtDesc(userId);
        return ResponseEntity.ok(payments);
    }

    /**
     * Admin: Get all payments
     */
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/all")
    public ResponseEntity<List<Payment>> getAllPayments() {
        List<Payment> payments = paymentRepository.findAll();
        return ResponseEntity.ok(payments);
    }

    /**
     * Process refund (TEST MODE only)
     */
    @PreAuthorize("isAuthenticated()")
    @PostMapping("/refund/{paymentId}")
    public ResponseEntity<Map<String, Object>> processRefund(
            @PathVariable String paymentId,
            @RequestBody Map<String, Object> request,
            Authentication authentication
    ) {
        String userId = authentication.getName();

        Payment payment = paymentRepository.findByProviderPaymentId(paymentId)
                .orElseThrow(() -> new IllegalArgumentException("Payment not found"));

        if (!payment.getUserId().equals(userId)) {
            throw new IllegalArgumentException("You can only refund your own payments.");
        }

        double refundAmount = ((Number) request.get("amount")).doubleValue();
        Map<String, Object> result = razorpayService.processRefund(paymentId, java.math.BigDecimal.valueOf(refundAmount));

        return ResponseEntity.ok(result);
    }

    /**
     * Reconcile payment status with provider (recovery for interrupted flows)
     */
    @PreAuthorize("isAuthenticated()")
    @PostMapping("/reconcile/{providerOrderId}")
    public ResponseEntity<Map<String, Object>> reconcilePayment(
            @PathVariable String providerOrderId,
            Authentication authentication
    ) {
        String userId = authentication.getName();

        logger.info("Reconciling payment {} for user {}", providerOrderId, userId);
        Map<String, Object> result = paymentReconciliationService.reconcilePayment(providerOrderId, userId);
        return ResponseEntity.ok(result);
    }

    /**
     * Admin: Reconcile stale payments (background operation)
     */
    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/admin/reconcile-stale")
    public ResponseEntity<Map<String, Object>> reconcileStalePayments(
            @RequestParam(defaultValue = "24") int hoursThreshold
    ) {
        logger.info("Admin reconciling stale payments older than {} hours", hoursThreshold);
        Map<String, Object> result = paymentReconciliationService.reconcileStalePayments(hoursThreshold);
        return ResponseEntity.ok(result);
    }
}
