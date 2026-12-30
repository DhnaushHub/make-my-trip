package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.WalletClaim;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface WalletClaimRepository extends MongoRepository<WalletClaim, String> {

    /**
     * Find a specific claim by user ID and reward type.
     * Used to check if a user has already claimed a specific reward.
     */
    Optional<WalletClaim> findByUserIdAndRewardType(String userId, String rewardType);

    /**
     * Find all claims for a user.
     */
    List<WalletClaim> findByUserId(String userId);

    /**
     * Find all claims with a specific status.
     */
    List<WalletClaim> findByClaimStatus(String claimStatus);

    /**
     * Check if a user has a specific claim record (regardless of status).
     */
    boolean existsByUserIdAndRewardType(String userId, String rewardType);
}
