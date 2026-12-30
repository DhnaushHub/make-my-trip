package com.makemytrip.makemytrip.controllers;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.makemytrip.makemytrip.config.RazorpayProperties;
import com.makemytrip.makemytrip.models.Booking;
import com.makemytrip.makemytrip.models.Payment;
import com.makemytrip.makemytrip.models.WebhookEvent;
import com.makemytrip.makemytrip.repositories.BookingRepository;
import com.makemytrip.makemytrip.repositories.PaymentRepository;
import com.makemytrip.makemytrip.repositories.WebhookEventRepository;
import com.makemytrip.makemytrip.services.NotificationService;
import com.makemytrip.makemytrip.services.PaymentStateMachine;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;
import static org.mockito.Mockito.lenient;

/**
 * Tests for Razorpay webhook handling.
 */
@ExtendWith(MockitoExtension.class)
public class RazorpayWebhookTest {

    private RazorpayWebhookController webhookController;
    private RazorpayProperties razorpayProperties;
    private WebhookEventRepository webhookEventRepository;
    private PaymentRepository paymentRepository;
    private BookingRepository bookingRepository;
    private NotificationService notificationService;
    private PaymentStateMachine paymentStateMachine;

    private ObjectMapper objectMapper = new ObjectMapper();
    private String webhookSecret = "webhook_secret_12345";

    @BeforeEach
    public void setUp() {
        razorpayProperties = mock(RazorpayProperties.class);
        webhookEventRepository = mock(WebhookEventRepository.class);
        paymentRepository = mock(PaymentRepository.class);
        bookingRepository = mock(BookingRepository.class);
        notificationService = mock(NotificationService.class);
        paymentStateMachine = mock(PaymentStateMachine.class);

        webhookController = new RazorpayWebhookController(
                razorpayProperties,
                webhookEventRepository,
                paymentRepository,
                bookingRepository,
                notificationService,
                paymentStateMachine
        );
    }

    @Test
    public void testValidWebhookSignatureAccepted() throws Exception {
        lenient().when(razorpayProperties.isConfigured()).thenReturn(true);
        lenient().when(razorpayProperties.isWebhookConfigured()).thenReturn(true);
        lenient().when(razorpayProperties.getWebhookSecret()).thenReturn(webhookSecret);

        String payload = createWebhookPayload("payment.captured", "pay_12345678", "order_12345678");
        String signature = generateHmacSha256(payload, webhookSecret);

        lenient().when(webhookEventRepository.findByProviderEventId("pay_12345678")).thenReturn(Optional.empty());
        lenient().when(paymentRepository.findByProviderOrderId("order_12345678")).thenReturn(Optional.empty());
        lenient().when(paymentRepository.findByProviderPaymentId("pay_12345678")).thenReturn(Optional.empty());

        ResponseEntity<String> response = webhookController.handleWebhook(payload, signature);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals("Webhook processed", response.getBody());
        // Webhook is saved twice (once initially, once to mark processed)
        verify(webhookEventRepository, times(2)).save(any(WebhookEvent.class));
    }

    @Test
    public void testInvalidWebhookSignatureRejected() throws Exception {
        lenient().when(razorpayProperties.isConfigured()).thenReturn(true);
        lenient().when(razorpayProperties.isWebhookConfigured()).thenReturn(true);
        lenient().when(razorpayProperties.getWebhookSecret()).thenReturn(webhookSecret);

        String payload = createWebhookPayload("payment.captured", "pay_12345678", "order_12345678");
        String invalidSignature = "invalid_signature";

        ResponseEntity<String> response = webhookController.handleWebhook(payload, invalidSignature);

        assertEquals(HttpStatus.UNAUTHORIZED, response.getStatusCode());
        assertEquals("Invalid signature", response.getBody());
        verify(webhookEventRepository, never()).save(any());
    }

    @Test
    public void testWebhookRejectedWhenNotConfigured() {
        lenient().when(razorpayProperties.isConfigured()).thenReturn(false);

        ResponseEntity<String> response = webhookController.handleWebhook("payload", "signature");

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, response.getStatusCode());
    }

    @Test
    public void testWebhookRejectedWhenWebhookSecretNotConfigured() {
        lenient().when(razorpayProperties.isConfigured()).thenReturn(true);
        lenient().when(razorpayProperties.isWebhookConfigured()).thenReturn(false);

        ResponseEntity<String> response = webhookController.handleWebhook("payload", "signature");

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, response.getStatusCode());
    }

    @Test
    public void testDuplicateWebhookIdempotentlyAcknowledged() throws Exception {
        lenient().when(razorpayProperties.isConfigured()).thenReturn(true);
        lenient().when(razorpayProperties.isWebhookConfigured()).thenReturn(true);
        lenient().when(razorpayProperties.getWebhookSecret()).thenReturn(webhookSecret);

        String payload = createWebhookPayload("payment.captured", "pay_12345678", "order_12345678");
        String signature = generateHmacSha256(payload, webhookSecret);

        WebhookEvent existingEvent = new WebhookEvent();
        lenient().when(webhookEventRepository.findByProviderEventId("pay_12345678")).thenReturn(Optional.of(existingEvent));

        ResponseEntity<String> response = webhookController.handleWebhook(payload, signature);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals("Duplicate event acknowledged", response.getBody());
        verify(webhookEventRepository, never()).save(any());
    }

    @Test
    public void testPaymentCapturedEventProcessed() throws Exception {
        lenient().when(razorpayProperties.isConfigured()).thenReturn(true);
        lenient().when(razorpayProperties.isWebhookConfigured()).thenReturn(true);
        lenient().when(razorpayProperties.getWebhookSecret()).thenReturn(webhookSecret);

        String payload = createWebhookPayload("payment.captured", "pay_12345678", "order_12345678");
        String signature = generateHmacSha256(payload, webhookSecret);

        lenient().when(webhookEventRepository.findByProviderEventId("pay_12345678")).thenReturn(Optional.empty());

        Payment payment = new Payment();
        payment.setId("payment123");
        payment.setBookingId("booking123");
        payment.setUserId("user123");
        payment.setStatus("TEST_AUTHORIZED");
        lenient().when(paymentRepository.findByProviderOrderId("order_12345678")).thenReturn(Optional.of(payment));

        Booking booking = new Booking();
        booking.setId("booking123");
        booking.setBookingReference("HT-DEMO-ABCD1234");
        lenient().when(bookingRepository.findById("booking123")).thenReturn(Optional.of(booking));

        lenient().doNothing().when(paymentStateMachine).transition(anyString(), anyString());

        ResponseEntity<String> response = webhookController.handleWebhook(payload, signature);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        verify(paymentRepository).save(any(Payment.class));
        verify(bookingRepository).save(any(Booking.class));
        verify(notificationService).createNotification(anyString(), anyString(), anyString(), anyString());
    }

    @Test
    public void testPaymentFailedEventProcessed() throws Exception {
        lenient().when(razorpayProperties.isConfigured()).thenReturn(true);
        lenient().when(razorpayProperties.isWebhookConfigured()).thenReturn(true);
        lenient().when(razorpayProperties.getWebhookSecret()).thenReturn(webhookSecret);

        String payload = createWebhookPayload("payment.failed", "pay_12345678", "order_12345678");
        String signature = generateHmacSha256(payload, webhookSecret);

        lenient().when(webhookEventRepository.findByProviderEventId("pay_12345678")).thenReturn(Optional.empty());

        Payment payment = new Payment();
        payment.setId("payment123");
        payment.setBookingId("booking123");
        payment.setStatus("TEST_AUTHORIZED");
        lenient().when(paymentRepository.findByProviderOrderId("order_12345678")).thenReturn(Optional.of(payment));

        lenient().doNothing().when(paymentStateMachine).transition(anyString(), anyString());

        ResponseEntity<String> response = webhookController.handleWebhook(payload, signature);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        verify(paymentRepository).save(any(Payment.class));
    }

    @Test
    public void testRefundProcessedEvent() throws Exception {
        lenient().when(razorpayProperties.isConfigured()).thenReturn(true);
        lenient().when(razorpayProperties.isWebhookConfigured()).thenReturn(true);
        lenient().when(razorpayProperties.getWebhookSecret()).thenReturn(webhookSecret);

        // Refund event has different structure
        ObjectNode payloadNode = objectMapper.createObjectNode();
        payloadNode.put("event", "refund.processed");
        ObjectNode payload = objectMapper.createObjectNode();
        ObjectNode entity = objectMapper.createObjectNode();
        entity.put("id", "refund_12345678");
        entity.put("payment_id", "pay_12345678");
        payload.set("entity", entity);
        payloadNode.set("payload", payload);

        String payloadString = objectMapper.writeValueAsString(payloadNode);
        String signature = generateHmacSha256(payloadString, webhookSecret);

        lenient().when(webhookEventRepository.findByProviderEventId("refund_12345678")).thenReturn(Optional.empty());

        Payment payment = new Payment();
        payment.setId("payment123");
        payment.setBookingId("booking123");
        payment.setUserId("user123");
        payment.setStatus("TEST_REFUND_PENDING");
        lenient().when(paymentRepository.findByProviderPaymentId("pay_12345678")).thenReturn(Optional.of(payment));

        lenient().doNothing().when(paymentStateMachine).transition(anyString(), anyString());

        ResponseEntity<String> response = webhookController.handleWebhook(payloadString, signature);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        verify(paymentRepository).save(any(Payment.class));
    }

    @Test
    public void testStateRegressionPreventedForCapturedPayment() throws Exception {
        lenient().when(razorpayProperties.isConfigured()).thenReturn(true);
        lenient().when(razorpayProperties.isWebhookConfigured()).thenReturn(true);
        lenient().when(razorpayProperties.getWebhookSecret()).thenReturn(webhookSecret);

        String payload = createWebhookPayload("payment.failed", "pay_12345678", "order_12345678");
        String signature = generateHmacSha256(payload, webhookSecret);

        lenient().when(webhookEventRepository.findByProviderEventId("pay_12345678")).thenReturn(Optional.empty());

        Payment payment = new Payment();
        payment.setId("payment123");
        payment.setBookingId("booking123");
        payment.setStatus("TEST_CAPTURED"); // Already captured
        lenient().when(paymentRepository.findByProviderOrderId("order_12345678")).thenReturn(Optional.of(payment));

        lenient().doNothing().when(paymentStateMachine).transition(anyString(), anyString());

        ResponseEntity<String> response = webhookController.handleWebhook(payload, signature);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        // Payment should NOT be updated to failed (state regression prevented)
        verify(paymentRepository, never()).save(any(Payment.class));
    }

    /**
     * Helper method to create webhook payload.
     */
    private String createWebhookPayload(String eventType, String paymentId, String orderId) throws Exception {
        ObjectNode rootNode = objectMapper.createObjectNode();
        rootNode.put("event", eventType);
        rootNode.put("razorpay_payment_id", paymentId);

        ObjectNode payload = objectMapper.createObjectNode();
        ObjectNode entity = objectMapper.createObjectNode();
        entity.put("id", paymentId);
        entity.put("order_id", orderId);
        entity.put("amount", 100000);
        entity.put("currency", "INR");
        entity.put("status", "captured");
        entity.put("captured", true);
        payload.set("entity", entity);
        rootNode.set("payload", payload);

        return objectMapper.writeValueAsString(rootNode);
    }

    /**
     * Helper method to generate HMAC-SHA256 signature.
     */
    private String generateHmacSha256(String data, String secret) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        SecretKeySpec secretKeySpec = new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        mac.init(secretKeySpec);
        byte[] hash = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder();
        for (byte b : hash) {
            sb.append(String.format("%02x", b));
        }
        return sb.toString();
    }
}
