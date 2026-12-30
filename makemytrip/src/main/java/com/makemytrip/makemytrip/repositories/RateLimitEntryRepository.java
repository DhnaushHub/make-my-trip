package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.RateLimitEntry;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface RateLimitEntryRepository extends MongoRepository<RateLimitEntry, String> {
}
