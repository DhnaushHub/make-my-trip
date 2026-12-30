package com.makemytrip.makemytrip.models;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.annotation.Version;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

/**
 * Demo Wallet for storing customer's simulated money balance.
 * All amounts are stored in paise (minor currency units) to avoid floating-point issues.
 * 1 INR = 100 paise
 * ₹1,00,000 = 10,000,000 paise
 */
@Document(collection = "wallets")
public class Wallet {

    @Id
    private String id;

    @Indexed(unique = true)
    private String userId; // Owner of this wallet - references User.id

    private String currency = "INR";

    /**
     * Current available balance in paise.
     * Must never be negative.
     */
    private Long balanceInPaise = 0L;

    /**
     * Total amount ever credited to this wallet in paise.
     * Includes bonuses, refunds, and admin adjustments.
     */
    private Long totalCreditedInPaise = 0L;

    /**
     * Total amount ever debited from this wallet in paise.
     * Includes booking payments and admin adjustments.
     */
    private Long totalDebitedInPaise = 0L;

    /**
     * Total amount refunded to this wallet in paise.
     * Tracks cancellation refunds separately.
     */
    private Long totalRefundedInPaise = 0L;

    /**
     * Wallet status: ACTIVE, SUSPENDED, FROZEN
     * SUSPENDED: Cannot claim bonuses or make new payments
     * FROZEN: All operations blocked (admin action only)
     */
    private String walletStatus = "ACTIVE";

    @CreatedDate
    private Instant createdAt;

    @LastModifiedDate
    private Instant updatedAt;

    /**
     * Optimistic locking version for concurrent operations.
     * Prevents race conditions on balance updates.
     */
    @Version
    private Long version;

    public Wallet() {
    }

    public Wallet(String userId) {
        this.userId = userId;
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

    public String getCurrency() {
        return currency;
    }

    public void setCurrency(String currency) {
        this.currency = currency;
    }

    public Long getBalanceInPaise() {
        return balanceInPaise;
    }

    public void setBalanceInPaise(Long balanceInPaise) {
        this.balanceInPaise = balanceInPaise;
    }

    public Long getTotalCreditedInPaise() {
        return totalCreditedInPaise;
    }

    public void setTotalCreditedInPaise(Long totalCreditedInPaise) {
        this.totalCreditedInPaise = totalCreditedInPaise;
    }

    public Long getTotalDebitedInPaise() {
        return totalDebitedInPaise;
    }

    public void setTotalDebitedInPaise(Long totalDebitedInPaise) {
        this.totalDebitedInPaise = totalDebitedInPaise;
    }

    public Long getTotalRefundedInPaise() {
        return totalRefundedInPaise;
    }

    public void setTotalRefundedInPaise(Long totalRefundedInPaise) {
        this.totalRefundedInPaise = totalRefundedInPaise;
    }

    public String getWalletStatus() {
        return walletStatus;
    }

    public void setWalletStatus(String walletStatus) {
        this.walletStatus = walletStatus;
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

    public Long getVersion() {
        return version;
    }

    public void setVersion(Long version) {
        this.version = version;
    }

    /**
     * Check if wallet is active and can perform operations.
     */
    public boolean isActive() {
        return "ACTIVE".equals(walletStatus);
    }

    /**
     * Check if wallet is suspended or frozen.
     */
    public boolean isRestricted() {
        return !"ACTIVE".equals(walletStatus);
    }

    @Override
    public String toString() {
        return "Wallet{" +
                "id='" + id + '\'' +
                ", userId='" + userId + '\'' +
                ", currency='" + currency + '\'' +
                ", balanceInPaise=" + balanceInPaise +
                ", totalCreditedInPaise=" + totalCreditedInPaise +
                ", totalDebitedInPaise=" + totalDebitedInPaise +
                ", totalRefundedInPaise=" + totalRefundedInPaise +
                ", walletStatus='" + walletStatus + '\'' +
                ", version=" + version +
                '}';
    }
}
