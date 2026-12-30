package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.AdminRequest;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AdminRequestRepository extends MongoRepository<AdminRequest, String> {
    List<AdminRequest> findByStatusOrderByCreatedAtDesc(String status);
    List<AdminRequest> findByUserIdOrderByCreatedAtDesc(String userId);
    List<AdminRequest> findByRequestTypeOrderByCreatedAtDesc(String requestType);
    List<AdminRequest> findByBookingId(String bookingId);
}
