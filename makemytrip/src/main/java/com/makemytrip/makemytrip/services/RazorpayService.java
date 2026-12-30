package com.makemytrip.makemytrip.services;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.makemytrip.makemytrip.config.RazorpayProperties;
import com.makemytrip.makemytrip.exception.ResourceNotFoundException;
import com.makemytrip.makemytrip.models.Booking;
import com.makemytrip.makemytrip.models.Payment;
import com.makemytrip.makemytrip.repositories.BookingRepository;
import com.makemytrip.makemytrip.repositories.PaymentRepository;
import com.makemytrip.makemytrip.security.HmacSignatureUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@Service
public class RazorpayService {

    private static final Logger logger = LoggerFactory.getLogger(RazorpayService.class);
    private static final ObjectMapper objectMapper = new ObjectMapper();

    private final RazorpayProperties razorpayProperties;
    private final BookingRepository bookingRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentStateMachine paymentStateMachine;
    private RestTemplate restTemplate;

    @Autowired
    public RazorpayService(
            RazorpayProperties razorpayProperties,
            BookingRepository bookingRepository,
            PaymentRepository paymentRepository,
            PaymentStateMachine paymentStateMachine
    ) {
        this.razorpayProperties = razorpayProperties;
        this.bookingRepository = bookingRepository;
        this.paymentRepository = paymentRepository;
        this.paymentStateMachine = paymentStateMachine;
        this.restTemplate = new RestTemplate();
    }

    /**
     * Constructor for testing with custom RestTemplate
     */
    public RazorpayService(
            RazorpayProperties razorpayProperties,
            BookingRepository bookingRepository,
            PaymentRepository paymentRepository,
            PaymentStateMachine paymentStateMachine,
            RestTemplate restTemplate
    ) {
        this.razorpayProperties = razorpayProperties;
        this.bookingRepository = bookingRepository;
        this.paymentRepository = paymentRepository;
        this.paymentStateMachine = paymentStateMachine;
        this.restTemplate = restTemplate;
    }

    /**
     * Create a Razorpay order for a booking
     */
    public Map<String, Object> createOrder(String bookingId, String userId, String idempotencyKey) {
        String correlationId = java.util.UUID.randomUUID().toString();
        logger.info("[{}] Creating Razorpay order for booking {} user {}", correlationId, bookingId, userId);

        if (!razorpayProperties.isConfigured()) {
            logger.warn("[{}] Razorpay not configured, rejecting order creation", correlationId);
            throw new IllegalStateException("Razorpay is not configured. Please add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to environment variables.");
        }

        if (!razorpayProperties.isTestMode()) {
            logger.error("[{}] TEST MODE validation failed", correlationId);
            throw new IllegalStateException("Live mode is not supported in this step. Only TEST MODE is allowed.");
        }

        // Check for existing payment with same idempotency key
        if (idempotencyKey != null && !idempotencyKey.isBlank()) {
            paymentRepository.findByIdempotencyKey(idempotencyKey).ifPresent(existing -> {
                logger.warn("[{}] Duplicate idempotency key detected: {}", correlationId, idempotencyKey);
                throw new IllegalStateException("A payment with this idempotency key already exists: " + existing.getProviderOrderId());
            });
        }

        // Verify booking ownership and eligibility
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));

        if (!booking.getUserId().equals(userId)) {
            logger.warn("[{}] Ownership verification failed for booking {} user {}", correlationId, bookingId, userId);
            throw new IllegalArgumentException("You can only create payment orders for your own bookings.");
        }

        // Check if booking is eligible for payment
        String paymentStatus = booking.getPaymentStatus();
        if ("PAID".equals(paymentStatus) || "VERIFIED".equals(paymentStatus) || "DEMO_VERIFIED".equals(paymentStatus)) {
            logger.warn("[{}] Booking {} already paid with status {}", correlationId, bookingId, paymentStatus);
            throw new IllegalStateException("This booking has already been paid.");
        }

        // Use the stored booking amount
        BigDecimal amount = BigDecimal.valueOf(booking.getPrice());
        if (amount.compareTo(BigDecimal.ZERO) <= 0) {
            logger.warn("[{}] Invalid booking amount: {}", correlationId, amount);
            throw new IllegalStateException("Booking amount must be greater than zero.");
        }

        // Convert to paise (1 INR = 100 paise)
        long amountInPaise = amount.multiply(new BigDecimal("100")).longValue();

        // Create Razorpay order request
        Map<String, Object> orderRequest = new HashMap<>();
        orderRequest.put("amount", amountInPaise);
        orderRequest.put("currency", "INR");
        orderRequest.put("receipt", booking.getBookingReference());
        orderRequest.put("notes", Map.of(
                "bookingId", bookingId,
                "bookingReference", booking.getBookingReference(),
                "userId", userId,
                "correlationId", correlationId
        ));

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBasicAuth(razorpayProperties.getKeyId(), razorpayProperties.getKeySecret());

        HttpEntity<Map<String, Object>> requestEntity = new HttpEntity<>(orderRequest, headers);

        try {
            ResponseEntity<JsonNode> response = restTemplate.exchange(
                    razorpayProperties.getApiBaseUrl() + "/orders",
                    HttpMethod.POST,
                    requestEntity,
                    JsonNode.class
            );

            JsonNode responseBody = response.getBody();
            if (responseBody == null || !responseBody.has("id")) {
                logger.error("[{}] Invalid response from Razorpay API", correlationId);
                throw new RuntimeException("Invalid response from Razorpay API");
            }
            String providerOrderId = responseBody.get("id").asText();

            // Create payment record
            Payment payment = new Payment();
            payment.setBookingId(bookingId);
            payment.setUserId(userId);
            payment.setBookingReference(booking.getBookingReference());
            payment.setGateway("RAZORPAY");
            payment.setProviderOrderId(providerOrderId);
            payment.setAmount(amount);
            payment.setAmountInPaise(amountInPaise);
            payment.setCurrency("INR");
            payment.setStatus("TEST_CREATED");
            payment.setIdempotencyKey(idempotencyKey);

            // Validate state transition (from null to TEST_CREATED)
            paymentStateMachine.transition(null, payment.getStatus());

            paymentRepository.save(payment);

            logger.info("[{}] Created Razorpay order {} for booking {} user {}", correlationId, providerOrderId, bookingId, userId);

            Map<String, Object> result = new HashMap<>();
            result.put("keyId", razorpayProperties.getKeyId());
            result.put("orderId", providerOrderId);
            result.put("amount", amount);
            result.put("currency", "INR");
            result.put("bookingReference", booking.getBookingReference());
            result.put("testMode", true);

            return result;

        } catch (ResourceAccessException e) {
            logger.error("[{}] Razorpay API timeout for booking {}", correlationId, bookingId, e);
            throw new RuntimeException("Payment provider is temporarily unavailable. Please try again later.", e);
        } catch (Exception e) {
            logger.error("[{}] Failed to create Razorpay order for booking {}", correlationId, bookingId, e);
            String message = e.getMessage() != null ? e.getMessage() : "Failed to create payment order. Please try again later.";
            throw new RuntimeException("Failed to create payment order. Please try again later. " + message, e);
        }
    }

    /**
     * Verify Razorpay payment signature (checkout signature, uses key secret)
     */
    public boolean verifySignature(String orderId, String paymentId, String signature) {
        if (!razorpayProperties.isConfigured()) {
            logger.error("Signature verification requested but Razorpay is not configured");
            return false;
        }

        try {
            String data = orderId + "|" + paymentId;
            String expectedSignature = hmacSha256(data, razorpayProperties.getKeySecret());

            // Use constant-time comparison to prevent timing attacks
            boolean isValid = HmacSignatureUtils.constantTimeEquals(expectedSignature, signature);
            if (!isValid) {
                logger.warn("Checkout signature verification failed for order {}", orderId);
            }
            return isValid;
        } catch (Exception e) {
            logger.error("Signature verification failed", e);
            return false;
        }
    }

    /**
     * Fetch payment status from Razorpay API
     */
    public Map<String, Object> fetchPaymentStatus(String paymentId) {
        if (!razorpayProperties.isConfigured()) {
            throw new IllegalStateException("Razorpay is not configured.");
        }

        HttpHeaders headers = new HttpHeaders();
        headers.setBasicAuth(razorpayProperties.getKeyId(), razorpayProperties.getKeySecret());

        HttpEntity<Void> requestEntity = new HttpEntity<>(headers);

        try {
            ResponseEntity<JsonNode> response = restTemplate.exchange(
                    razorpayProperties.getApiBaseUrl() + "/payments/" + paymentId,
                    HttpMethod.GET,
                    requestEntity,
                    JsonNode.class
            );

            JsonNode responseBody = response.getBody();
            Map<String, Object> result = new HashMap<>();
            result.put("id", responseBody.get("id").asText());
            result.put("entity", responseBody.get("entity").asText());
            result.put("amount", responseBody.get("amount").asLong());
            result.put("currency", responseBody.get("currency").asText());
            result.put("status", responseBody.get("status").asText());
            result.put("order_id", responseBody.get("order_id").asText());
            result.put("method", responseBody.get("method").asText());
            result.put("captured", responseBody.get("captured").asBoolean());
            result.put("refund_status", responseBody.has("refund_status") ? responseBody.get("refund_status").asText() : null);

            return result;

        } catch (Exception e) {
            logger.error("Failed to fetch payment status for {}", paymentId, e);
            throw new RuntimeException("Failed to fetch payment status from Razorpay.", e);
        }
    }

    /**
     * Process refund (TEST MODE only)
     */
    public Map<String, Object> processRefund(String paymentId, BigDecimal refundAmount) {
        if (!razorpayProperties.isConfigured()) {
            throw new IllegalStateException("Razorpay is not configured.");
        }

        // Verify payment exists and is captured
        Payment payment = paymentRepository.findByProviderPaymentId(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found"));

        // Check if payment can be refunded using state machine
        if (!paymentStateMachine.canRefund(payment.getStatus())) {
            throw new IllegalStateException("Only captured payments can be refunded. Current status: " + payment.getStatus());
        }

        if (payment.getRefundId() != null) {
            throw new IllegalStateException("A refund has already been processed for this payment.");
        }

        // Validate refund amount doesn't exceed payment amount
        if (refundAmount.compareTo(payment.getAmount()) > 0) {
            throw new IllegalArgumentException("Refund amount cannot exceed payment amount.");
        }

        // Convert refund amount to paise
        long refundAmountInPaise = refundAmount.multiply(new BigDecimal("100")).longValue();

        Map<String, Object> refundRequest = new HashMap<>();
        refundRequest.put("amount", refundAmountInPaise);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBasicAuth(razorpayProperties.getKeyId(), razorpayProperties.getKeySecret());

        HttpEntity<Map<String, Object>> requestEntity = new HttpEntity<>(refundRequest, headers);

        try {
            ResponseEntity<JsonNode> response = restTemplate.exchange(
                    razorpayProperties.getApiBaseUrl() + "/payments/" + paymentId + "/refund",
                    HttpMethod.POST,
                    requestEntity,
                    JsonNode.class
            );

            JsonNode responseBody = response.getBody();
            if (responseBody == null || !responseBody.has("id")) {
                throw new RuntimeException("Invalid refund response from Razorpay API");
            }
            String refundId = responseBody.get("id").asText();

            // Validate state transition before updating
            paymentStateMachine.transition(payment.getStatus(), "TEST_REFUND_PENDING");

            // Update payment record to pending refund first
            payment.setRefundId(refundId);
            payment.setRefundAmount(refundAmount);
            payment.setRefundStatus("TEST_REFUND_PENDING");
            payment.setStatus("TEST_REFUND_PENDING");
            payment.setUpdatedAt(LocalDateTime.now());
            paymentRepository.save(payment);

            logger.info("Initiated refund {} for payment {} amount {}", refundId, paymentId, refundAmount);

            Map<String, Object> result = new HashMap<>();
            result.put("refundId", refundId);
            result.put("amount", refundAmount);
            result.put("status", "TEST_REFUND_PENDING");
            result.put("message", "Refund initiated. The webhook will confirm completion.");

            return result;

        } catch (ResourceAccessException e) {
            logger.error("Razorpay API timeout during refund for payment {}", paymentId, e);
            throw new RuntimeException("Payment provider is temporarily unavailable. Please try again later.", e);
        } catch (Exception e) {
            logger.error("Failed to process refund for payment {}", paymentId, e);
            throw new RuntimeException("Failed to process refund. Please try again later.", e);
        }
    }

    /**
     * HMAC-SHA256 signature generation (Razorpay requires HMAC-SHA256, not SHA-256 digest)
     */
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
