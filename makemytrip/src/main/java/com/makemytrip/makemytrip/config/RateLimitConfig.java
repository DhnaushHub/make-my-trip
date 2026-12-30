package com.makemytrip.makemytrip.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

/**
 * MongoDB-backed distributed rate limiting configuration.
 * Uses atomic operations to enforce rate limits across multiple application instances.
 */
@Configuration
public class RateLimitConfig {

    @Value("${app.rate-limit.enabled:true}")
    private boolean enabled;

    @Value("${app.rate-limit.requests-per-minute:30}")
    private int requestsPerMinute;

    @Value("${app.rate-limit.payment-requests-per-minute:10}")
    private int paymentRequestsPerMinute;

    @Value("${app.rate-limit.destination-suggestions-per-minute:120}")
    private int destinationSuggestionsPerMinute;

    @Value("${app.rate-limit.pricing-requests-per-minute:300}")
    private int pricingRequestsPerMinute;

    @Value("${app.rate-limit.burst-capacity:5}")
    private int burstCapacity;

    public boolean isEnabled() {
        return enabled;
    }

    public int getRequestsPerMinute() {
        return requestsPerMinute;
    }

    public int getPaymentRequestsPerMinute() {
        return paymentRequestsPerMinute;
    }

    public int getDestinationSuggestionsPerMinute() {
        return destinationSuggestionsPerMinute;
    }

    public int getPricingRequestsPerMinute() {
        return pricingRequestsPerMinute;
    }

    public int getBurstCapacity() {
        return burstCapacity;
    }

    /**
     * Document for storing rate limit tokens in MongoDB.
     * One document per user/IP per endpoint group.
     */
    @Document(collection = "rate_limit_tokens")
    public static class RateLimitToken {
        @org.springframework.data.annotation.Id
        private String id;

        @Indexed
        private String identifier; // userId or IP address

        @Indexed
        private String endpointGroup; // GENERAL, PAYMENT, AUTH, etc.

        private int tokens;
        private int maxTokens;
        private LocalDateTime lastRefillAt;
        private LocalDateTime expiresAt;

        public RateLimitToken() {
            this.lastRefillAt = LocalDateTime.now();
            this.expiresAt = LocalDateTime.now().plusMinutes(5);
        }

        public String getId() { return id; }
        public void setId(String id) { this.id = id; }
        public String getIdentifier() { return identifier; }
        public void setIdentifier(String identifier) { this.identifier = identifier; }
        public String getEndpointGroup() { return endpointGroup; }
        public void setEndpointGroup(String endpointGroup) { this.endpointGroup = endpointGroup; }
        public int getTokens() { return tokens; }
        public void setTokens(int tokens) { this.tokens = tokens; }
        public int getMaxTokens() { return maxTokens; }
        public void setMaxTokens(int maxTokens) { this.maxTokens = maxTokens; }
        public LocalDateTime getLastRefillAt() { return lastRefillAt; }
        public void setLastRefillAt(LocalDateTime lastRefillAt) { this.lastRefillAt = lastRefillAt; }
        public LocalDateTime getExpiresAt() { return expiresAt; }
        public void setExpiresAt(LocalDateTime expiresAt) { this.expiresAt = expiresAt; }
    }
}

