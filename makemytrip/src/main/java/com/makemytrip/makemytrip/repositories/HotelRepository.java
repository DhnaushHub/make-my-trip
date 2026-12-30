package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.Hotel;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface HotelRepository extends MongoRepository<Hotel, String> {
    List<Hotel> findByLocationContainingIgnoreCase(String location, Pageable pageable);
    boolean existsByDemoRecordId(String demoRecordId);
    Page<Hotel> findByHotelNameContainingIgnoreCaseOrLocationContainingIgnoreCase(
            String hotelName, String location, Pageable pageable
    );
}
