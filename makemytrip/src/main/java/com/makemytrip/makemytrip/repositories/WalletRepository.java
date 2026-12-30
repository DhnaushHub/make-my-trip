package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.Wallet;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface WalletRepository extends MongoRepository<Wallet, String> {

    /**
     * Find wallet by user ID.
     * Each user should have at most one wallet.
     */
    Optional<Wallet> findByUserId(String userId);

    /**
     * Check if a wallet exists for a user.
     */
    boolean existsByUserId(String userId);
}
