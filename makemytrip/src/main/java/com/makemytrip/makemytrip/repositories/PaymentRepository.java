package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.Payment;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends MongoRepository<Payment, String> {
    Optional<Payment> findByProviderOrderIdAndUserId(String providerOrderId, String userId);
    Optional<Payment> findByProviderOrderId(String providerOrderId);
    Optional<Payment> findByProviderPaymentId(String providerPaymentId);
    Optional<Payment> findTopByBookingIdAndUserIdOrderByCreatedAtDesc(String bookingId, String userId);
    List<Payment> findByUserIdOrderByCreatedAtDesc(String userId);
    Optional<Payment> findByBookingIdAndUserIdAndStatus(String bookingId, String userId, String status);
    Optional<Payment> findByIdempotencyKey(String idempotencyKey);
    List<Payment> findByStatusNotInAndCreatedAtBefore(List<String> statuses, LocalDateTime cutoff);
}
