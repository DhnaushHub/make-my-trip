package com.makemytrip.makemytrip.controllers;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.makemytrip.makemytrip.models.Booking;
import com.makemytrip.makemytrip.models.Payment;
import com.makemytrip.makemytrip.repositories.BookingRepository;
import com.makemytrip.makemytrip.repositories.PaymentRepository;
import com.makemytrip.makemytrip.services.PaymentReconciliationService;
import com.makemytrip.makemytrip.services.PaymentStateMachine;
import com.makemytrip.makemytrip.services.RazorpayService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Tests for Razorpay controller payment verification.
 */
public class RazorpayControllerTest {

    private RazorpayController razorpayController;
    private RazorpayService razorpayService;
    private BookingRepository bookingRepository;
    private PaymentRepository paymentRepository;
    private PaymentStateMachine paymentStateMachine;
    private PaymentReconciliationService paymentReconciliationService;

    private ObjectMapper objectMapper = new ObjectMapper();
    private Authentication authentication;

    @BeforeEach
    public void setUp() {
        razorpayService = mock(RazorpayService.class);
        bookingRepository = mock(BookingRepository.class);
        paymentRepository = mock(PaymentRepository.class);
        paymentStateMachine = mock(PaymentStateMachine.class);
        paymentReconciliationService = mock(PaymentReconciliationService.class);

        razorpayController = new RazorpayController(
                razorpayService,
                bookingRepository,
                paymentRepository,
                paymentStateMachine,
                paymentReconciliationService
        );

        authentication = new UsernamePasswordAuthenticationToken("user123", null);
    }

    @Test
    public void testVerifyPaymentWithValidSignature() {
        Booking booking = new Booking();
        booking.setId("booking123");
        booking.setUserId("user123");
        booking.setBookingReference("HT-DEMO-ABCD1234");
        booking.setPaymentStatus("UNPAID");

        Payment payment = new Payment();
        payment.setId("payment123");
        payment.setBookingId("booking123");
        payment.setUserId("user123");
        payment.setProviderOrderId("order_12345678");
        payment.setAmount(BigDecimal.valueOf(1000.0));
        payment.setAmountInPaise(100000L);
        payment.setCurrency("INR");
        payment.setStatus("TEST_AUTHORIZED");

        when(bookingRepository.findById("booking123")).thenReturn(Optional.of(booking));
        when(paymentRepository.findByProviderOrderIdAndUserId("order_12345678", "user123"))
                .thenReturn(Optional.of(payment));
        when(razorpayService.verifySignature("order_12345678", "pay_12345678", "valid_signature"))
                .thenReturn(true);

        Map<String, Object> paymentStatus = new HashMap<>();
        paymentStatus.put("id", "pay_12345678");
        paymentStatus.put("amount", 100000L);
        paymentStatus.put("currency", "INR");
        paymentStatus.put("status", "captured");
        paymentStatus.put("captured", true);
        paymentStatus.put("method", "card");

        when(razorpayService.fetchPaymentStatus("pay_12345678")).thenReturn(paymentStatus);
        doNothing().when(paymentStateMachine).transition(anyString(), anyString());

        Map<String, String> request = new HashMap<>();
        request.put("bookingId", "booking123");
        request.put("razorpay_order_id", "order_12345678");
        request.put("razorpay_payment_id", "pay_12345678");
        request.put("razorpay_signature", "valid_signature");

        ResponseEntity<Map<String, Object>> response = razorpayController.verifyPayment(request, authentication);

        assertEquals(200, response.getStatusCodeValue());
        assertTrue((Boolean) response.getBody().get("success"));
        assertEquals("TEST_VERIFIED", response.getBody().get("paymentStatus"));
    }

    @Test
    public void testVerifyPaymentWithInvalidSignature() {
        Booking booking = new Booking();
        booking.setId("booking123");
        booking.setUserId("user123");

        when(bookingRepository.findById("booking123")).thenReturn(Optional.of(booking));
        when(razorpayService.verifySignature("order_12345678", "pay_12345678", "invalid_signature"))
                .thenReturn(false);

        Map<String, String> request = new HashMap<>();
        request.put("bookingId", "booking123");
        request.put("razorpay_order_id", "order_12345678");
        request.put("razorpay_payment_id", "pay_12345678");
        request.put("razorpay_signature", "invalid_signature");

        assertThrows(
                IllegalArgumentException.class,
                () -> razorpayController.verifyPayment(request, authentication)
        );
    }

    @Test
    public void testVerifyPaymentForWrongUser() {
        Booking booking = new Booking();
        booking.setId("booking123");
        booking.setUserId("otherUser");

        when(bookingRepository.findById("booking123")).thenReturn(Optional.of(booking));

        Map<String, String> request = new HashMap<>();
        request.put("bookingId", "booking123");
        request.put("razorpay_order_id", "order_12345678");
        request.put("razorpay_payment_id", "pay_12345678");
        request.put("razorpay_signature", "valid_signature");

        assertThrows(
                IllegalArgumentException.class,
                () -> razorpayController.verifyPayment(request, authentication)
        );
    }

    @Test
    public void testVerifyPaymentAmountMismatch() {
        Booking booking = new Booking();
        booking.setId("booking123");
        booking.setUserId("user123");

        Payment payment = new Payment();
        payment.setBookingId("booking123");
        payment.setUserId("user123");
        payment.setProviderOrderId("order_12345678");
        payment.setAmountInPaise(100000L);
        payment.setCurrency("INR");
        payment.setStatus("TEST_AUTHORIZED");

        when(bookingRepository.findById("booking123")).thenReturn(Optional.of(booking));
        when(paymentRepository.findByProviderOrderIdAndUserId("order_12345678", "user123"))
                .thenReturn(Optional.of(payment));
        when(razorpayService.verifySignature(anyString(), anyString(), anyString())).thenReturn(true);

        Map<String, Object> paymentStatus = new HashMap<>();
        paymentStatus.put("id", "pay_12345678");
        paymentStatus.put("amount", 200000L); // Different amount
        paymentStatus.put("currency", "INR");
        paymentStatus.put("status", "captured");
        paymentStatus.put("captured", true);

        when(razorpayService.fetchPaymentStatus("pay_12345678")).thenReturn(paymentStatus);

        Map<String, String> request = new HashMap<>();
        request.put("bookingId", "booking123");
        request.put("razorpay_order_id", "order_12345678");
        request.put("razorpay_payment_id", "pay_12345678");
        request.put("razorpay_signature", "valid_signature");

        assertThrows(
                IllegalArgumentException.class,
                () -> razorpayController.verifyPayment(request, authentication)
        );
    }

    @Test
    public void testVerifyPaymentCurrencyMismatch() {
        Booking booking = new Booking();
        booking.setId("booking123");
        booking.setUserId("user123");

        Payment payment = new Payment();
        payment.setBookingId("booking123");
        payment.setUserId("user123");
        payment.setProviderOrderId("order_12345678");
        payment.setAmountInPaise(100000L);
        payment.setCurrency("INR");
        payment.setStatus("TEST_AUTHORIZED");

        when(bookingRepository.findById("booking123")).thenReturn(Optional.of(booking));
        when(paymentRepository.findByProviderOrderIdAndUserId("order_12345678", "user123"))
                .thenReturn(Optional.of(payment));
        when(razorpayService.verifySignature(anyString(), anyString(), anyString())).thenReturn(true);

        Map<String, Object> paymentStatus = new HashMap<>();
        paymentStatus.put("id", "pay_12345678");
        paymentStatus.put("amount", 100000L);
        paymentStatus.put("currency", "USD"); // Different currency
        paymentStatus.put("status", "captured");
        paymentStatus.put("captured", true);

        when(razorpayService.fetchPaymentStatus("pay_12345678")).thenReturn(paymentStatus);

        Map<String, String> request = new HashMap<>();
        request.put("bookingId", "booking123");
        request.put("razorpay_order_id", "order_12345678");
        request.put("razorpay_payment_id", "pay_12345678");
        request.put("razorpay_signature", "valid_signature");

        assertThrows(
                IllegalArgumentException.class,
                () -> razorpayController.verifyPayment(request, authentication)
        );
    }

    @Test
    public void testVerifyPaymentNotCaptured() {
        Booking booking = new Booking();
        booking.setId("booking123");
        booking.setUserId("user123");

        Payment payment = new Payment();
        payment.setBookingId("booking123");
        payment.setUserId("user123");
        payment.setProviderOrderId("order_12345678");
        payment.setAmountInPaise(100000L);
        payment.setCurrency("INR");
        payment.setStatus("TEST_AUTHORIZED");

        when(bookingRepository.findById("booking123")).thenReturn(Optional.of(booking));
        when(paymentRepository.findByProviderOrderIdAndUserId("order_12345678", "user123"))
                .thenReturn(Optional.of(payment));
        when(razorpayService.verifySignature(anyString(), anyString(), anyString())).thenReturn(true);

        Map<String, Object> paymentStatus = new HashMap<>();
        paymentStatus.put("id", "pay_12345678");
        paymentStatus.put("amount", 100000L);
        paymentStatus.put("currency", "INR");
        paymentStatus.put("status", "authorized"); // Not captured
        paymentStatus.put("captured", false);

        when(razorpayService.fetchPaymentStatus("pay_12345678")).thenReturn(paymentStatus);
        doNothing().when(paymentStateMachine).transition(anyString(), anyString());

        Map<String, String> request = new HashMap<>();
        request.put("bookingId", "booking123");
        request.put("razorpay_order_id", "order_12345678");
        request.put("razorpay_payment_id", "pay_12345678");
        request.put("razorpay_signature", "valid_signature");

        ResponseEntity<Map<String, Object>> response = razorpayController.verifyPayment(request, authentication);

        assertEquals(400, response.getStatusCodeValue());
        assertFalse((Boolean) response.getBody().get("success"));
    }

    @Test
    public void testVerifyPaymentAlreadyVerifiedIdempotent() {
        Booking booking = new Booking();
        booking.setId("booking123");
        booking.setUserId("user123");
        booking.setBookingReference("HT-DEMO-ABCD1234");

        Payment payment = new Payment();
        payment.setBookingId("booking123");
        payment.setUserId("user123");
        payment.setProviderOrderId("order_12345678");
        payment.setStatus("TEST_CAPTURED"); // Already verified

        when(bookingRepository.findById("booking123")).thenReturn(Optional.of(booking));
        when(paymentRepository.findByProviderOrderIdAndUserId("order_12345678", "user123"))
                .thenReturn(Optional.of(payment));
        // Mock signature verification to return true (though it won't be called)
        when(razorpayService.verifySignature(anyString(), anyString(), anyString())).thenReturn(true);

        Map<String, String> request = new HashMap<>();
        request.put("bookingId", "booking123");
        request.put("razorpay_order_id", "order_12345678");
        request.put("razorpay_payment_id", "pay_12345678");
        request.put("razorpay_signature", "valid_signature");

        ResponseEntity<Map<String, Object>> response = razorpayController.verifyPayment(request, authentication);

        assertEquals(200, response.getStatusCodeValue());
        assertTrue((Boolean) response.getBody().get("success"));
        assertEquals("Payment already verified", response.getBody().get("message"));
        // Verify no additional save calls
        verify(paymentRepository, never()).save(any());
    }

    @Test
    public void testGetPaymentStatus() {
        Booking booking = new Booking();
        booking.setId("booking123");
        booking.setUserId("user123");
        booking.setBookingReference("HT-DEMO-ABCD1234");
        booking.setPaymentStatus("UNPAID");

        Payment payment = new Payment();
        payment.setId("payment123");
        payment.setBookingId("booking123");
        payment.setUserId("user123");
        payment.setStatus("TEST_CREATED");

        when(bookingRepository.findById("booking123")).thenReturn(Optional.of(booking));
        when(paymentRepository.findTopByBookingIdAndUserIdOrderByCreatedAtDesc("booking123", "user123"))
                .thenReturn(Optional.of(payment));

        ResponseEntity<Map<String, Object>> response = razorpayController.getPaymentStatus("booking123", authentication);

        assertEquals(200, response.getStatusCodeValue());
        assertEquals("booking123", response.getBody().get("bookingId"));
        assertEquals("UNPAID", response.getBody().get("bookingPaymentStatus"));
        assertNotNull(response.getBody().get("payment"));
    }

    @Test
    public void testGetPaymentStatusForWrongUser() {
        Booking booking = new Booking();
        booking.setId("booking123");
        booking.setUserId("otherUser");

        when(bookingRepository.findById("booking123")).thenReturn(Optional.of(booking));

        assertThrows(
                IllegalArgumentException.class,
                () -> razorpayController.getPaymentStatus("booking123", authentication)
        );
    }
}
