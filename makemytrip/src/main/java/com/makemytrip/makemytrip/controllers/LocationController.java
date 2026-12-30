package com.makemytrip.makemytrip.controllers;

import com.makemytrip.makemytrip.search.NearbyLocationsResponse;
import com.makemytrip.makemytrip.services.LocationService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/api/locations")
public class LocationController {

    private final LocationService locationService;

    public LocationController(LocationService locationService) {
        this.locationService = locationService;
    }

    /**
     * Nearby discovery over the stored SAMPLE/DEMO catalogue.
     * Coordinates are only returned for listings whose position is resolvable
     * from persisted data — nothing is fabricated.
     */
    @GetMapping("/nearby")
    public ResponseEntity<NearbyLocationsResponse> nearby(
            @RequestParam double lat,
            @RequestParam double lon,
            @RequestParam(defaultValue = "50") double radiusKm,
            @RequestParam(defaultValue = "all") String category,
            @Min(1) @Max(LocationService.MAX_LIMIT) @RequestParam(defaultValue = "40") int limit
    ) {
        return ResponseEntity.ok(locationService.nearby(lat, lon, radiusKm, category, limit));
    }
}
