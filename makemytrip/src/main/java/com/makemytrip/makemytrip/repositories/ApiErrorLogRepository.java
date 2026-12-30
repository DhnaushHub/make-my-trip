package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.ApiErrorLog;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ApiErrorLogRepository extends MongoRepository<ApiErrorLog, String> {
    List<ApiErrorLog> findTop50ByOrderByCreatedAtDesc();
}
