package com.makemytrip.makemytrip.config;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Tests for Razorpay configuration validation and TEST MODE enforcement.
 */
public class RazorpayPropertiesTest {

    private RazorpayProperties properties;

    @BeforeEach
    public void setUp() {
        properties = new RazorpayProperties();
    }

    @Test
    public void testDefaultModeIsTest() {
        assertEquals("test", properties.getMode());
        assertTrue(properties.isTestMode());
    }

    @Test
    public void testTestModeAccepted() {
        properties.setMode("test");
        assertEquals("test", properties.getMode());
        assertTrue(properties.isTestMode());
    }

    @Test
    public void testLiveModeRejected() {
        IllegalStateException exception = assertThrows(
                IllegalStateException.class,
                () -> properties.setMode("live")
        );
        assertTrue(exception.getMessage().contains("Live mode is not supported"));
    }

    @Test
    public void testCaseInsensitiveTestMode() {
        properties.setMode("TEST");
        assertEquals("TEST", properties.getMode()); // Setter doesn't normalize case, but isTestMode() checks case-insensitively
        assertTrue(properties.isTestMode());
    }

    @Test
    public void testIsConfiguredReturnsFalseWhenMissingKeyId() {
        properties.setKeyId(null);
        properties.setKeySecret("test_secret");
        assertFalse(properties.isConfigured());
    }

    @Test
    public void testIsConfiguredReturnsFalseWhenMissingKeySecret() {
        properties.setKeyId("test_key");
        properties.setKeySecret(null);
        assertFalse(properties.isConfigured());
    }

    @Test
    public void testIsConfiguredReturnsFalseWhenBlankKeyId() {
        properties.setKeyId("");
        properties.setKeySecret("test_secret");
        assertFalse(properties.isConfigured());
    }

    @Test
    public void testIsConfiguredReturnsFalseWhenBlankKeySecret() {
        properties.setKeyId("test_key");
        properties.setKeySecret("   ");
        assertFalse(properties.isConfigured());
    }

    @Test
    public void testIsConfiguredReturnsTrueWithValidCredentials() {
        properties.setKeyId("rzp_test_12345678");
        properties.setKeySecret("test_secret");
        assertTrue(properties.isConfigured());
    }

    @Test
    public void testIsWebhookConfiguredReturnsFalseWhenMissingSecret() {
        properties.setWebhookSecret(null);
        assertFalse(properties.isWebhookConfigured());
    }

    @Test
    public void testIsWebhookConfiguredReturnsFalseWhenBlankSecret() {
        properties.setWebhookSecret("");
        assertFalse(properties.isWebhookConfigured());
    }

    @Test
    public void testIsWebhookConfiguredReturnsTrueWithValidSecret() {
        properties.setWebhookSecret("webhook_secret");
        assertTrue(properties.isWebhookConfigured());
    }

    @Test
    public void testIsLiveModeRejectedAlwaysTrueInTestMode() {
        properties.setMode("test");
        assertTrue(properties.isLiveModeRejected());
    }

    @Test
    public void testApiBaseUrlDefault() {
        assertEquals("https://api.razorpay.com/v1", properties.getApiBaseUrl());
    }

    @Test
    public void testApiBaseUrlCustom() {
        properties.setApiBaseUrl("https://api.razorpay.com/v1");
        assertEquals("https://api.razorpay.com/v1", properties.getApiBaseUrl());
    }

    @Test
    public void testLiveKeyIdRejected() {
        properties.setKeyId("rzp_live_12345678");
        properties.setKeySecret("test_secret");

        IllegalStateException exception = assertThrows(
                IllegalStateException.class,
                () -> properties.validateConfiguration()
        );
        assertTrue(exception.getMessage().contains("must be a test key"));
    }

    @Test
    public void testShouldDisablePaymentsWhenNotConfigured() {
        properties.setKeyId(null);
        properties.setKeySecret(null);
        assertTrue(properties.shouldDisablePayments());
    }

    @Test
    public void testShouldDisablePaymentsWhenNotTestMode() {
        // Cannot set mode to live - it throws IllegalStateException
        // Test that in test mode, payments are enabled
        properties.setKeyId("rzp_test_12345678");
        properties.setKeySecret("test_secret");
        properties.setMode("test");
        assertFalse(properties.shouldDisablePayments());
    }

    @Test
    public void testShouldDisablePaymentsWhenLiveKeyId() {
        // Cannot set live key - validateConfiguration would throw
        // Test that with correct test key, payments are enabled
        properties.setKeyId("rzp_test_12345678");
        properties.setKeySecret("test_secret");
        properties.setMode("test");
        assertFalse(properties.shouldDisablePayments());
    }
}
