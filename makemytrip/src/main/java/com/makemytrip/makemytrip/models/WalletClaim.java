package com.makemytrip.makemytrip.models;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

/**
 * Tracks bonus claims to prevent duplicate rewards.
 * Each claim represents a customer claiming a specific reward type.
 */
@Document(collection = "wallet_claims")
@CompoundIndex(name = "wallet_claims_user_type", def = "{'userId': 1, 'rewardType': 1}", unique = true)
public class WalletClaim {

    @Id
    private String id;

    @Indexed
    private String userId; // Customer who claimed the reward

    @Indexed
    private String walletId; // Wallet that received the credit

    /**
     * Reward type:
     * WELCOME_FIRST - First login reward (₹50,000)
     * WELCOME_SEVEN_DAY - Seven-day milestone reward (₹50,000)
     * PROGRESSIVE_CUSTOM - Custom admin-configured reward
     */
    @Indexed
    private String rewardType;

    /**
     * Amount claimed in paise.
     */
    private Long amountInPaise;

    /**
     * When the customer became eligible for this reward.
     * For seven-day reward, this is account creation + 7 days.
     */
    private Instant eligibilityTimestamp;

    /**
     * When the claim was processed.
     */
    @CreatedDate
    private Instant claimedAt;

    /**
     * Reference to the transaction that credited this bonus.
     */
    @Indexed
    private String transactionId;

    /**
     * Reference to the transaction record.
     */
    @Indexed
    private String transactionReference;

    /**
     * Claim status:
     * ELIGIBLE - Reward is available to claim
     * CLAIMED - Reward has been successfully claimed
     * EXPIRED - Reward eligibility expired
     */
    @Indexed
    private String claimStatus = "ELIGIBLE";

    @LastModifiedDate
    private Instant updatedAt;

    /**
     * Admin notes for custom rewards.
     */
    private String adminNotes;

    public WalletClaim() {
    }

    public WalletClaim(String userId, String rewardType, Long amountInPaise) {
        this.userId = userId;
        this.rewardType = rewardType;
        this.amountInPaise = amountInPaise;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public String getWalletId() {
        return walletId;
    }

    public void setWalletId(String walletId) {
        this.walletId = walletId;
    }

    public String getRewardType() {
        return rewardType;
    }

    public void setRewardType(String rewardType) {
        this.rewardType = rewardType;
    }

    public Long getAmountInPaise() {
        return amountInPaise;
    }

    public void setAmountInPaise(Long amountInPaise) {
        this.amountInPaise = amountInPaise;
    }

    public Instant getEligibilityTimestamp() {
        return eligibilityTimestamp;
    }

    public void setEligibilityTimestamp(Instant eligibilityTimestamp) {
        this.eligibilityTimestamp = eligibilityTimestamp;
    }

    public Instant getClaimedAt() {
        return claimedAt;
    }

    public void setClaimedAt(Instant claimedAt) {
        this.claimedAt = claimedAt;
    }

    public String getTransactionId() {
        return transactionId;
    }

    public void setTransactionId(String transactionId) {
        this.transactionId = transactionId;
    }

    public String getTransactionReference() {
        return transactionReference;
    }

    public void setTransactionReference(String transactionReference) {
        this.transactionReference = transactionReference;
    }

    public String getClaimStatus() {
        return claimStatus;
    }

    public void setClaimStatus(String claimStatus) {
        this.claimStatus = claimStatus;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }

    public String getAdminNotes() {
        return adminNotes;
    }

    public void setAdminNotes(String adminNotes) {
        this.adminNotes = adminNotes;
    }

    /**
     * Check if this reward has been claimed.
     */
    public boolean isClaimed() {
        return "CLAIMED".equals(claimStatus);
    }

    /**
     * Check if this reward is eligible to be claimed.
     */
    public boolean isEligible() {
        return "ELIGIBLE".equals(claimStatus);
    }

    @Override
    public String toString() {
        return "WalletClaim{" +
                "id='" + id + '\'' +
                ", userId='" + userId + '\'' +
                ", walletId='" + walletId + '\'' +
                ", rewardType='" + rewardType + '\'' +
                ", amountInPaise=" + amountInPaise +
                ", claimStatus='" + claimStatus + '\'' +
                ", eligibilityTimestamp=" + eligibilityTimestamp +
                ", claimedAt=" + claimedAt +
                '}';
    }
}
