package com.makemytrip.makemytrip.controllers;

import com.makemytrip.makemytrip.search.DestinationSuggestion;
import com.makemytrip.makemytrip.search.NearbyServicesResponse;
import com.makemytrip.makemytrip.services.TravelCatalogSearchService;
import jakarta.validation.constraints.Min;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@Validated
@RequestMapping("/api/destinations")
public class DestinationSearchController {

    private final TravelCatalogSearchService travelCatalogSearchService;

    public DestinationSearchController(TravelCatalogSearchService travelCatalogSearchService) {
        this.travelCatalogSearchService = travelCatalogSearchService;
    }

    @GetMapping("/suggest")
    public ResponseEntity<List<DestinationSuggestion>> suggest(
            @RequestParam(required = false, defaultValue = "") String q,
            @Min(1) @RequestParam(defaultValue = "8") int limit
    ) {
        return ResponseEntity.ok(travelCatalogSearchService.suggestDestinations(q, limit));
    }

    @GetMapping("/nearby-services")
    public ResponseEntity<NearbyServicesResponse> nearby(
            @RequestParam(required = false, defaultValue = "") String location
    ) {
        if (location == null || location.isBlank()) {
            return ResponseEntity.badRequest().build();
        }
        return ResponseEntity.ok(travelCatalogSearchService.nearbyServices(location.trim()));
    }
}
