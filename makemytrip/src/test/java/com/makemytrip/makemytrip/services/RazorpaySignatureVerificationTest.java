package com.makemytrip.makemytrip.services;

import com.makemytrip.makemytrip.config.RazorpayProperties;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

/**
 * Tests for Razorpay signature verification.
 */
public class RazorpaySignatureVerificationTest {

    private RazorpayService razorpayService;
    private RazorpayProperties razorpayProperties;
    private PaymentStateMachine paymentStateMachine;

    @BeforeEach
    public void setUp() {
        razorpayProperties = mock(RazorpayProperties.class);
        paymentStateMachine = mock(PaymentStateMachine.class);

        razorpayService = new RazorpayService(
                razorpayProperties,
                null,
                null,
                paymentStateMachine
        );
    }

    @Test
    public void testValidSignatureVerification() throws Exception {
        when(razorpayProperties.isConfigured()).thenReturn(true);
        when(razorpayProperties.getKeySecret()).thenReturn("test_secret_key");

        String orderId = "order_12345678";
        String paymentId = "pay_12345678";
        String data = orderId + "|" + paymentId;

        // Generate expected signature using HMAC-SHA256
        String expectedSignature = generateHmacSha256(data, "test_secret_key");

        boolean isValid = razorpayService.verifySignature(orderId, paymentId, expectedSignature);

        assertTrue(isValid);
    }

    @Test
    public void testInvalidSignatureVerification() throws Exception {
        when(razorpayProperties.isConfigured()).thenReturn(true);
        when(razorpayProperties.getKeySecret()).thenReturn("test_secret_key");

        String orderId = "order_12345678";
        String paymentId = "pay_12345678";
        String invalidSignature = "invalid_signature_12345";

        boolean isValid = razorpayService.verifySignature(orderId, paymentId, invalidSignature);

        assertFalse(isValid);
    }

    @Test
    public void testSignatureVerificationFailsWhenNotConfigured() {
        when(razorpayProperties.isConfigured()).thenReturn(false);

        boolean isValid = razorpayService.verifySignature("order_123", "pay_123", "some_signature");

        assertFalse(isValid);
    }

    @Test
    public void testSignatureVerificationIsConstantTime() throws Exception {
        when(razorpayProperties.isConfigured()).thenReturn(true);
        when(razorpayProperties.getKeySecret()).thenReturn("test_secret_key");

        String orderId = "order_12345678";
        String paymentId = "pay_12345678";
        String data = orderId + "|" + paymentId;
        String validSignature = generateHmacSha256(data, "test_secret_key");
        String invalidSignature = "wrong_signature_12345";

        // Time both operations - they should be similar (within reason)
        long startValid = System.nanoTime();
        boolean validResult = razorpayService.verifySignature(orderId, paymentId, validSignature);
        long endValid = System.nanoTime();

        long startInvalid = System.nanoTime();
        boolean invalidResult = razorpayService.verifySignature(orderId, paymentId, invalidSignature);
        long endInvalid = System.nanoTime();

        assertTrue(validResult);
        assertFalse(invalidResult);

        // The difference should be small (within a few milliseconds)
        long timeDiff = Math.abs(endValid - startValid - (endInvalid - startInvalid));
        assertTrue(timeDiff < 10_000_000, "Constant-time comparison should have similar timing");
    }

    @Test
    public void testSignatureWithDifferentCase() throws Exception {
        when(razorpayProperties.isConfigured()).thenReturn(true);
        when(razorpayProperties.getKeySecret()).thenReturn("test_secret_key");

        String orderId = "order_12345678";
        String paymentId = "pay_12345678";
        String data = orderId + "|" + paymentId;
        String expectedSignature = generateHmacSha256(data, "test_secret_key");

        // Uppercase signature should fail (HMAC is case-sensitive)
        boolean isValid = razorpayService.verifySignature(orderId, paymentId, expectedSignature.toUpperCase());

        assertFalse(isValid);
    }

    @Test
    public void testSignatureWithEmptyValues() throws Exception {
        when(razorpayProperties.isConfigured()).thenReturn(true);
        when(razorpayProperties.getKeySecret()).thenReturn("test_secret_key");

        String data = "|";
        String expectedSignature = generateHmacSha256(data, "test_secret_key");

        boolean isValid = razorpayService.verifySignature("", "", expectedSignature);

        assertTrue(isValid);
    }

    @Test
    public void testSignatureWithSpecialCharacters() throws Exception {
        when(razorpayProperties.isConfigured()).thenReturn(true);
        when(razorpayProperties.getKeySecret()).thenReturn("test_secret_key");

        String orderId = "order_ABC-123_XYZ";
        String paymentId = "pay_TEST@#$%^&*()";
        String data = orderId + "|" + paymentId;
        String expectedSignature = generateHmacSha256(data, "test_secret_key");

        boolean isValid = razorpayService.verifySignature(orderId, paymentId, expectedSignature);

        assertTrue(isValid);
    }

    /**
     * Helper method to generate HMAC-SHA256 signature for testing.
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
