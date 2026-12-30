package com.makemytrip.makemytrip.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

import java.math.BigDecimal;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Time-based cancellation policy configuration.
 * Policies are applied based on when the cancellation occurs relative to the booking time.
 */
@Configuration
@EnableConfigurationProperties
@ConfigurationProperties(prefix = "app.cancellation.policy")
public class CancellationPolicyConfig {

    // Default cancellation reason options
    private Map<String, CancellationReason> reasons = createDefaultReasons();
    
    // Time-based policies per service type
    private Map<String, TimeBasedPolicy> policies = createDefaultPolicies();
    
    // Default refund processing timeline in days
    private int defaultRefundProcessingDays = 7;
    
    // Maximum refund processing days
    private int maxRefundProcessingDays = 14;

    public Map<String, CancellationReason> getReasons() {
        return reasons;
    }

    public void setReasons(Map<String, CancellationReason> reasons) {
        if (reasons != null && !reasons.isEmpty()) {
            Map<String, CancellationReason> normalized = new LinkedHashMap<>(createDefaultReasons());
            reasons.forEach((key, value) -> {
                if (key != null && value != null) {
                    normalized.put(key.trim().toLowerCase(Locale.ROOT), value);
                }
            });
            this.reasons = normalized;
        }
    }

    public Map<String, TimeBasedPolicy> getPolicies() {
        return policies;
    }

    public void setPolicies(Map<String, TimeBasedPolicy> policies) {
        if (policies != null && !policies.isEmpty()) {
            Map<String, TimeBasedPolicy> normalized = new LinkedHashMap<>(createDefaultPolicies());
            policies.forEach((key, value) -> {
                if (key != null && value != null) {
                    normalized.put(key.trim().toLowerCase(Locale.ROOT), value);
                }
            });
            this.policies = normalized;
        }
    }

    public int getDefaultRefundProcessingDays() {
        return defaultRefundProcessingDays;
    }

    public void setDefaultRefundProcessingDays(int defaultRefundProcessingDays) {
        this.defaultRefundProcessingDays = Math.max(1, defaultRefundProcessingDays);
    }

    public int getMaxRefundProcessingDays() {
        return maxRefundProcessingDays;
    }

    public void setMaxRefundProcessingDays(int maxRefundProcessingDays) {
        this.maxRefundProcessingDays = Math.max(defaultRefundProcessingDays, maxRefundProcessingDays);
    }

    /**
     * Get cancellation reason by key
     */
    public CancellationReason getReason(String key) {
        if (key == null) return null;
        return reasons.get(key.trim().toLowerCase(Locale.ROOT));
    }

    /**
     * Get time-based policy for a service type
     */
    public TimeBasedPolicy getPolicyForService(String serviceType) {
        if (serviceType == null) return new TimeBasedPolicy();
        String key = serviceType.trim().toLowerCase(Locale.ROOT);
        return policies.getOrDefault(key, createDefaultPolicyFor(key));
    }

    /**
     * Calculate refund percentage based on time elapsed since booking
     */
    public BigDecimal calculateRefundPercent(String serviceType, long hoursSinceBooking) {
        TimeBasedPolicy policy = getPolicyForService(serviceType);
        
        // Check policies in order (most restrictive first)
        for (TimeBasedTier tier : policy.getTiers()) {
            if (hoursSinceBooking <= tier.getHoursThreshold()) {
                return tier.getRefundPercent();
            }
        }
        
        // Default refund if no tier matches
        return policy.getDefaultRefundPercent();
    }

    /**
     * Get estimated refund processing days
     */
    public int getRefundProcessingDays(String serviceType) {
        TimeBasedPolicy policy = getPolicyForService(serviceType);
        if (policy.getRefundProcessingDays() > 0) {
            return policy.getRefundProcessingDays();
        }
        return defaultRefundProcessingDays;
    }

    private static Map<String, CancellationReason> createDefaultReasons() {
        Map<String, CancellationReason> defaults = new LinkedHashMap<>();
        defaults.put("schedule_change", new CancellationReason("schedule_change", "Schedule Change", "Travel plans changed due to conflicting schedule"));
        defaults.put("emergency", new CancellationReason("emergency", "Emergency", "Personal or family emergency requiring immediate attention"));
        defaults.put("health_issue", new CancellationReason("health_issue", "Health Issue", "Health-related concerns preventing travel"));
        defaults.put("double_booking", new CancellationReason("double_booking", "Double Booking", "Accidentally made duplicate booking"));
        defaults.put("price_change", new CancellationReason("price_change", "Price Change", "Found better pricing elsewhere"));
        defaults.put("service_issue", new CancellationReason("service_issue", "Service Issue", "Dissatisfaction with service or provider"));
        defaults.put("weather", new CancellationReason("weather", "Weather Conditions", "Weather conditions affecting travel plans"));
        defaults.put("work_commitment", new CancellationReason("work_commitment", "Work Commitment", "Unexpected work-related commitment"));
        defaults.put("other", new CancellationReason("other", "Other", "Other reason not listed above"));
        return defaults;
    }

    private static Map<String, TimeBasedPolicy> createDefaultPolicies() {
        Map<String, TimeBasedPolicy> defaults = new LinkedHashMap<>();
        
        // Flight policy - 50% refund within 24 hours
        TimeBasedPolicy flightPolicy = new TimeBasedPolicy();
        flightPolicy.addTier(0, new BigDecimal("50.00")); // 0-24 hours: 50% refund
        flightPolicy.addTier(24, new BigDecimal("25.00")); // 24-48 hours: 25% refund
        flightPolicy.addTier(48, new BigDecimal("10.00")); // 48+ hours: 10% refund
        flightPolicy.setDefaultRefundPercent(new BigDecimal("5.00"));
        flightPolicy.setRefundProcessingDays(7);
        defaults.put("flight", flightPolicy);
        
        // Train policy - 50% refund within 24 hours
        TimeBasedPolicy trainPolicy = new TimeBasedPolicy();
        trainPolicy.addTier(0, new BigDecimal("50.00")); // 0-24 hours: 50% refund
        trainPolicy.addTier(24, new BigDecimal("30.00")); // 24-48 hours: 30% refund
        trainPolicy.addTier(48, new BigDecimal("15.00")); // 48-96 hours: 15% refund
        trainPolicy.setDefaultRefundPercent(new BigDecimal("10.00"));
        trainPolicy.setRefundProcessingDays(5);
        defaults.put("train", trainPolicy);
        
        // Bus policy - 50% refund within 24 hours
        TimeBasedPolicy busPolicy = new TimeBasedPolicy();
        busPolicy.addTier(0, new BigDecimal("50.00")); // 0-24 hours: 50% refund
        busPolicy.addTier(24, new BigDecimal("25.00")); // 24-48 hours: 25% refund
        busPolicy.addTier(48, new BigDecimal("10.00")); // 48+ hours: 10% refund
        busPolicy.setDefaultRefundPercent(new BigDecimal("5.00"));
        busPolicy.setRefundProcessingDays(5);
        defaults.put("bus", busPolicy);
        
        // Cab policy - 50% refund within 24 hours
        TimeBasedPolicy cabPolicy = new TimeBasedPolicy();
        cabPolicy.addTier(0, new BigDecimal("50.00")); // 0-6 hours: 50% refund
        cabPolicy.addTier(6, new BigDecimal("25.00")); // 6-12 hours: 25% refund
        cabPolicy.addTier(12, new BigDecimal("10.00")); // 12+ hours: 10% refund
        cabPolicy.setDefaultRefundPercent(new BigDecimal("5.00"));
        cabPolicy.setRefundProcessingDays(3);
        defaults.put("cab", cabPolicy);
        
        // Hotel policy - 50% refund within 24 hours
        TimeBasedPolicy hotelPolicy = new TimeBasedPolicy();
        hotelPolicy.addTier(0, new BigDecimal("50.00")); // 0-24 hours: 50% refund
        hotelPolicy.addTier(24, new BigDecimal("25.00")); // 24-48 hours: 25% refund
        hotelPolicy.addTier(48, new BigDecimal("10.00")); // 48-72 hours: 10% refund
        hotelPolicy.setDefaultRefundPercent(new BigDecimal("5.00"));
        hotelPolicy.setRefundProcessingDays(7);
        defaults.put("hotel", hotelPolicy);
        
        // Restaurant policy - 50% refund within 4 hours
        TimeBasedPolicy restaurantPolicy = new TimeBasedPolicy();
        restaurantPolicy.addTier(0, new BigDecimal("50.00")); // 0-4 hours: 50% refund
        restaurantPolicy.setDefaultRefundPercent(BigDecimal.ZERO);
        restaurantPolicy.setRefundProcessingDays(3);
        defaults.put("restaurant", restaurantPolicy);
        
        return defaults;
    }

    private static TimeBasedPolicy createDefaultPolicyFor(String serviceType) {
        TimeBasedPolicy policy = new TimeBasedPolicy();
        policy.addTier(0, new BigDecimal("50.00")); // 0-24 hours: 50% refund
        policy.addTier(24, new BigDecimal("25.00")); // 24+ hours: 25% refund
        policy.setDefaultRefundPercent(new BigDecimal("10.00"));
        policy.setRefundProcessingDays(7);
        return policy;
    }

    /**
     * Represents a predefined cancellation reason
     */
    public static class CancellationReason {
        private String key;
        private String label;
        private String description;

        public CancellationReason() {}

        public CancellationReason(String key, String label, String description) {
            this.key = key;
            this.label = label;
            this.description = description;
        }

        public String getKey() { return key; }
        public void setKey(String key) { this.key = key; }
        public String getLabel() { return label; }
        public void setLabel(String label) { this.label = label; }
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
    }

    /**
     * Time-based cancellation policy for a service type
     */
    public static class TimeBasedPolicy {
        private java.util.List<TimeBasedTier> tiers = new java.util.ArrayList<>();
        private BigDecimal defaultRefundPercent = new BigDecimal("10.00");
        private int refundProcessingDays = 7;

        public java.util.List<TimeBasedTier> getTiers() { return tiers; }
        public void setTiers(java.util.List<TimeBasedTier> tiers) { this.tiers = tiers; }
        
        public void addTier(long hoursThreshold, BigDecimal refundPercent) {
            tiers.add(new TimeBasedTier(hoursThreshold, refundPercent));
        }

        public BigDecimal getDefaultRefundPercent() { return defaultRefundPercent; }
        public void setDefaultRefundPercent(BigDecimal defaultRefundPercent) { 
            this.defaultRefundPercent = defaultRefundPercent; 
        }

        public int getRefundProcessingDays() { return refundProcessingDays; }
        public void setRefundProcessingDays(int refundProcessingDays) { 
            this.refundProcessingDays = refundProcessingDays; 
        }
    }

    /**
     * A single tier in the time-based policy
     */
    public static class TimeBasedTier {
        private long hoursThreshold;
        private BigDecimal refundPercent;

        public TimeBasedTier() {}

        public TimeBasedTier(long hoursThreshold, BigDecimal refundPercent) {
            this.hoursThreshold = hoursThreshold;
            this.refundPercent = refundPercent;
        }

        public long getHoursThreshold() { return hoursThreshold; }
        public void setHoursThreshold(long hoursThreshold) { this.hoursThreshold = hoursThreshold; }
        public BigDecimal getRefundPercent() { return refundPercent; }
        public void setRefundPercent(BigDecimal refundPercent) { this.refundPercent = refundPercent; }
    }
}
