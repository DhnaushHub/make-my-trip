package com.makemytrip.makemytrip.controllers;

import com.makemytrip.makemytrip.services.LocationService;
import com.makemytrip.makemytrip.services.maps.GoogleMapsService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Map provider endpoints. Google Maps Platform is used only when a server-side
 * key is configured; otherwise every endpoint reports the provider as
 * unavailable so the frontend can fall back to stored SAMPLE/DEMO data and
 * clearly-labelled straight-line estimates.
 */
@RestController
@RequestMapping("/api/maps")
public class MapsController {

    private final GoogleMapsService googleMapsService;

    public MapsController(GoogleMapsService googleMapsService) {
        this.googleMapsService = googleMapsService;
    }

    @GetMapping("/config")
    public ResponseEntity<Map<String, Object>> config() {
        Map<String, Object> google = new LinkedHashMap<>();
        google.put("serverConfigured", googleMapsService.isServerConfigured());
        google.put("browserConfigured", googleMapsService.isBrowserConfigured());
        google.put("interactiveMap", "SVG_DATASET_FALLBACK");
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("googleMaps", google);
        out.put("note", "Interactive destination map uses stored coordinates. Google geocoding/routing activates when GOOGLE_MAPS_SERVER_API_KEY is configured.");
        return ResponseEntity.ok(out);
    }

    @GetMapping("/reverse-geocode")
    public ResponseEntity<Map<String, Object>> reverseGeocode(
            @RequestParam double lat,
            @RequestParam double lon,
            HttpServletRequest request
    ) {
        validateCoords(lat, lon);
        if (!rateLimited(request)) {
            return rateLimitedResponse();
        }
        Map<String, Object> result = googleMapsService.reverseGeocode(lat, lon);
        if (result == null) {
            Map<String, Object> out = unavailable("Google geocoding is not configured or did not return a result.");
            out.put("lat", lat);
            out.put("lon", lon);
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(out);
        }
        result.put("provider", "google");
        result.put("available", true);
        return ResponseEntity.ok(result);
    }

    @PostMapping("/distance")
    public ResponseEntity<Map<String, Object>> distance(
            @Valid @RequestBody RouteRequest body,
            HttpServletRequest request
    ) {
        validateCoords(body.originLat(), body.originLon());
        validateCoords(body.destinationLat(), body.destinationLon());
        if (body.originLat().doubleValue() == body.destinationLat().doubleValue()
                && body.originLon().doubleValue() == body.destinationLon().doubleValue()) {
            throw new IllegalArgumentException("Origin and destination must be different locations.");
        }
        if (!rateLimited(request)) {
            return rateLimitedResponse();
        }
        String mode = GoogleMapsService.normalizeMode(body.mode());
        Map<String, Object> matrix = googleMapsService.distanceMatrix(
                body.originLat(), body.originLon(), body.destinationLat(), body.destinationLon(), mode);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("available", matrix != null);
        out.put("mode", mode);
        out.put("origin", Map.of("lat", body.originLat(), "lon", body.originLon()));
        out.put("destination", Map.of("lat", body.destinationLat(), "lon", body.destinationLon()));
        // Always include an honestly-labelled straight-line measurement so the
        // UI can show *something* useful, never presented as road distance.
        out.put("straightLineKm", Math.round(LocationService.haversineKm(
                body.originLat(), body.originLon(), body.destinationLat(), body.destinationLon()) * 10.0) / 10.0);
        out.put("distanceType", matrix != null ? "ROAD_ROUTE" : "STRAIGHT_LINE_ESTIMATE_ONLY");
        if (matrix != null) {
            out.put("distanceKm", matrix.get("distanceKm"));
            out.put("distanceText", matrix.get("distanceText"));
            out.put("durationMinutes", matrix.get("durationMinutes"));
            out.put("durationText", matrix.get("durationText"));
            out.put("provider", "google");
        } else {
            out.put("message", "Road routing provider is not configured. Straight-line distance shown is a geometric estimate, not a route measurement.");
        }
        return ResponseEntity.ok(out);
    }

    @PostMapping("/route")
    public ResponseEntity<Map<String, Object>> route(
            @Valid @RequestBody RouteRequest body,
            HttpServletRequest request
    ) {
        validateCoords(body.originLat(), body.originLon());
        validateCoords(body.destinationLat(), body.destinationLon());
        if (body.originLat().doubleValue() == body.destinationLat().doubleValue()
                && body.originLon().doubleValue() == body.destinationLon().doubleValue()) {
            throw new IllegalArgumentException("Origin and destination must be different locations.");
        }
        if (!rateLimited(request)) {
            return rateLimitedResponse();
        }
        String mode = GoogleMapsService.normalizeMode(body.mode());
        Map<String, Object> route = googleMapsService.route(
                body.originLat(), body.originLon(), body.destinationLat(), body.destinationLon(), mode);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("available", route != null);
        out.put("mode", mode);
        if (route != null) {
            out.putAll(route);
            out.put("provider", "google");
            out.put("distanceType", "ROAD_ROUTE");
        } else {
            out.put("distanceType", "UNAVAILABLE");
            out.put("message", "Route provider is not configured. No route geometry or road distance is available.");
        }
        return ResponseEntity.ok(out);
    }

    private void validateCoords(double lat, double lon) {
        if (lat < -90 || lat > 90 || Double.isNaN(lat)) {
            throw new IllegalArgumentException("Latitude must be between -90 and 90.");
        }
        if (lon < -180 || lon > 180 || Double.isNaN(lon)) {
            throw new IllegalArgumentException("Longitude must be between -180 and 180.");
        }
    }

    private boolean rateLimited(HttpServletRequest request) {
        String key = request.getRemoteAddr() == null ? "unknown" : request.getRemoteAddr();
        return googleMapsService.allowRequest(key);
    }

    private ResponseEntity<Map<String, Object>> rateLimitedResponse() {
        Map<String, Object> out = unavailable("Too many map requests. Please wait a minute and try again.");
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).body(out);
    }

    private Map<String, Object> unavailable(String message) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("available", false);
        out.put("provider", "none");
        out.put("message", message);
        return out;
    }

    public record RouteRequest(
            @NotNull @DecimalMin("-90") @DecimalMax("90") Double originLat,
            @NotNull @DecimalMin("-180") @DecimalMax("180") Double originLon,
            @NotNull @DecimalMin("-90") @DecimalMax("90") Double destinationLat,
            @NotNull @DecimalMin("-180") @DecimalMax("180") Double destinationLon,
            String mode
    ) {
        // Compact constructor normalizes locale-independent values.
        public RouteRequest {
            mode = mode == null ? "driving" : mode.trim().toLowerCase(Locale.ROOT);
        }
    }
}
