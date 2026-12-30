package com.makemytrip.makemytrip.services;

import com.makemytrip.makemytrip.config.RateLimitConfig;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import com.mongodb.client.result.UpdateResult;
import org.bson.Document;
import org.mockito.ArgumentCaptor;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

/**
 * Tests for payment rate limiting enforcement.
 */
public class PaymentRateLimitTest {

    private RateLimitService rateLimitService;
    private RateLimitConfig rateLimitConfig;
    private MongoTemplate mongoTemplate;

    @BeforeEach
    public void setUp() {
        rateLimitConfig = mock(RateLimitConfig.class);
        mongoTemplate = mock(MongoTemplate.class);

        rateLimitService = new RateLimitService(mongoTemplate, rateLimitConfig);

        when(rateLimitConfig.isEnabled()).thenReturn(true);
        when(rateLimitConfig.getRequestsPerMinute()).thenReturn(30);
        when(rateLimitConfig.getPaymentRequestsPerMinute()).thenReturn(10);
        when(rateLimitConfig.getDestinationSuggestionsPerMinute()).thenReturn(120);
        when(rateLimitConfig.getBurstCapacity()).thenReturn(5);
    }

    @Test
    public void testPaymentRequestsLimitedToTenPerMinute() {
        String userId = "user123";

        // First 10 requests should be allowed
        for (int i = 0; i < 10; i++) {
            when(mongoTemplate.findOne(any(), eq(RateLimitConfig.RateLimitToken.class)))
                    .thenReturn(null);
            when(mongoTemplate.save(any(RateLimitConfig.RateLimitToken.class)))
                    .thenReturn(mock(RateLimitConfig.RateLimitToken.class));

            boolean allowed = rateLimitService.allowPaymentRequest(userId);
            assertTrue(allowed, "Request " + (i + 1) + " should be allowed");
        }

        // 11th request should be rate limited
        // Mock a token with 0 remaining
        RateLimitConfig.RateLimitToken emptyToken = new RateLimitConfig.RateLimitToken();
        emptyToken.setTokens(0);
        emptyToken.setIdentifier(userId);
        emptyToken.setEndpointGroup("PAYMENT");
        when(mongoTemplate.findOne(any(), eq(RateLimitConfig.RateLimitToken.class)))
                .thenReturn(emptyToken);
        when(mongoTemplate.findAndModify(any(), any(), any(FindAndModifyOptions.class), eq(RateLimitConfig.RateLimitToken.class)))
                .thenReturn(null);

        boolean allowed = rateLimitService.allowPaymentRequest(userId);
        assertFalse(allowed, "11th request should be rate limited");
    }

    @Test
    public void testAuthRequestsLimitedToThirtyPerMinute() {
        String userId = "user123";

        // First 30 requests should be allowed
        for (int i = 0; i < 30; i++) {
            when(mongoTemplate.findOne(any(), eq(RateLimitConfig.RateLimitToken.class)))
                    .thenReturn(null);
            when(mongoTemplate.save(any(RateLimitConfig.RateLimitToken.class)))
                    .thenReturn(mock(RateLimitConfig.RateLimitToken.class));

            boolean allowed = rateLimitService.allowAuthRequest(userId);
            assertTrue(allowed, "Request " + (i + 1) + " should be allowed");
        }

        // 31st request should be rate limited
        RateLimitConfig.RateLimitToken emptyToken = new RateLimitConfig.RateLimitToken();
        emptyToken.setTokens(0);
        emptyToken.setIdentifier(userId);
        emptyToken.setEndpointGroup("AUTH");
        when(mongoTemplate.findOne(any(), eq(RateLimitConfig.RateLimitToken.class)))
                .thenReturn(emptyToken);
        when(mongoTemplate.findAndModify(any(), any(), any(FindAndModifyOptions.class), eq(RateLimitConfig.RateLimitToken.class)))
                .thenReturn(null);

        boolean allowed = rateLimitService.allowAuthRequest(userId);
        assertFalse(allowed, "31st request should be rate limited");
    }

    @Test
    public void testWebhookRequestsHaveHigherLimit() {
        String webhookSource = "razorpay-webhook";

        // Webhook should have higher limit (100 per minute)
        for (int i = 0; i < 100; i++) {
            when(mongoTemplate.findOne(any(), eq(RateLimitConfig.RateLimitToken.class)))
                    .thenReturn(null);
            when(mongoTemplate.save(any(RateLimitConfig.RateLimitToken.class)))
                    .thenReturn(mock(RateLimitConfig.RateLimitToken.class));

            boolean allowed = rateLimitService.allowWebhookRequest(webhookSource);
            assertTrue(allowed, "Webhook request " + (i + 1) + " should be allowed");
        }
    }

    @Test
    public void testDestinationSuggestionsUseTheirDedicatedLimit() {
        when(mongoTemplate.findOne(any(), eq(RateLimitConfig.RateLimitToken.class)))
                .thenReturn(null);
        when(mongoTemplate.save(any(RateLimitConfig.RateLimitToken.class)))
                .thenReturn(mock(RateLimitConfig.RateLimitToken.class));

        assertTrue(rateLimitService.allowRequest("user123", "DESTINATION_SUGGESTIONS"));
        verify(rateLimitConfig).getDestinationSuggestionsPerMinute();
    }

    @Test
    public void testPricingRequestsUseSeparateHigherLimit() {
        when(rateLimitConfig.getPricingRequestsPerMinute()).thenReturn(300);
        when(mongoTemplate.findOne(any(), eq(RateLimitConfig.RateLimitToken.class)))
                .thenReturn(null);
        when(mongoTemplate.save(any(RateLimitConfig.RateLimitToken.class)))
                .thenReturn(mock(RateLimitConfig.RateLimitToken.class));

        assertTrue(rateLimitService.allowRequest("user123", "PRICING"));
        verify(rateLimitConfig).getPricingRequestsPerMinute();
    }

    @Test
    public void testDepletedBucketRefillsToFullCapacityAfterOneMinute() {
        RateLimitConfig.RateLimitToken emptyToken = new RateLimitConfig.RateLimitToken();
        emptyToken.setTokens(0);
        emptyToken.setIdentifier("user123");
        emptyToken.setEndpointGroup("PAYMENT");
        emptyToken.setLastRefillAt(LocalDateTime.now().minusMinutes(1));
        emptyToken.setExpiresAt(LocalDateTime.now().plusMinutes(5));

        RateLimitConfig.RateLimitToken refilledToken = new RateLimitConfig.RateLimitToken();
        refilledToken.setTokens(9);
        UpdateResult updateResult = mock(UpdateResult.class);
        when(updateResult.getModifiedCount()).thenReturn(1L);
        when(mongoTemplate.findOne(any(), eq(RateLimitConfig.RateLimitToken.class)))
                .thenReturn(emptyToken);
        when(mongoTemplate.updateFirst(any(), any(), eq(RateLimitConfig.RateLimitToken.class)))
                .thenReturn(updateResult);
        when(mongoTemplate.findAndModify(any(), any(), any(FindAndModifyOptions.class), eq(RateLimitConfig.RateLimitToken.class)))
                .thenReturn(refilledToken);

        assertTrue(rateLimitService.allowPaymentRequest("user123"));

        ArgumentCaptor<org.springframework.data.mongodb.core.query.Update> updateCaptor =
                ArgumentCaptor.forClass(org.springframework.data.mongodb.core.query.Update.class);
        verify(mongoTemplate).updateFirst(any(), updateCaptor.capture(), eq(RateLimitConfig.RateLimitToken.class));
        Document setValues = updateCaptor.getValue().getUpdateObject().get("$set", Document.class);
        assertEquals(10, setValues.getInteger("tokens"));
    }

    @Test
    public void testRateLimitingDisabledWhenConfigured() {
        when(rateLimitConfig.isEnabled()).thenReturn(false);

        // Even with 100 requests, all should be allowed when disabled
        for (int i = 0; i < 100; i++) {
            boolean allowed = rateLimitService.allowPaymentRequest("user123");
            assertTrue(allowed, "All requests should be allowed when rate limiting is disabled");
        }
    }

    @Test
    public void testNullIdentifierAllowed() {
        // Null identifier should be allowed (fail open)
        boolean allowed = rateLimitService.allowPaymentRequest(null);
        assertTrue(allowed, "Null identifier should be allowed (fail open)");
    }

    @Test
    public void testBlankIdentifierAllowed() {
        // Blank identifier should be allowed (fail open)
        boolean allowed = rateLimitService.allowPaymentRequest("   ");
        assertTrue(allowed, "Blank identifier should be allowed (fail open)");
    }

    @Test
    public void testRateLimitReset() {
        String userId = "user123";

        rateLimitService.resetRateLimit(userId, "PAYMENT");

        verify(mongoTemplate).remove(any(), eq(RateLimitConfig.RateLimitToken.class));
    }

    @Test
    public void testDifferentEndpointGroupsIndependent() {
        String userId = "user123";

        // Exhaust payment limit
        RateLimitConfig.RateLimitToken emptyPaymentToken = new RateLimitConfig.RateLimitToken();
        emptyPaymentToken.setTokens(0);
        emptyPaymentToken.setIdentifier(userId);
        emptyPaymentToken.setEndpointGroup("PAYMENT");

        when(mongoTemplate.findOne(any(), eq(RateLimitConfig.RateLimitToken.class)))
                .thenReturn(emptyPaymentToken);
        when(mongoTemplate.findAndModify(any(), any(), any(FindAndModifyOptions.class), eq(RateLimitConfig.RateLimitToken.class)))
                .thenReturn(null);

        boolean paymentAllowed = rateLimitService.allowPaymentRequest(userId);
        assertFalse(paymentAllowed, "Payment request should be rate limited");

        // Auth requests should still be allowed (different group)
        when(mongoTemplate.findOne(any(), eq(RateLimitConfig.RateLimitToken.class)))
                .thenReturn(null);
        when(mongoTemplate.save(any(RateLimitConfig.RateLimitToken.class)))
                .thenReturn(mock(RateLimitConfig.RateLimitToken.class));

        boolean authAllowed = rateLimitService.allowAuthRequest(userId);
        assertTrue(authAllowed, "Auth request should still be allowed");
    }

    @Test
    public void testRateLimitingFailsOpenOnError() {
        String userId = "user123";

        when(mongoTemplate.findOne(any(), eq(RateLimitConfig.RateLimitToken.class)))
                .thenThrow(new RuntimeException("Database error"));

        // Should allow request when rate limiting fails (fail open)
        boolean allowed = rateLimitService.allowPaymentRequest(userId);
        assertTrue(allowed, "Request should be allowed when rate limiting fails (fail open)");
    }
}
