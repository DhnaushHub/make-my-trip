package com.makemytrip.makemytrip.controllers;

import com.makemytrip.makemytrip.controllers.dto.SearchHistoryRequest;
import com.makemytrip.makemytrip.models.SearchHistory;
import com.makemytrip.makemytrip.services.SearchHistoryService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.validation.annotation.Validated;

import java.util.List;

@RestController
@Validated
@RequestMapping("/api/search-history")
@PreAuthorize("isAuthenticated()")
public class SearchHistoryController {

    private final SearchHistoryService searchHistoryService;

    public SearchHistoryController(SearchHistoryService searchHistoryService) {
        this.searchHistoryService = searchHistoryService;
    }

    @PostMapping
    public ResponseEntity<SearchHistory> save(
            Authentication authentication,
            @Valid @RequestBody SearchHistoryRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(searchHistoryService.save(authentication.getName(), request));
    }

    @GetMapping
    public ResponseEntity<List<SearchHistory>> list(
            Authentication authentication,
            @Min(0) @RequestParam(defaultValue = "0") int page,
            @Min(1) @RequestParam(defaultValue = "25") int size
    ) {
        return ResponseEntity.ok(searchHistoryService.findForUser(
                authentication.getName(),
                PageRequest.of(page, Math.min(size, 100))
        ));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable String id, Authentication authentication) {
        return searchHistoryService.deleteForUser(id, authentication.getName())
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }
}
