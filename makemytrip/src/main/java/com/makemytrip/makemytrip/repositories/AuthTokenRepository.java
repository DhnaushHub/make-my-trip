package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.AuthToken;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface AuthTokenRepository extends MongoRepository<AuthToken, String> {
    Optional<AuthToken> findByTokenHashAndPurposeAndUsedFalse(String tokenHash, String purpose);
    void deleteByUserIdAndPurpose(String userId, String purpose);
}
