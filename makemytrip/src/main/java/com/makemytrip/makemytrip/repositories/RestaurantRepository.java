package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.Restaurant;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface RestaurantRepository extends MongoRepository<Restaurant, String> {
    Optional<Restaurant> findByDemoRecordId(String demoRecordId);
    boolean existsByDemoRecordId(String demoRecordId);
    Page<Restaurant> findByRestaurantNameContainingIgnoreCaseOrCityContainingIgnoreCaseOrCuisineContainingIgnoreCase(
            String restaurantName, String city, String cuisine, Pageable pageable
    );
}
