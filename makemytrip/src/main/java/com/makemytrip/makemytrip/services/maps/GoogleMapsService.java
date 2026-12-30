package com.makemytrip.makemytrip.services.maps;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Optional Google Maps Platform client. All calls are server-side so the API
 * key never reaches the browser. When no key is configured every method reports
 * the provider as unavailable and callers must fall back to stored SAMPLE/DEMO
 * data or clearly-labelled estimates.
 */
@Service
public class GoogleMapsService {

    private static final String GEOCODE_URL = "https://maps.googleapis.com/maps/api/geocode/json";
    private static final String DISTANCE_MATRIX_URL = "https://maps.googleapis.com/maps/api/distancematrix/json";
    private static final String DIRECTIONS_URL = "https://maps.googleapis.com/maps/api/directions/json";
    private static final Duration TIMEOUT = Duration.ofSeconds(8);
    private static final int RATE_LIMIT_PER_MINUTE = 30;

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    @Value("${app.maps.google.server-api-key:}")
    private String serverApiKey;

    @Value("${app.maps.google.browser-api-key:}")
    private String browserApiKey;

    private final Map<String, long[]> rateWindows = new ConcurrentHashMap<>();

    public GoogleMapsService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public boolean isServerConfigured() {
        return hasText(serverApiKey);
    }

    public boolean isBrowserConfigured() {
        return hasText(browserApiKey);
    }

    public boolean allowRequest(String clientKey) {
        long now = System.currentTimeMillis();
        long[] window = rateWindows.compute(clientKey, (k, v) -> {
            if (v == null || now - v[0] > 60_000) return new long[]{now, 1};
            v[1]++;
            return v;
        });
        return window[1] <= RATE_LIMIT_PER_MINUTE;
    }

    /** Reverse geocode coordinates to a readable address. Returns null when unavailable. */
    public Map<String, Object> reverseGeocode(double lat, double lon) {
        if (!isServerConfigured()) return null;
        String url = GEOCODE_URL + "?latlng=" + lat + "," + lon + "&key=" + enc(serverApiKey);
        JsonNode root = getJson(url);
        if (root == null || !"OK".equalsIgnoreCase(root.path("status").asText(""))) return null;
        JsonNode result = root.path("results").isArray() && root.path("results").size() > 0
                ? root.path("results").get(0) : null;
        if (result == null) return null;
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("formattedAddress", result.path("formatted_address").asText(""));
        out.put("placeId", result.path("place_id").asText(""));
        JsonNode location = result.path("geometry").path("location");
        out.put("lat", location.path("lat").asDouble());
        out.put("lon", location.path("lng").asDouble());
        return out;
    }

    /** Road distance/duration via Distance Matrix. Returns null when unavailable. */
    public Map<String, Object> distanceMatrix(double oLat, double oLon, double dLat, double dLon, String mode) {
        if (!isServerConfigured()) return null;
        String m = Set.of("driving", "walking", "bicycling", "transit").contains(mode) ? mode : "driving";
        String url = DISTANCE_MATRIX_URL
                + "?origins=" + oLat + "," + oLon
                + "&destinations=" + dLat + "," + dLon
                + "&mode=" + m + "&key=" + enc(serverApiKey);
        JsonNode root = getJson(url);
        if (root == null || !"OK".equalsIgnoreCase(root.path("status").asText(""))) return null;
        JsonNode element = root.path("rows").path(0).path("elements").path(0);
        if (!"OK".equalsIgnoreCase(element.path("status").asText(""))) return null;
        JsonNode dist = element.path("distance");
        JsonNode dur = element.path("duration");
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("distanceMeters", dist.path("value").asDouble());
        out.put("distanceKm", Math.round(dist.path("value").asDouble() / 100.0) / 10.0);
        out.put("distanceText", dist.path("text").asText(""));
        out.put("durationSeconds", dur.path("value").asDouble());
        out.put("durationMinutes", Math.round(dur.path("value").asDouble() / 60.0));
        out.put("durationText", dur.path("text").asText(""));
        out.put("mode", m);
        return out;
    }

    /** Route geometry via Directions API. Returns null when unavailable. */
    public Map<String, Object> route(double oLat, double oLon, double dLat, double dLon, String mode) {
        Map<String, Object> matrix = distanceMatrix(oLat, oLon, dLat, dLon, mode);
        if (matrix == null) return null;
        if (!isServerConfigured()) return null;
        String m = (String) matrix.get("mode");
        String url = DIRECTIONS_URL
                + "?origin=" + oLat + "," + oLon
                + "&destination=" + dLat + "," + dLon
                + "&mode=" + m + "&overview=full&key=" + enc(serverApiKey);
        JsonNode root = getJson(url);
        if (root == null || !"OK".equalsIgnoreCase(root.path("status").asText(""))) {
            matrix.put("polyline", null);
            return matrix;
        }
        JsonNode leg = root.path("routes").path(0).path("legs").path(0);
        JsonNode overview = root.path("routes").path(0).path("overview_polyline");
        double fallbackMeters = ((Number) matrix.getOrDefault("distanceMeters", 0.0)).doubleValue();
        double fallbackSeconds = ((Number) matrix.getOrDefault("durationSeconds", 0.0)).doubleValue();
        matrix.put("distanceMeters", leg.path("distance").path("value").asDouble(fallbackMeters));
        matrix.put("distanceKm", Math.round(leg.path("distance").path("value").asDouble(fallbackMeters) / 100.0) / 10.0);
        matrix.put("distanceText", leg.path("distance").path("text").asText((String) matrix.get("distanceText")));
        matrix.put("durationSeconds", leg.path("duration").path("value").asDouble(fallbackSeconds));
        matrix.put("durationMinutes", Math.round(leg.path("duration").path("value").asDouble(fallbackSeconds) / 60.0));
        matrix.put("durationText", leg.path("duration").path("text").asText((String) matrix.get("durationText")));
        matrix.put("polyline", overview.path("points").asText(null));
        return matrix;
    }

    private JsonNode getJson(String url) {
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                    .timeout(TIMEOUT)
                    .GET()
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) return null;
            return objectMapper.readTree(response.body());
        } catch (Exception ex) {
            return null;
        }
    }

    private static boolean hasText(String v) {
        return v != null && !v.isBlank();
    }

    private static String enc(String v) {
        return URLEncoder.encode(v, StandardCharsets.UTF_8);
    }

    public static String normalizeMode(String mode) {
        if (mode == null) return "driving";
        String m = mode.trim().toLowerCase(Locale.ROOT);
        return switch (m) {
            case "walk", "walking" -> "walking";
            case "bike", "bicycle", "bicycling" -> "bicycling";
            case "transit", "train", "bus" -> "transit";
            default -> "driving";
        };
    }
}
