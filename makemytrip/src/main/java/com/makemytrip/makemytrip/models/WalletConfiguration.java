package com.makemytrip.makemytrip.models;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.Map;

/**
 * Admin-configurable wallet settings.
 * Stores bonus amounts, refund policies, and other wallet-related configurations.
 * Only one active configuration should exist at a time.
 */
@Document(collection = "wallet_configurations")
public class WalletConfiguration {

    @Id
    private String id;

    /**
     * Configuration version for tracking changes.
     */
    @Indexed
    private Integer version = 1;

    /**
     * Whether this configuration is currently active.
     */
    @Indexed
    private Boolean active = true;

    /**
     * First welcome bonus amount in paise.
     * Default: ₹50,000 = 5,000,000 paise
     */
    private Long welcomeFirstBonusInPaise = 5_000_000L;

    /**
     * Seven-day milestone bonus amount in paise.
     * Default: ₹50,000 = 5,000,000 paise
     */
    private Long welcomeSevenDayBonusInPaise = 5_000_000L;

    /**
     * Maximum total welcome bonus in paise.
     * Default: ₹1,00,000 = 10,000,000 paise
     */
    private Long maxWelcomeBonusInPaise = 10_000_000L;

    /**
     * Number of days after account creation when seven-day bonus becomes eligible.
     * Default: 7 calendar days
     */
    private Integer sevenDayEligibilityDays = 7;

    /**
     * Whether seven-day rule uses calendar days (true) or rolling 168 hours (false).
     * Default: true (calendar days)
     */
    private Boolean useCalendarDays = true;

    /**
     * Cancellation refund percentages by time before departure.
     * Keys: time ranges (e.g., "MORE_THAN_7_DAYS", "3_TO_7_DAYS", "24_TO_72_HOURS", "6_TO_24_HOURS", "LESS_THAN_6_HOURS")
     * Values: refund percentage (0-100)
     *
     * Default policy:
     * - More than 7 days: 100%
     * - 3-7 days: 90%
     * - 24-72 hours: 75%
     * - 6-24 hours: 50%
     * - Less than 6 hours: 0%
     */
    private Map<String, Integer> cancellationRefundPercentages;

    /**
     * Service-specific refund policy overrides.
     * Keys: service types (FLIGHT, TRAIN, BUS, CAB, HOTEL, RESTAURANT)
     * Values: refund percentage maps
     */
    private Map<String, Map<String, Integer>> serviceSpecificRefundPolicies;

    /**
     * Minimum wallet balance required to make a booking (in paise).
     * Default: 0 (no minimum)
     */
    private Long minimumBalanceForBooking = 0L;

    /**
     * Maximum wallet balance cap (in paise).
     * Default: null (no cap)
     */
    private Long maximumBalanceCap;

    /**
     * Whether wallet creation is automatic on user signup.
     * Default: true
     */
    private Boolean autoCreateWallet = true;

    /**
     * Admin ID who created or last modified this configuration.
     */
    @Indexed
    private String updatedByAdminId;

    /**
     * Admin notes explaining the configuration change.
     */
    private String adminNotes;

    @CreatedDate
    private Instant createdAt;

    @LastModifiedDate
    private Instant updatedAt;

    public WalletConfiguration() {
        // Initialize default refund percentages
        this.cancellationRefundPercentages = Map.of(
                "MORE_THAN_7_DAYS", 100,
                "3_TO_7_DAYS", 90,
                "24_TO_72_HOURS", 75,
                "6_TO_24_HOURS", 50,
                "LESS_THAN_6_HOURS", 0
        );
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public Integer getVersion() {
        return version;
    }

    public void setVersion(Integer version) {
        this.version = version;
    }

    public Boolean getActive() {
        return active;
    }

    public void setActive(Boolean active) {
        this.active = active;
    }

    public Long getWelcomeFirstBonusInPaise() {
        return welcomeFirstBonusInPaise;
    }

    public void setWelcomeFirstBonusInPaise(Long welcomeFirstBonusInPaise) {
        this.welcomeFirstBonusInPaise = welcomeFirstBonusInPaise;
    }

    public Long getWelcomeSevenDayBonusInPaise() {
        return welcomeSevenDayBonusInPaise;
    }

    public void setWelcomeSevenDayBonusInPaise(Long welcomeSevenDayBonusInPaise) {
        this.welcomeSevenDayBonusInPaise = welcomeSevenDayBonusInPaise;
    }

    public Long getMaxWelcomeBonusInPaise() {
        return maxWelcomeBonusInPaise;
    }

    public void setMaxWelcomeBonusInPaise(Long maxWelcomeBonusInPaise) {
        this.maxWelcomeBonusInPaise = maxWelcomeBonusInPaise;
    }

    public Integer getSevenDayEligibilityDays() {
        return sevenDayEligibilityDays;
    }

    public void setSevenDayEligibilityDays(Integer sevenDayEligibilityDays) {
        this.sevenDayEligibilityDays = sevenDayEligibilityDays;
    }

    public Boolean getUseCalendarDays() {
        return useCalendarDays;
    }

    public void setUseCalendarDays(Boolean useCalendarDays) {
        this.useCalendarDays = useCalendarDays;
    }

    public Map<String, Integer> getCancellationRefundPercentages() {
        return cancellationRefundPercentages;
    }

    public void setCancellationRefundPercentages(Map<String, Integer> cancellationRefundPercentages) {
        this.cancellationRefundPercentages = cancellationRefundPercentages;
    }

    public Map<String, Map<String, Integer>> getServiceSpecificRefundPolicies() {
        return serviceSpecificRefundPolicies;
    }

    public void setServiceSpecificRefundPolicies(Map<String, Map<String, Integer>> serviceSpecificRefundPolicies) {
        this.serviceSpecificRefundPolicies = serviceSpecificRefundPolicies;
    }

    public Long getMinimumBalanceForBooking() {
        return minimumBalanceForBooking;
    }

    public void setMinimumBalanceForBooking(Long minimumBalanceForBooking) {
        this.minimumBalanceForBooking = minimumBalanceForBooking;
    }

    public Long getMaximumBalanceCap() {
        return maximumBalanceCap;
    }

    public void setMaximumBalanceCap(Long maximumBalanceCap) {
        this.maximumBalanceCap = maximumBalanceCap;
    }

    public Boolean getAutoCreateWallet() {
        return autoCreateWallet;
    }

    public void setAutoCreateWallet(Boolean autoCreateWallet) {
        this.autoCreateWallet = autoCreateWallet;
    }

    public String getUpdatedByAdminId() {
        return updatedByAdminId;
    }

    public void setUpdatedByAdminId(String updatedByAdminId) {
        this.updatedByAdminId = updatedByAdminId;
    }

    public String getAdminNotes() {
        return adminNotes;
    }

    public void setAdminNotes(String adminNotes) {
        this.adminNotes = adminNotes;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }

    /**
     * Get refund percentage for a given time range.
     * Returns 0 if range not found.
     */
    public int getRefundPercentage(String timeRange) {
        if (cancellationRefundPercentages == null) {
            return 0;
        }
        return cancellationRefundPercentages.getOrDefault(timeRange, 0);
    }

    /**
     * Get service-specific refund percentage.
     * Falls back to general policy if service-specific not found.
     */
    public int getRefundPercentage(String serviceType, String timeRange) {
        if (serviceSpecificRefundPolicies != null && serviceSpecificRefundPolicies.containsKey(serviceType)) {
            Map<String, Integer> servicePolicy = serviceSpecificRefundPolicies.get(serviceType);
            if (servicePolicy != null && servicePolicy.containsKey(timeRange)) {
                return servicePolicy.get(timeRange);
            }
        }
        return getRefundPercentage(timeRange);
    }

    @Override
    public String toString() {
        return "WalletConfiguration{" +
                "id='" + id + '\'' +
                ", version=" + version +
                ", active=" + active +
                ", welcomeFirstBonusInPaise=" + welcomeFirstBonusInPaise +
                ", welcomeSevenDayBonusInPaise=" + welcomeSevenDayBonusInPaise +
                ", maxWelcomeBonusInPaise=" + maxWelcomeBonusInPaise +
                ", sevenDayEligibilityDays=" + sevenDayEligibilityDays +
                ", useCalendarDays=" + useCalendarDays +
                '}';
    }
}
