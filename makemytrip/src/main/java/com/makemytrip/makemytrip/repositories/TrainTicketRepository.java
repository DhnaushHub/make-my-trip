package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.TrainTicket;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface TrainTicketRepository extends MongoRepository<TrainTicket, String> {

    List<TrainTicket> findByUserIdOrderByCreatedAtDesc(String userId, Pageable pageable);

    Optional<TrainTicket> findByIdAndUserId(String id, String userId);

    Optional<TrainTicket> findByBookingId(String bookingId);
}
