package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.Bus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface BusRepository extends MongoRepository<Bus, String> {
    List<Bus> findBySourceContainingIgnoreCase(String source, Pageable pageable);
    List<Bus> findByDestinationContainingIgnoreCase(String destination, Pageable pageable);
    List<Bus> findBySourceContainingIgnoreCaseAndDestinationContainingIgnoreCase(
            String source, String destination, Pageable pageable
    );
    boolean existsByDemoRecordId(String demoRecordId);
    Page<Bus> findByOperatorNameContainingIgnoreCaseOrBusNumberContainingIgnoreCaseOrSourceContainingIgnoreCaseOrDestinationContainingIgnoreCase(
            String operatorName, String busNumber, String source, String destination, Pageable pageable
    );
}
