package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.RefundRecord;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface RefundRecordRepository extends MongoRepository<RefundRecord, String> {
    List<RefundRecord> findByUserIdOrderByCreatedAtDesc(String userId);
    Optional<RefundRecord> findByBookingIdAndUserId(String bookingId, String userId);
    List<RefundRecord> findByRefundStatusOrderByCreatedAtDesc(String status);
}
