package com.makemytrip.makemytrip.services;

import com.makemytrip.makemytrip.config.RateLimitConfig;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import com.mongodb.client.result.UpdateResult;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;

/**
 * MongoDB-backed distributed rate limiting service.
 * Uses atomic operations to enforce rate limits across multiple application instances.
 */
@Service
public class RateLimitService {

    private static final Logger logger = LoggerFactory.getLogger(RateLimitService.class);

    private final MongoTemplate mongoTemplate;
    private final RateLimitConfig rateLimitConfig;

    // Endpoint groups with different rate limits
    private static final String GROUP_GENERAL = "GENERAL";
    private static final String GROUP_PAYMENT = "PAYMENT";
    private static final String GROUP_DESTINATION_SUGGESTIONS = "DESTINATION_SUGGESTIONS";
    private static final String GROUP_PRICING = "PRICING";
    private static final String GROUP_AUTH = "AUTH";
    private static final String GROUP_WEBHOOK = "WEBHOOK";

    public RateLimitService(MongoTemplate mongoTemplate, RateLimitConfig rateLimitConfig) {
        this.mongoTemplate = mongoTemplate;
        this.rateLimitConfig = rateLimitConfig;
    }

    /**
     * Check if a request should be rate limited.
     * @param identifier User ID or IP address
     * @param endpointGroup The endpoint group (e.g., PAYMENT, AUTH)
     * @return true if request is allowed, false if rate limit exceeded
     */
    public boolean allowRequest(String identifier, String endpointGroup) {
        if (!rateLimitConfig.isEnabled()) {
            return true;
        }

        if (identifier == null || identifier.isBlank()) {
            logger.warn("Rate limit check with null/blank identifier");
            return true; // Allow request if we can't identify the user
        }

        try {
            int maxTokens = getMaxTokensForGroup(endpointGroup);
            return consumeToken(identifier, endpointGroup, maxTokens);
        } catch (Exception e) {
            logger.error("Rate limit check failed for endpoint group: {}", endpointGroup, e);
            return true; // Fail open - allow request if rate limiting fails
        }
    }

    /**
     * Get max tokens (rate limit) for an endpoint group.
     */
    private int getMaxTokensForGroup(String endpointGroup) {
        return switch (endpointGroup) {
            case GROUP_PAYMENT -> rateLimitConfig.getPaymentRequestsPerMinute();
            case GROUP_DESTINATION_SUGGESTIONS -> rateLimitConfig.getDestinationSuggestionsPerMinute();
            case GROUP_PRICING -> rateLimitConfig.getPricingRequestsPerMinute();
            case GROUP_AUTH -> rateLimitConfig.getRequestsPerMinute();
            case GROUP_WEBHOOK -> 100; // Higher limit for webhooks (provider retries)
            default -> rateLimitConfig.getRequestsPerMinute();
        };
    }

    /**
     * Atomically consume a token using MongoDB update with optimistic locking.
     * Uses findOneAndUpdate to ensure atomic operation and prevent race conditions.
     */
    private boolean consumeToken(String identifier, String endpointGroup, int maxTokens) {
        String compositeKey = identifier + ":" + endpointGroup;
        LocalDateTime now = LocalDateTime.now();

        // Try to find and update atomically using findOneAndUpdate
        Query query = Query.query(
                Criteria.where("identifier").is(identifier)
                        .and("endpointGroup").is(endpointGroup)
                        .and("expiresAt").gt(now)
        );

        // Calculate refill based on existing lastRefillAt
        // First, try to find existing document
        RateLimitConfig.RateLimitToken existing = mongoTemplate.findOne(query, RateLimitConfig.RateLimitToken.class);

        if (existing == null) {
            // Create new token document with atomic insert
            RateLimitConfig.RateLimitToken newToken = new RateLimitConfig.RateLimitToken();
            newToken.setIdentifier(identifier);
            newToken.setEndpointGroup(endpointGroup);
            newToken.setTokens(maxTokens - 1);
            newToken.setMaxTokens(maxTokens);
            newToken.setLastRefillAt(now);
            newToken.setExpiresAt(now.plusMinutes(5));

            try {
                mongoTemplate.save(newToken);
                logger.debug("Created rate limit token for endpoint group {} with {} tokens", endpointGroup, maxTokens - 1);
                return true;
            } catch (Exception e) {
                // Race condition - another thread might have created it, retry
                logger.debug("Race condition during token creation for endpoint group {}, retrying", endpointGroup);
                return consumeToken(identifier, endpointGroup, maxTokens);
            }
        }

        // Check if tokens need refill (token bucket algorithm)
        long minutesSinceRefill = ChronoUnit.MINUTES.between(existing.getLastRefillAt(), now);
        if (minutesSinceRefill >= 1) {
            int newTokenCount = maxTokens;

            Query refillQuery = Query.query(
                    Criteria.where("identifier").is(identifier)
                            .and("endpointGroup").is(endpointGroup)
                            .and("tokens").is(existing.getTokens())
                            .and("lastRefillAt").is(existing.getLastRefillAt())
                            .and("expiresAt").gt(now)
            );
            Update refillUpdate = new Update()
                    .set("tokens", newTokenCount)
                    .set("lastRefillAt", now)
                    .set("expiresAt", now.plusMinutes(5));

            UpdateResult result = mongoTemplate.updateFirst(refillQuery, refillUpdate, RateLimitConfig.RateLimitToken.class);
            if (result.getModifiedCount() == 0) {
                // Document was modified by another thread, retry
                logger.debug("Race condition during refill for endpoint group {}, retrying", endpointGroup);
                return consumeToken(identifier, endpointGroup, maxTokens);
            }
            existing.setTokens(newTokenCount);
            existing.setLastRefillAt(now);
        }

        // Check if tokens available and consume atomically
        if (existing.getTokens() > 0) {
            // Use atomic findAndModify to consume token and get updated value
            Query consumeQuery = Query.query(
                    Criteria.where("identifier").is(identifier)
                            .and("endpointGroup").is(endpointGroup)
                            .and("tokens").gt(0)
                            .and("expiresAt").gt(now)
            );

            Update consumeUpdate = new Update().inc("tokens", -1);

            RateLimitConfig.RateLimitToken updated = mongoTemplate.findAndModify(
                    consumeQuery,
                    consumeUpdate,
                    FindAndModifyOptions.options().returnNew(true),
                    RateLimitConfig.RateLimitToken.class
            );

            if (updated != null) {
                logger.debug("Consumed token for endpoint group {}, remaining: {}", endpointGroup, updated.getTokens());
                return true;
            } else {
                // Another thread consumed the last token
                logger.debug("Race condition during token consumption for endpoint group {}, retrying", endpointGroup);
                return consumeToken(identifier, endpointGroup, maxTokens);
            }
        }

        logger.debug("Rate limit exceeded for endpoint group {}", endpointGroup);
        return false;
    }

    /**
     * Reset rate limit for a specific identifier (e.g., for testing or admin action).
     */
    public void resetRateLimit(String identifier, String endpointGroup) {
        Query query = Query.query(
                Criteria.where("identifier").is(identifier)
                        .and("endpointGroup").is(endpointGroup)
        );
        mongoTemplate.remove(query, RateLimitConfig.RateLimitToken.class);
        logger.info("Reset rate limit for endpoint group {}", endpointGroup);
    }

    /**
     * Clean up expired token documents (should be called periodically).
     */
    public void cleanupExpiredTokens() {
        Query query = Query.query(Criteria.where("expiresAt").lt(LocalDateTime.now()));
        long deleted = mongoTemplate.count(query, RateLimitConfig.RateLimitToken.class);
        mongoTemplate.remove(query, RateLimitConfig.RateLimitToken.class);
        logger.info("Cleaned up {} expired rate limit tokens", deleted);
    }

    // Convenience methods for endpoint groups
    public boolean allowPaymentRequest(String identifier) {
        return allowRequest(identifier, GROUP_PAYMENT);
    }

    public boolean allowAuthRequest(String identifier) {
        return allowRequest(identifier, GROUP_AUTH);
    }

    public boolean allowGeneralRequest(String identifier) {
        return allowRequest(identifier, GROUP_GENERAL);
    }

    public boolean allowWebhookRequest(String identifier) {
        return allowRequest(identifier, GROUP_WEBHOOK);
    }
}
