package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.DestinationReview;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface DestinationReviewRepository extends MongoRepository<DestinationReview, String> {
    List<DestinationReview> findByDestinationIdOrderByCreatedAtDesc(String destinationId);
}
