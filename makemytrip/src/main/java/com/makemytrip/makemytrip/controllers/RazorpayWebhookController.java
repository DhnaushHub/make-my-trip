package com.makemytrip.makemytrip.controllers;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.makemytrip.makemytrip.config.RazorpayProperties;
import com.makemytrip.makemytrip.models.Booking;
import com.makemytrip.makemytrip.models.Payment;
import com.makemytrip.makemytrip.models.WebhookEvent;
import com.makemytrip.makemytrip.repositories.BookingRepository;
import com.makemytrip.makemytrip.repositories.PaymentRepository;
import com.makemytrip.makemytrip.repositories.WebhookEventRepository;
import com.makemytrip.makemytrip.security.HmacSignatureUtils;
import com.makemytrip.makemytrip.services.NotificationService;
import com.makemytrip.makemytrip.services.PaymentStateMachine;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/payments/razorpay/webhook")
public class RazorpayWebhookController {

    private static final Logger logger = LoggerFactory.getLogger(RazorpayWebhookController.class);
    private static final ObjectMapper objectMapper = new ObjectMapper();

    private final RazorpayProperties razorpayProperties;
    private final WebhookEventRepository webhookEventRepository;
    private final PaymentRepository paymentRepository;
    private final BookingRepository bookingRepository;
    private final NotificationService notificationService;
    private final PaymentStateMachine paymentStateMachine;

    public RazorpayWebhookController(
            RazorpayProperties razorpayProperties,
            WebhookEventRepository webhookEventRepository,
            PaymentRepository paymentRepository,
            BookingRepository bookingRepository,
            NotificationService notificationService,
            PaymentStateMachine paymentStateMachine
    ) {
        this.razorpayProperties = razorpayProperties;
        this.webhookEventRepository = webhookEventRepository;
        this.paymentRepository = paymentRepository;
        this.bookingRepository = bookingRepository;
        this.notificationService = notificationService;
        this.paymentStateMachine = paymentStateMachine;
    }

    @PostMapping
    public ResponseEntity<String> handleWebhook(@RequestBody String payload, @RequestHeader("X-Razorpay-Signature") String signature) {
        String correlationId = java.util.UUID.randomUUID().toString();
        logger.info("[{}] Webhook received", correlationId);

        if (!razorpayProperties.isConfigured()) {
            logger.warn("[{}] Webhook received but Razorpay is not configured", correlationId);
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body("Webhook not configured");
        }

        // Validate webhook signature - use webhook secret, not key secret
        if (!razorpayProperties.isWebhookConfigured()) {
            logger.warn("[{}] Webhook received but webhook secret is not configured", correlationId);
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body("Webhook secret not configured");
        }

        if (!verifyWebhookSignature(payload, signature)) {
            logger.warn("[{}] Invalid webhook signature received", correlationId);
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Invalid signature");
        }

        try {
            JsonNode webhookData = objectMapper.readTree(payload);
            String event = webhookData.get("event").asText();

            // Extract event ID based on event type
            String providerEventId = extractEventId(webhookData, event);
            if (providerEventId == null) {
                logger.warn("[{}] Could not extract event ID from webhook for event type: {}", correlationId, event);
                return ResponseEntity.badRequest().body("Invalid webhook payload - missing event ID");
            }

            logger.info("[{}] Processing webhook event: {} for event {}", correlationId, event, providerEventId);

            // Check for duplicate event
            Optional<WebhookEvent> existingEvent = webhookEventRepository.findByProviderEventId(providerEventId);
            if (existingEvent.isPresent()) {
                logger.info("[{}] Duplicate webhook event received: {} for event type {}", correlationId, providerEventId, event);
                return ResponseEntity.ok("Duplicate event acknowledged");
            }

            // Create webhook event record BEFORE processing
            WebhookEvent webhookEvent = new WebhookEvent();
            webhookEvent.setProviderEventId(providerEventId);
            webhookEvent.setWebhookType(event);
            webhookEvent.setPayload(payload);
            webhookEvent.setReceivedSignature(signature);
            webhookEvent.setSignatureValid(true);
            webhookEvent.setProcessed(false);
            webhookEvent.setProcessingStatus("PENDING");
            webhookEvent.setReceivedAt(LocalDateTime.now());
            webhookEventRepository.save(webhookEvent);

            // Process based on event type
            try {
                if ("payment.captured".equals(event)) {
                    processPaymentCaptured(webhookData, webhookEvent, correlationId);
                } else if ("payment.failed".equals(event)) {
                    processPaymentFailed(webhookData, webhookEvent, correlationId);
                } else if ("payment.authorized".equals(event)) {
                    processPaymentAuthorized(webhookData, webhookEvent, correlationId);
                } else if ("refund.processed".equals(event)) {
                    processRefundProcessed(webhookData, webhookEvent, correlationId);
                } else {
                    logger.info("[{}] Unhandled webhook event type: {}", correlationId, event);
                    webhookEvent.setProcessingStatus("IGNORED");
                }

                webhookEvent.setProcessed(true);
                webhookEvent.setProcessedAt(LocalDateTime.now());
                webhookEventRepository.save(webhookEvent);

                logger.info("[{}] Webhook event processed: {} for event {}", correlationId, event, providerEventId);
                return ResponseEntity.ok("Webhook processed");

            } catch (Exception processingError) {
                logger.error("[{}] Error processing webhook event {} for event {}", correlationId, event, providerEventId, processingError);
                webhookEvent.setProcessingStatus("FAILED");
                webhookEvent.setProcessingError(processingError.getMessage());
                webhookEventRepository.save(webhookEvent);
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Webhook processing failed");
            }

        } catch (Exception e) {
            logger.error("[{}] Error processing webhook", correlationId, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Webhook processing failed");
        }
    }

    /**
     * Extract event ID based on event type
     */
    private String extractEventId(JsonNode webhookData, String event) {
        try {
            if (event.startsWith("payment.")) {
                JsonNode payloadEntity = webhookData.get("payload").get("entity");
                return payloadEntity.get("id").asText();
            } else if (event.startsWith("refund.")) {
                JsonNode payloadEntity = webhookData.get("payload").get("entity");
                return payloadEntity.get("id").asText();
            }
            return null;
        } catch (Exception e) {
            logger.error("Failed to extract event ID for event type: {}", event, e);
            return null;
        }
    }

    private void processPaymentCaptured(JsonNode webhookData, WebhookEvent webhookEvent, String correlationId) {
        JsonNode payloadEntity = webhookData.get("payload").get("entity");
        String providerOrderId = payloadEntity.has("order_id") ? payloadEntity.get("order_id").asText() : null;
        String providerPaymentId = payloadEntity.get("id").asText();

        webhookEvent.setProviderOrderId(providerOrderId);
        webhookEvent.setProviderPaymentId(providerPaymentId);

        // First try to find by providerOrderId, then by providerPaymentId
        Payment payment = null;
        if (providerOrderId != null) {
            payment = paymentRepository.findByProviderOrderId(providerOrderId).orElse(null);
        }
        if (payment == null) {
            payment = paymentRepository.findByProviderPaymentId(providerPaymentId).orElse(null);
        }

        if (payment == null) {
            logger.warn("[{}] Payment not found for order: {} or payment: {}", correlationId, providerOrderId, providerPaymentId);
            webhookEvent.setProcessingStatus("PAYMENT_NOT_FOUND");
            return;
        }

        webhookEvent.setBookingId(payment.getBookingId());

        // Update payment status only if not already captured or refunded (prevent state regression)
        String currentStatus = payment.getStatus();
        if (!"TEST_CAPTURED".equals(currentStatus) && !"TEST_REFUNDED".equals(currentStatus)) {
            // Validate state transition using state machine
            try {
                paymentStateMachine.transition(currentStatus, "TEST_CAPTURED");

                payment.setProviderPaymentId(providerPaymentId);
                payment.setStatus("TEST_CAPTURED");
                payment.setCapturedAt(LocalDateTime.now());
                payment.setUpdatedAt(LocalDateTime.now());
                paymentRepository.save(payment);

                // Update booking
                Booking booking = bookingRepository.findById(payment.getBookingId()).orElse(null);
                if (booking != null) {
                    booking.setPaymentId(providerPaymentId);
                    booking.setPaymentStatus("TEST_VERIFIED");
                    booking.setStatus("CONFIRMED");
                    booking.setUpdatedAt(LocalDateTime.now());
                    bookingRepository.save(booking);

                    // Send notification
                    notificationService.createNotification(
                            payment.getUserId(),
                            "Payment Successful",
                            "Your booking " + booking.getBookingReference() + " payment was successful in TEST MODE.",
                            "SUCCESS"
                    );
                }
                webhookEvent.setProcessingStatus("PROCESSED");
                logger.info("[{}] Payment {} captured and booking updated", correlationId, providerPaymentId);
            } catch (IllegalStateException e) {
                logger.warn("[{}] Invalid state transition for payment {}: {} -> {}", correlationId, providerPaymentId, currentStatus, "TEST_CAPTURED");
                webhookEvent.setProcessingStatus("INVALID_TRANSITION");
            }
        } else {
            logger.info("[{}] Payment already in state {}, ignoring captured webhook for payment {}", correlationId, currentStatus, providerPaymentId);
            webhookEvent.setProcessingStatus("ALREADY_PROCESSED");
        }
    }

    private void processPaymentFailed(JsonNode webhookData, WebhookEvent webhookEvent, String correlationId) {
        JsonNode payloadEntity = webhookData.get("payload").get("entity");
        String providerOrderId = payloadEntity.has("order_id") ? payloadEntity.get("order_id").asText() : null;
        String providerPaymentId = payloadEntity.get("id").asText();

        webhookEvent.setProviderOrderId(providerOrderId);
        webhookEvent.setProviderPaymentId(providerPaymentId);

        // First try to find by providerOrderId, then by providerPaymentId
        Payment payment = null;
        if (providerOrderId != null) {
            payment = paymentRepository.findByProviderOrderId(providerOrderId).orElse(null);
        }
        if (payment == null) {
            payment = paymentRepository.findByProviderPaymentId(providerPaymentId).orElse(null);
        }

        if (payment == null) {
            logger.warn("[{}] Payment not found for order: {}", correlationId, providerOrderId);
            webhookEvent.setProcessingStatus("PAYMENT_NOT_FOUND");
            return;
        }

        webhookEvent.setBookingId(payment.getBookingId());

        // Only update if not already failed, captured, or refunded (prevent state regression)
        String currentStatus = payment.getStatus();
        if (!"TEST_FAILED".equals(currentStatus) && !"TEST_CAPTURED".equals(currentStatus) && !"TEST_REFUNDED".equals(currentStatus)) {
            // Validate state transition using state machine
            try {
                paymentStateMachine.transition(currentStatus, "TEST_FAILED");

                payment.setProviderPaymentId(providerPaymentId);
                payment.setStatus("TEST_FAILED");
                payment.setFailureCode(payloadEntity.has("error_code") ? payloadEntity.get("error_code").asText() : "UNKNOWN");
                payment.setFailureReason(payloadEntity.has("error_description") ? payloadEntity.get("error_description").asText() : "Unknown error");
                payment.setVerifiedAt(LocalDateTime.now());
                payment.setUpdatedAt(LocalDateTime.now());
                paymentRepository.save(payment);
                webhookEvent.setProcessingStatus("PROCESSED");
                logger.info("[{}] Payment {} marked as failed", correlationId, providerPaymentId);
            } catch (IllegalStateException e) {
                logger.warn("[{}] Invalid state transition for payment {}: {} -> {}", correlationId, providerPaymentId, currentStatus, "TEST_FAILED");
                webhookEvent.setProcessingStatus("INVALID_TRANSITION");
            }
        } else {
            logger.info("[{}] Payment already in state {}, ignoring failed webhook for payment {}", correlationId, currentStatus, providerPaymentId);
            webhookEvent.setProcessingStatus("ALREADY_PROCESSED");
        }
    }

    private void processPaymentAuthorized(JsonNode webhookData, WebhookEvent webhookEvent, String correlationId) {
        JsonNode payloadEntity = webhookData.get("payload").get("entity");
        String providerOrderId = payloadEntity.has("order_id") ? payloadEntity.get("order_id").asText() : null;
        String providerPaymentId = payloadEntity.get("id").asText();

        webhookEvent.setProviderOrderId(providerOrderId);
        webhookEvent.setProviderPaymentId(providerPaymentId);

        Payment payment = null;
        if (providerOrderId != null) {
            payment = paymentRepository.findByProviderOrderId(providerOrderId).orElse(null);
        }
        if (payment == null) {
            payment = paymentRepository.findByProviderPaymentId(providerPaymentId).orElse(null);
        }

        if (payment == null) {
            logger.warn("[{}] Payment not found for order: {}", correlationId, providerOrderId);
            webhookEvent.setProcessingStatus("PAYMENT_NOT_FOUND");
            return;
        }

        webhookEvent.setBookingId(payment.getBookingId());

        // Update to authorized if in created or pending state
        String currentStatus = payment.getStatus();
        if ("TEST_CREATED".equals(currentStatus) || "TEST_PENDING".equals(currentStatus)) {
            payment.setProviderPaymentId(providerPaymentId);
            payment.setStatus("TEST_AUTHORIZED");
            payment.setUpdatedAt(LocalDateTime.now());
            paymentRepository.save(payment);
            webhookEvent.setProcessingStatus("PROCESSED");
            logger.info("[{}] Payment {} authorized", correlationId, providerPaymentId);
        } else {
            logger.info("[{}] Payment already in state {}, ignoring authorized webhook for payment {}", correlationId, currentStatus, providerPaymentId);
            webhookEvent.setProcessingStatus("ALREADY_PROCESSED");
        }
    }

    private void processRefundProcessed(JsonNode webhookData, WebhookEvent webhookEvent, String correlationId) {
        JsonNode payloadEntity = webhookData.get("payload").get("entity");
        String providerPaymentId = payloadEntity.get("payment_id").asText();
        String refundId = payloadEntity.get("id").asText();

        webhookEvent.setProviderPaymentId(providerPaymentId);

        Payment payment = paymentRepository.findByProviderPaymentId(providerPaymentId).orElse(null);

        if (payment == null) {
            logger.warn("[{}] Payment not found for refund: {}", correlationId, providerPaymentId);
            webhookEvent.setProcessingStatus("PAYMENT_NOT_FOUND");
            return;
        }

        webhookEvent.setBookingId(payment.getBookingId());

        // Only update if not already refunded
        if (!"TEST_REFUNDED".equals(payment.getStatus())) {
            // Validate state transition using state machine
            try {
                paymentStateMachine.transition(payment.getStatus(), "TEST_REFUNDED");

                payment.setRefundId(refundId);
                payment.setRefundStatus("TEST_REFUNDED");
                payment.setStatus("TEST_REFUNDED");
                payment.setUpdatedAt(LocalDateTime.now());
                paymentRepository.save(payment);

                // Send notification
                notificationService.createNotification(
                        payment.getUserId(),
                        "Refund Processed",
                        "Refund for your booking has been processed in TEST MODE.",
                        "INFO"
                );
                webhookEvent.setProcessingStatus("PROCESSED");
                logger.info("[{}] Refund {} processed for payment {}", correlationId, refundId, providerPaymentId);
            } catch (IllegalStateException e) {
                logger.warn("[{}] Invalid state transition for payment {}: {} -> {}", correlationId, providerPaymentId, payment.getStatus(), "TEST_REFUNDED");
                webhookEvent.setProcessingStatus("INVALID_TRANSITION");
            }
        } else {
            logger.info("[{}] Payment already refunded, ignoring refund webhook for payment {}", correlationId, providerPaymentId);
            webhookEvent.setProcessingStatus("ALREADY_PROCESSED");
        }
    }

    private boolean verifyWebhookSignature(String payload, String signature) {
        if (!razorpayProperties.isWebhookConfigured()) {
            logger.error("Webhook signature verification requested but webhook secret is not configured");
            return false;
        }
        try {
            String expectedSignature = hmacSha256(payload, razorpayProperties.getWebhookSecret());
            boolean isValid = HmacSignatureUtils.constantTimeEquals(expectedSignature, signature);
            if (!isValid) {
                logger.warn("Webhook signature verification failed.");
            }
            return isValid;
        } catch (Exception e) {
            logger.error("Webhook signature verification failed", e);
            return false;
        }
    }

    private String hmacSha256(String data, String secret) throws Exception {
        javax.crypto.Mac mac = javax.crypto.Mac.getInstance("HmacSHA256");
        javax.crypto.spec.SecretKeySpec secretKeySpec = new javax.crypto.spec.SecretKeySpec(
                secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        mac.init(secretKeySpec);
        byte[] hash = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder();
        for (byte b : hash) {
            sb.append(String.format("%02x", b));
        }
        return sb.toString();
    }

}
