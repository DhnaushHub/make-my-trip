package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.WalletTransaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface WalletTransactionRepository extends MongoRepository<WalletTransaction, String> {

    /**
     * Find transactions by user ID, ordered by creation date (newest first).
     */
    Page<WalletTransaction> findByUserIdOrderByCreatedAtDesc(String userId, Pageable pageable);

    /**
     * Find transactions by wallet ID, ordered by creation date (newest first).
     */
    Page<WalletTransaction> findByWalletIdOrderByCreatedAtDesc(String walletId, Pageable pageable);

    /**
     * Find transactions by booking ID.
     */
    List<WalletTransaction> findByBookingId(String bookingId);

    /**
     * Find transaction by unique reference.
     */
    Optional<WalletTransaction> findByTransactionReference(String transactionReference);

    /**
     * Find transaction by idempotency key.
     */
    Optional<WalletTransaction> findByIdempotencyKey(String idempotencyKey);

    /**
     * Find transactions by user ID and transaction type.
     */
    Page<WalletTransaction> findByUserIdAndTransactionTypeOrderByCreatedAtDesc(
            String userId, String transactionType, Pageable pageable);

    /**
     * Find transactions by booking ID and transaction type.
     */
    Optional<WalletTransaction> findByBookingIdAndTransactionType(String bookingId, String transactionType);
}
