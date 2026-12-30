package com.makemytrip.makemytrip.services;

import com.makemytrip.makemytrip.controllers.dto.SearchHistoryRequest;
import com.makemytrip.makemytrip.models.SearchHistory;
import com.makemytrip.makemytrip.repositories.SearchHistoryRepository;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class SearchHistoryService {

    private final SearchHistoryRepository searchHistoryRepository;

    public SearchHistoryService(SearchHistoryRepository searchHistoryRepository) {
        this.searchHistoryRepository = searchHistoryRepository;
    }

    public SearchHistory save(String userId, SearchHistoryRequest request) {
        SearchHistory history = new SearchHistory();
        history.setUserId(userId);
        history.setCategory(request.category().toUpperCase(java.util.Locale.ROOT));
        history.setSource(clean(request.source()));
        history.setDestination(request.destination().trim());
        history.setTravelDate(clean(request.travelDate()));
        history.setPassengers(request.passengers());
        history.setFilters(sanitizeFilters(request.filters()));
        return searchHistoryRepository.save(history);
    }

    public List<SearchHistory> findForUser(String userId, Pageable pageable) {
        return searchHistoryRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);
    }

    public Optional<SearchHistory> findForUserById(String id, String userId) {
        return searchHistoryRepository.findByIdAndUserId(id, userId);
    }

    public boolean deleteForUser(String id, String userId) {
        return searchHistoryRepository.findByIdAndUserId(id, userId)
                .map(history -> {
                    searchHistoryRepository.delete(history);
                    return true;
                })
                .orElse(false);
    }

    private Map<String, String> sanitizeFilters(Map<String, String> filters) {
        if (filters == null || filters.isEmpty()) {
            return Map.of();
        }
        if (filters.size() > 12) {
            throw new IllegalArgumentException("Too many search filters.");
        }
        filters.forEach((key, value) -> {
            if (key == null || value == null || key.length() > 40 || value.length() > 100) {
                throw new IllegalArgumentException("Search filters contain an invalid value.");
            }
        });
        return Map.copyOf(filters);
    }

    private String clean(String value) {
        return value == null ? null : value.trim();
    }
}
