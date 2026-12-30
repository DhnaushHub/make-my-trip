package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.SearchHistory;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface SearchHistoryRepository extends MongoRepository<SearchHistory, String> {

    List<SearchHistory> findByUserIdOrderByCreatedAtDesc(String userId, Pageable pageable);

    Optional<SearchHistory> findByIdAndUserId(String id, String userId);
}
