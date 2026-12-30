package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.CancellationRecord;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface CancellationRepository extends MongoRepository<CancellationRecord, String> {
    List<CancellationRecord> findByUserIdOrderByCancelledAtDesc(String userId);
    Optional<CancellationRecord> findByBookingIdAndUserId(String bookingId, String userId);
    List<CancellationRecord> findByCancelledAtBetween(LocalDateTime start, LocalDateTime end);
    List<CancellationRecord> findAll();
}
