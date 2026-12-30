package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.TourismDestination;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface TourismDestinationRepository extends MongoRepository<TourismDestination, String> {
    List<TourismDestination> findByStateIgnoreCase(String state);
    List<TourismDestination> findByStateIgnoreCaseAndDistrictIgnoreCase(String state, String district);
    List<TourismDestination> findByPopularTrue();
    boolean existsByNameIgnoreCaseAndDistrictIgnoreCase(String name, String district);
    boolean existsByNameIgnoreCaseAndStateIgnoreCaseAndDistrictIgnoreCase(String name, String state, String district);
    boolean existsByDestinationCode(String destinationCode);
    List<TourismDestination> findByNameContainingIgnoreCase(String name);
    Page<TourismDestination> findByNameContainingIgnoreCase(String name, Pageable pageable);
    List<TourismDestination> findByState(String state);
    Page<TourismDestination> findByState(String state, Pageable pageable);
    List<TourismDestination> findByCategory(String category);
    Page<TourismDestination> findByCategory(String category, Pageable pageable);
    List<TourismDestination> findByStateAndDistrict(String state, String district);
    List<TourismDestination> findByStateAndDistrictAndCategory(String state, String district, String category);
}
