package com.makemytrip.makemytrip.models;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.Map;

/**
 * Immutable transaction record for all wallet operations.
 * Every wallet operation (credit, debit, refund) must create a transaction record.
 * Never delete financial transaction history - use compensating transactions for corrections.
 */
@Document(collection = "wallet_transactions")
@CompoundIndex(name = "wallet_transactions_user_created", def = "{'userId': 1, 'createdAt': -1}")
@CompoundIndex(name = "wallet_transactions_wallet_created", def = "{'walletId': 1, 'createdAt': -1}")
@CompoundIndex(name = "wallet_transactions_booking", def = "{'bookingId': 1, 'transactionType': 1}")
public class WalletTransaction {

    @Id
    private String id;

    /**
     * Unique transaction reference for external tracking.
     * Format: WTX-{timestamp}-{random}
     */
    @Indexed(unique = true)
    private String transactionReference;

    @Indexed
    private String userId; // Owner of the wallet

    @Indexed
    private String walletId; // Reference to Wallet document

    /**
     * Optional: Reference to the booking this transaction relates to.
     */
    @Indexed
    private String bookingId;

    /**
     * Optional: Human-readable booking reference for display.
     */
    @Indexed
    private String bookingReference;

    /**
     * Transaction type:
     * WELCOME_BONUS - Initial signup reward
     * PROGRESSIVE_BONUS - Additional milestone reward
     * BOOKING_DEBIT - Payment for a booking
     * CANCELLATION_REFUND - Refund after cancellation
     * ADMIN_ADJUSTMENT - Manual admin credit/debit
     * REVERSAL - Compensating transaction for error correction
     */
    @Indexed
    private String transactionType;

    /**
     * Transaction amount in paise.
     * Positive for credits, negative for debits.
     */
    private Long amountInPaise;

    /**
     * Wallet balance before this transaction in paise.
     */
    private Long balanceBeforeInPaise;

    /**
     * Wallet balance after this transaction in paise.
     */
    private Long balanceAfterInPaise;

    /**
     * Transaction status:
     * PENDING - Initiated but not yet committed
     * COMPLETED - Successfully applied to wallet
     * FAILED - Transaction could not be completed
     * REVERSED - Compensated by another transaction
     */
    @Indexed
    private String transactionStatus = "PENDING";

    /**
     * Human-readable description of the transaction.
     */
    private String description;

    /**
     * Additional metadata as key-value pairs.
     * Can include: cancellation percentage, refund reason, admin notes, etc.
     */
    private Map<String, Object> metadata;

    /**
     * Idempotency key to prevent duplicate transactions.
     * Clients should provide a unique key for each operation.
     */
    @Indexed(unique = true, sparse = true)
    private String idempotencyKey;

    /**
     * If this is a reversal, reference the original transaction ID.
     */
    @Indexed
    private String originalTransactionId;

    /**
     * If this transaction was reversed, reference the reversal transaction ID.
     */
    @Indexed
    private String reversalTransactionId;

    /**
     * Error details if transaction failed.
     */
    private String failureReason;

    @CreatedDate
    private Instant createdAt;

    public WalletTransaction() {
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getTransactionReference() {
        return transactionReference;
    }

    public void setTransactionReference(String transactionReference) {
        this.transactionReference = transactionReference;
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

    public String getBookingId() {
        return bookingId;
    }

    public void setBookingId(String bookingId) {
        this.bookingId = bookingId;
    }

    public String getBookingReference() {
        return bookingReference;
    }

    public void setBookingReference(String bookingReference) {
        this.bookingReference = bookingReference;
    }

    public String getTransactionType() {
        return transactionType;
    }

    public void setTransactionType(String transactionType) {
        this.transactionType = transactionType;
    }

    public Long getAmountInPaise() {
        return amountInPaise;
    }

    public void setAmountInPaise(Long amountInPaise) {
        this.amountInPaise = amountInPaise;
    }

    public Long getBalanceBeforeInPaise() {
        return balanceBeforeInPaise;
    }

    public void setBalanceBeforeInPaise(Long balanceBeforeInPaise) {
        this.balanceBeforeInPaise = balanceBeforeInPaise;
    }

    public Long getBalanceAfterInPaise() {
        return balanceAfterInPaise;
    }

    public void setBalanceAfterInPaise(Long balanceAfterInPaise) {
        this.balanceAfterInPaise = balanceAfterInPaise;
    }

    public String getTransactionStatus() {
        return transactionStatus;
    }

    public void setTransactionStatus(String transactionStatus) {
        this.transactionStatus = transactionStatus;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Map<String, Object> getMetadata() {
        return metadata;
    }

    public void setMetadata(Map<String, Object> metadata) {
        this.metadata = metadata;
    }

    public String getIdempotencyKey() {
        return idempotencyKey;
    }

    public void setIdempotencyKey(String idempotencyKey) {
        this.idempotencyKey = idempotencyKey;
    }

    public String getOriginalTransactionId() {
        return originalTransactionId;
    }

    public void setOriginalTransactionId(String originalTransactionId) {
        this.originalTransactionId = originalTransactionId;
    }

    public String getReversalTransactionId() {
        return reversalTransactionId;
    }

    public void setReversalTransactionId(String reversalTransactionId) {
        this.reversalTransactionId = reversalTransactionId;
    }

    public String getFailureReason() {
        return failureReason;
    }

    public void setFailureReason(String failureReason) {
        this.failureReason = failureReason;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    /**
     * Check if this is a credit transaction (positive amount).
     */
    public boolean isCredit() {
        return amountInPaise != null && amountInPaise > 0;
    }

    /**
     * Check if this is a debit transaction (negative amount).
     */
    public boolean isDebit() {
        return amountInPaise != null && amountInPaise < 0;
    }

    /**
     * Check if transaction completed successfully.
     */
    public boolean isCompleted() {
        return "COMPLETED".equals(transactionStatus);
    }

    /**
     * Check if transaction failed.
     */
    public boolean isFailed() {
        return "FAILED".equals(transactionStatus);
    }

    @Override
    public String toString() {
        return "WalletTransaction{" +
                "id='" + id + '\'' +
                ", transactionReference='" + transactionReference + '\'' +
                ", userId='" + userId + '\'' +
                ", walletId='" + walletId + '\'' +
                ", bookingId='" + bookingId + '\'' +
                ", transactionType='" + transactionType + '\'' +
                ", amountInPaise=" + amountInPaise +
                ", balanceBeforeInPaise=" + balanceBeforeInPaise +
                ", balanceAfterInPaise=" + balanceAfterInPaise +
                ", transactionStatus='" + transactionStatus + '\'' +
                ", description='" + description + '\'' +
                '}';
    }
}
