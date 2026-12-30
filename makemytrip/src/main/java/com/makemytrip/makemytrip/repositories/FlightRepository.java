package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.Flight;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface FlightRepository extends MongoRepository<Flight, String> {
    List<Flight> findByFromContainingIgnoreCase(String from, Pageable pageable);
    List<Flight> findByToContainingIgnoreCase(String to, Pageable pageable);
    List<Flight> findByFromContainingIgnoreCaseAndToContainingIgnoreCase(
            String from, String to, Pageable pageable
    );
    boolean existsByDemoRecordId(String demoRecordId);
    Page<Flight> findByFlightNoContainingIgnoreCaseOrAirlineContainingIgnoreCaseOrFromContainingIgnoreCaseOrToContainingIgnoreCase(
            String flightNo, String airline, String from, String to, Pageable pageable
    );
}
