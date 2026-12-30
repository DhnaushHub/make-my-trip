package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.Notification;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;

@Repository
public interface NotificationRepository extends MongoRepository<Notification, String> {
    List<Notification> findByUserId(String userId);
    List<Notification> findByUserIdAndReadFalse(String userId);
    List<Notification> findByUserIdOrderByCreatedAtDesc(String userId, Pageable pageable);
    Optional<Notification> findByIdAndUserId(String id, String userId);
    long countByUserIdAndReadFalse(String userId);
}
