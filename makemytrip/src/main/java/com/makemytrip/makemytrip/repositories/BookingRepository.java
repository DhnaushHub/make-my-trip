package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.Booking;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BookingRepository extends MongoRepository<Booking, String> {
    List<Booking> findByUserIdOrderByCreatedAtDesc(String userId, Pageable pageable);
    Optional<Booking> findByIdAndUserId(String id, String userId);
    long countByUserId(String userId);
    Page<Booking> findAll(Pageable pageable);
    Page<Booking> findByStatus(String status, Pageable pageable);
    Page<Booking> findByBookingType(String bookingType, Pageable pageable);
    Page<Booking> findByStatusAndBookingType(String status, String bookingType, Pageable pageable);
}
