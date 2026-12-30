package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.AuthSession;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface AuthSessionRepository extends MongoRepository<AuthSession, String> {

    Optional<AuthSession> findByTokenIdAndUserIdAndRevokedFalse(String tokenId, String userId);

    java.util.List<AuthSession> findByUserIdAndRevokedFalse(String userId);
}
