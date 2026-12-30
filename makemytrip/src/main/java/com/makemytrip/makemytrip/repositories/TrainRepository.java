package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.Train;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface TrainRepository extends MongoRepository<Train, String> {
    List<Train> findBySourceContainingIgnoreCase(String source, Pageable pageable);
    List<Train> findByDestinationContainingIgnoreCase(String destination, Pageable pageable);
    List<Train> findBySourceContainingIgnoreCaseAndDestinationContainingIgnoreCase(
            String source, String destination, Pageable pageable
    );
    boolean existsByDemoRecordId(String demoRecordId);
    Page<Train> findByTrainNumberContainingIgnoreCaseOrTrainNameContainingIgnoreCaseOrSourceContainingIgnoreCaseOrDestinationContainingIgnoreCase(
            String trainNumber, String trainName, String source, String destination, Pageable pageable
    );
}
