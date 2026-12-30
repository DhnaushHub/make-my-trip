package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.Cab;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface CabRepository extends MongoRepository<Cab, String> {
    List<Cab> findBySourceContainingIgnoreCaseAndDestinationContainingIgnoreCase(
            String source, String destination, Pageable pageable
    );
    boolean existsByDemoRecordId(String demoRecordId);
    Page<Cab> findByProviderNameContainingIgnoreCaseOrVehicleTypeContainingIgnoreCaseOrSourceContainingIgnoreCaseOrDestinationContainingIgnoreCase(
            String providerName, String vehicleType, String source, String destination, Pageable pageable
    );
}
