package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.SampleBookingRecord;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface SampleBookingRecordRepository extends MongoRepository<SampleBookingRecord, String> {
    boolean existsByBookingId(String bookingId);
    List<SampleBookingRecord> findByServiceType(String serviceType);
}
