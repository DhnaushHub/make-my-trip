package com.makemytrip.makemytrip.services;

import com.fasterxml.jackson.databind.JsonNode;
import com.makemytrip.makemytrip.config.RazorpayProperties;
import com.makemytrip.makemytrip.models.Booking;
import com.makemytrip.makemytrip.models.Payment;
import com.makemytrip.makemytrip.repositories.BookingRepository;
import com.makemytrip.makemytrip.repositories.PaymentRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Service for reconciling payment status with provider to handle interrupted flows.
 * Supports recovery from scenarios where:
 * - Customer closes browser after provider payment succeeds
 * - Webhook arrives before checkout verification
 * - Checkout verification arrives before webhook
 * - Provider API request times out
 * - Database update fails after provider payment succeeds
 */
@Service
public class PaymentReconciliationService {

    private static final Logger logger = LoggerFactory.getLogger(PaymentReconciliationService.class);

    private final RazorpayService razorpayService;
    private final RazorpayProperties razorpayProperties;
    private final PaymentRepository paymentRepository;
    private final BookingRepository bookingRepository;
    private final PaymentStateMachine paymentStateMachine;

    public PaymentReconciliationService(
            RazorpayService razorpayService,
            RazorpayProperties razorpayProperties,
            PaymentRepository paymentRepository,
            BookingRepository bookingRepository,
            PaymentStateMachine paymentStateMachine
    ) {
        this.razorpayService = razorpayService;
        this.razorpayProperties = razorpayProperties;
        this.paymentRepository = paymentRepository;
        this.bookingRepository = bookingRepository;
        this.paymentStateMachine = paymentStateMachine;
    }

    /**
     * Reconcile payment status by checking with provider.
     * Use this when payment flow may have been interrupted.
     *
     * @param providerOrderId The Razorpay order ID
     * @param userId The user ID (for ownership verification)
     * @return Reconciliation result with current status
     */
    public Map<String, Object> reconcilePayment(String providerOrderId, String userId) {
        if (!razorpayProperties.isConfigured()) {
            throw new IllegalStateException("Razorpay is not configured. Cannot reconcile payments.");
        }

        // Find payment by provider order ID
        Payment payment = paymentRepository.findByProviderOrderId(providerOrderId)
                .orElseThrow(() -> new IllegalArgumentException("Payment order not found"));

        // Verify ownership
        if (!payment.getUserId().equals(userId)) {
            throw new IllegalArgumentException("You can only reconcile your own payments.");
        }

        // If already in terminal state, no reconciliation needed
        if (paymentStateMachine.isTerminalState(payment.getStatus())) {
            logger.info("Payment {} already in terminal state {}, no reconciliation needed", providerOrderId, payment.getStatus());
            return Map.of(
                    "status", "already_terminal",
                    "paymentStatus", payment.getStatus(),
                    "message", "Payment is already in a terminal state"
            );
        }

        // If already captured, but booking not updated, handle that
        if ("TEST_CAPTURED".equals(payment.getStatus())) {
            logger.info("Payment {} is captured, checking booking status", providerOrderId);
            Booking booking = bookingRepository.findById(payment.getBookingId()).orElse(null);
            if (booking != null && !"TEST_VERIFIED".equals(booking.getPaymentStatus())) {
                // Update booking to match payment status
                booking.setPaymentId(payment.getProviderPaymentId());
                booking.setPaymentStatus("TEST_VERIFIED");
                booking.setStatus("CONFIRMED");
                booking.setUpdatedAt(LocalDateTime.now());
                bookingRepository.save(booking);
                logger.info("Updated booking {} to match captured payment {}", booking.getId(), providerOrderId);
            }
            return Map.of(
                    "status", "reconciled",
                    "paymentStatus", payment.getStatus(),
                    "message", "Payment was already captured, booking status updated"
            );
        }

        // Fetch current status from provider
        if (payment.getProviderPaymentId() != null) {
            try {
                Map<String, Object> providerStatus = razorpayService.fetchPaymentStatus(payment.getProviderPaymentId());
                String providerPaymentStatus = (String) providerStatus.get("status");
                boolean captured = (Boolean) providerStatus.get("captured");

                // Provider shows captured but we don't have it captured
                if (captured && "captured".equalsIgnoreCase(providerPaymentStatus)) {
                    logger.info("Provider shows payment {} as captured, updating local status", payment.getProviderPaymentId());

                    // Validate state transition
                    paymentStateMachine.transition(payment.getStatus(), "TEST_CAPTURED");

                    payment.setStatus("TEST_CAPTURED");
                    payment.setCapturedAt(LocalDateTime.now());
                    payment.setUpdatedAt(LocalDateTime.now());
                    paymentRepository.save(payment);

                    // Update booking
                    Booking booking = bookingRepository.findById(payment.getBookingId()).orElse(null);
                    if (booking != null) {
                        booking.setPaymentId(payment.getProviderPaymentId());
                        booking.setPaymentStatus("TEST_VERIFIED");
                        booking.setStatus("CONFIRMED");
                        booking.setUpdatedAt(LocalDateTime.now());
                        bookingRepository.save(booking);
                    }

                    return Map.of(
                            "status", "reconciled",
                            "paymentStatus", "TEST_CAPTURED",
                            "message", "Payment was captured by provider, local status updated"
                    );
                }

                // Provider shows failed
                if ("failed".equalsIgnoreCase(providerPaymentStatus)) {
                    logger.info("Provider shows payment {} as failed, updating local status", payment.getProviderPaymentId());

                    paymentStateMachine.transition(payment.getStatus(), "TEST_FAILED");

                    payment.setStatus("TEST_FAILED");
                    payment.setFailureCode("RECONCILED");
                    payment.setFailureReason("Payment failed according to provider");
                    payment.setVerifiedAt(LocalDateTime.now());
                    payment.setUpdatedAt(LocalDateTime.now());
                    paymentRepository.save(payment);

                    return Map.of(
                            "status", "reconciled",
                            "paymentStatus", "TEST_FAILED",
                            "message", "Payment failed according to provider"
                    );
                }

                // Provider shows pending/authorized
                return Map.of(
                        "status", "pending",
                        "paymentStatus", payment.getStatus(),
                        "providerStatus", providerPaymentStatus,
                        "message", "Payment is still pending with provider"
                );

            } catch (Exception e) {
                logger.error("Failed to fetch provider status for payment {}", payment.getProviderPaymentId(), e);
                return Map.of(
                        "status", "error",
                        "message", "Failed to fetch provider status: " + e.getMessage()
                );
            }
        }

        // No provider payment ID yet, payment was never completed
        return Map.of(
                "status", "incomplete",
                "paymentStatus", payment.getStatus(),
                "message", "Payment was never completed with provider"
        );
    }

    /**
     * Find stale payments that may need reconciliation.
     * Payments in non-terminal state for more than a specified time.
     *
     * @param hoursThreshold Hours since payment creation
     * @return List of payments that may need reconciliation
     */
    public List<Payment> findStalePayments(int hoursThreshold) {
        LocalDateTime cutoff = LocalDateTime.now().minusHours(hoursThreshold);
        List<String> terminalStates = List.of("TEST_CAPTURED", "TEST_FAILED", "TEST_CANCELLED", "TEST_REFUNDED");
        return paymentRepository.findByStatusNotInAndCreatedAtBefore(terminalStates, cutoff);
    }

    /**
     * Reconcile stale payments (admin/background operation).
     *
     * @param hoursThreshold Hours since payment creation
     * @return Reconciliation summary
     */
    public Map<String, Object> reconcileStalePayments(int hoursThreshold) {
        List<Payment> stalePayments = findStalePayments(hoursThreshold);

        int reconciled = 0;
        int failed = 0;
        int skipped = 0;

        for (Payment payment : stalePayments) {
            try {
                // Use admin context - bypass ownership check for background reconciliation
                // In production, this should be called by a scheduled job with admin privileges
                if (payment.getProviderOrderId() != null) {
                    Map<String, Object> result = reconcilePaymentInternal(payment);
                    if ("reconciled".equals(result.get("status"))) {
                        reconciled++;
                    } else if ("error".equals(result.get("status"))) {
                        failed++;
                    } else {
                        skipped++;
                    }
                } else {
                    skipped++;
                }
            } catch (Exception e) {
                logger.error("Failed to reconcile payment {}", payment.getId(), e);
                failed++;
            }
        }

        return Map.of(
                "total", stalePayments.size(),
                "reconciled", reconciled,
                "failed", failed,
                "skipped", skipped
        );
    }

    /**
     * Internal reconciliation without ownership check (for admin/background use).
     */
    private Map<String, Object> reconcilePaymentInternal(Payment payment) {
        if (paymentStateMachine.isTerminalState(payment.getStatus())) {
            return Map.of("status", "already_terminal");
        }

        if (payment.getProviderPaymentId() != null) {
            try {
                Map<String, Object> providerStatus = razorpayService.fetchPaymentStatus(payment.getProviderPaymentId());
                String providerPaymentStatus = (String) providerStatus.get("status");
                boolean captured = (Boolean) providerStatus.get("captured");

                if (captured && "captured".equalsIgnoreCase(providerPaymentStatus)) {
                    paymentStateMachine.transition(payment.getStatus(), "TEST_CAPTURED");
                    payment.setStatus("TEST_CAPTURED");
                    payment.setCapturedAt(LocalDateTime.now());
                    payment.setUpdatedAt(LocalDateTime.now());
                    paymentRepository.save(payment);

                    Booking booking = bookingRepository.findById(payment.getBookingId()).orElse(null);
                    if (booking != null) {
                        booking.setPaymentId(payment.getProviderPaymentId());
                        booking.setPaymentStatus("TEST_VERIFIED");
                        booking.setStatus("CONFIRMED");
                        booking.setUpdatedAt(LocalDateTime.now());
                        bookingRepository.save(booking);
                    }

                    return Map.of("status", "reconciled");
                }

                if ("failed".equalsIgnoreCase(providerPaymentStatus)) {
                    paymentStateMachine.transition(payment.getStatus(), "TEST_FAILED");
                    payment.setStatus("TEST_FAILED");
                    payment.setFailureCode("RECONCILED");
                    payment.setFailureReason("Payment failed according to provider");
                    payment.setVerifiedAt(LocalDateTime.now());
                    payment.setUpdatedAt(LocalDateTime.now());
                    paymentRepository.save(payment);

                    return Map.of("status", "reconciled");
                }

                return Map.of("status", "pending", "providerStatus", providerPaymentStatus);

            } catch (Exception e) {
                logger.error("Failed to reconcile payment {}", payment.getId(), e);
                return Map.of("status", "error", "message", e.getMessage());
            }
        }

        return Map.of("status", "incomplete");
    }
}
