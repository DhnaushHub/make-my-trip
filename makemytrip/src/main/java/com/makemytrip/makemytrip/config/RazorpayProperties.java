package com.makemytrip.makemytrip.config;

import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConfigurationProperties(prefix = "app.razorpay")
public class RazorpayProperties {

    private static final Logger logger = LoggerFactory.getLogger(RazorpayProperties.class);

    private String mode = "test";
    private String keyId;
    private String keySecret;
    private String webhookSecret;
    private String apiBaseUrl = "https://api.razorpay.com/v1";

    public String getMode() { return mode; }
    public void setMode(String mode) {
        // Reject live mode configuration
        if ("live".equalsIgnoreCase(mode)) {
            throw new IllegalStateException("Live mode is not supported. Only TEST MODE is allowed.");
        }
        this.mode = mode;
    }
    public String getKeyId() { return keyId; }
    public void setKeyId(String keyId) { this.keyId = keyId; }
    public String getKeySecret() { return keySecret; }
    public void setKeySecret(String keySecret) { this.keySecret = keySecret; }
    public String getWebhookSecret() { return webhookSecret; }
    public void setWebhookSecret(String webhookSecret) { this.webhookSecret = webhookSecret; }
    public String getApiBaseUrl() { return apiBaseUrl; }
    public void setApiBaseUrl(String apiBaseUrl) { this.apiBaseUrl = apiBaseUrl; }

    public boolean isConfigured() {
        return keyId != null && !keyId.isBlank() && keySecret != null && !keySecret.isBlank();
    }

    public boolean isWebhookConfigured() {
        return webhookSecret != null && !webhookSecret.isBlank();
    }

    public boolean isTestMode() {
        return "test".equalsIgnoreCase(mode);
    }

    public boolean isLiveModeRejected() {
        // Always return true since we reject live mode in setter
        return !"live".equalsIgnoreCase(mode);
    }

    @PostConstruct
    public void validateConfiguration() {
        if (!isTestMode()) {
            logger.error("Razorpay mode must be 'test'. Current mode: {}", mode);
            throw new IllegalStateException("Razorpay must be configured in TEST MODE only.");
        }

        if (isConfigured()) {
            // Validate key ID format (Razorpay test keys start with rzp_test_)
            if (!keyId.startsWith("rzp_test_")) {
                logger.error("SECURITY: Razorpay Key ID does not appear to be a test key. Test keys must start with 'rzp_test_'. Current: {}", keyId.substring(0, Math.min(10, keyId.length())));
                throw new IllegalStateException("Razorpay Key ID must be a test key starting with 'rzp_test_'. Live keys are not allowed.");
            }
            // Validate API base URL is the test API
            if (apiBaseUrl != null && apiBaseUrl.contains("api.razorpay.com") && !apiBaseUrl.contains("api.razorpay.com/v1")) {
                logger.warn("Razorpay API base URL should be https://api.razorpay.com/v1. Current: {}", apiBaseUrl);
            }
            logger.info("Razorpay TEST MODE configuration validated. Key ID: {}", keyId.substring(0, Math.min(10, keyId.length())));
        } else {
            logger.warn("Razorpay is not configured. Payment operations will be disabled until credentials are provided.");
        }

        if (isWebhookConfigured()) {
            logger.info("Razorpay webhook secret configured. Webhook signature verification enabled.");
        } else {
            logger.warn("Razorpay webhook secret not configured. Webhook signature verification will be disabled.");
        }
    }

    /**
     * Check if payment operations should be disabled.
     * Returns true if credentials are missing or invalid.
     */
    public boolean shouldDisablePayments() {
        return !isConfigured() || !isTestMode();
    }
}
