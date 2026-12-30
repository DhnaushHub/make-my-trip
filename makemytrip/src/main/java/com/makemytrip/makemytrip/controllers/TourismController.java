package com.makemytrip.makemytrip.controllers;

import com.makemytrip.makemytrip.models.DestinationReview;
import com.makemytrip.makemytrip.models.TourismDestination;
import com.makemytrip.makemytrip.models.User;
import com.makemytrip.makemytrip.repositories.DestinationReviewRepository;
import com.makemytrip.makemytrip.repositories.TourismDestinationRepository;
import com.makemytrip.makemytrip.services.DatasetImportService;
import com.makemytrip.makemytrip.services.TravelCatalogSearchService;
import com.makemytrip.makemytrip.services.UserServices;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/tourism")
public class TourismController {

    private final TourismDestinationRepository destinationRepository;
    private final DestinationReviewRepository reviewRepository;
    private final TravelCatalogSearchService travelCatalogSearchService;
    private final DatasetImportService datasetImportService;
    private final UserServices userServices;

    public TourismController(
            TourismDestinationRepository destinationRepository,
            DestinationReviewRepository reviewRepository,
            TravelCatalogSearchService travelCatalogSearchService,
            DatasetImportService datasetImportService,
            UserServices userServices
    ) {
        this.destinationRepository = destinationRepository;
        this.reviewRepository = reviewRepository;
        this.travelCatalogSearchService = travelCatalogSearchService;
        this.datasetImportService = datasetImportService;
        this.userServices = userServices;
    }

    @GetMapping("/destinations")
    public ResponseEntity<Map<String, Object>> listDestinations(
            @RequestParam(required = false, defaultValue = "") String state,
            @RequestParam(required = false, defaultValue = "") String district,
            @RequestParam(required = false, defaultValue = "") String category,
            @RequestParam(required = false, defaultValue = "") String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "60") int size
    ) {
        List<TourismDestination> all = destinationRepository.findAll();
        String sNorm = state.trim().toLowerCase(Locale.ROOT);
        String dNorm = district.trim().toLowerCase(Locale.ROOT);
        String cNorm = category.trim().toLowerCase(Locale.ROOT);
        String qNorm = q.trim().toLowerCase(Locale.ROOT);

        List<TourismDestination> filtered = all.stream()
                .filter(TourismDestination::isActive)
                .filter(d -> sNorm.isEmpty() || (d.getState() != null && d.getState().toLowerCase(Locale.ROOT).equals(sNorm)))
                .filter(d -> dNorm.isEmpty() || (d.getDistrict() != null && d.getDistrict().toLowerCase(Locale.ROOT).equals(dNorm)))
                .filter(d -> cNorm.isEmpty() || "all".equals(cNorm) || (d.getCategory() != null && d.getCategory().toLowerCase(Locale.ROOT).equals(cNorm)))
                .filter(d -> qNorm.isEmpty()
                        || containsIgnoreCase(d.getName(), qNorm)
                        || containsIgnoreCase(d.getDistrict(), qNorm)
                        || containsIgnoreCase(d.getState(), qNorm)
                        || containsIgnoreCase(d.getDescription(), qNorm)
                        || (d.getPopularAttractions() != null && d.getPopularAttractions().stream().anyMatch(a -> containsIgnoreCase(a, qNorm))))
                .sorted(Comparator.comparing(TourismDestination::isPopular).reversed()
                        .thenComparing(d -> d.getName() == null ? "" : d.getName()))
                .toList();

        int safeSize = Math.max(1, Math.min(size, 300));
        int fromIdx = Math.min(filtered.size(), Math.max(0, page) * safeSize);
        int toIdx = Math.min(filtered.size(), fromIdx + safeSize);

        return ResponseEntity.ok(Map.of(
                "items", filtered.subList(fromIdx, toIdx),
                "total", filtered.size(),
                "page", page,
                "size", safeSize
        ));
    }

    @GetMapping("/destinations/{id}")
    public ResponseEntity<Map<String, Object>> getDestinationDetails(@PathVariable String id) {
        Optional<TourismDestination> found = destinationRepository.findById(id).filter(TourismDestination::isActive);
        if (found.isEmpty()) {
            found = destinationRepository.findAll().stream()
                    .filter(TourismDestination::isActive)
                    .filter(d -> id.equalsIgnoreCase(d.getDestinationCode()) || id.equalsIgnoreCase(d.getName()))
                    .findFirst();
        }
        if (found.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        TourismDestination dest = found.get();
        String hub = dest.getNearbyHub() != null ? dest.getNearbyHub() : dest.getName();
        return ResponseEntity.ok(Map.of(
                "destination", dest,
                "nearbyServices", travelCatalogSearchService.nearbyServices(hub),
                "reviews", reviewRepository.findByDestinationIdOrderByCreatedAtDesc(dest.getId())
        ));
    }

    @GetMapping("/states")
    public ResponseEntity<List<Map<String, Object>>> listStates() {
        Map<String, Set<String>> stateDistricts = new TreeMap<>();
        Map<String, Integer> stateCounts = new HashMap<>();
        for (TourismDestination d : destinationRepository.findAll()) {
            if (!d.isActive() || d.getState() == null) continue;
            stateCounts.merge(d.getState(), 1, Integer::sum);
            stateDistricts.computeIfAbsent(d.getState(), k -> new TreeSet<>())
                    .add(d.getDistrict() != null ? d.getDistrict() : d.getName());
        }
        List<Map<String, Object>> result = new ArrayList<>();
        stateDistricts.forEach((st, dists) -> result.add(Map.of(
                "state", st,
                "districtCount", dists.size(),
                "destinationCount", stateCounts.getOrDefault(st, 0),
                "districts", dists
        )));
        return ResponseEntity.ok(result);
    }

    @GetMapping("/districts")
    public ResponseEntity<List<String>> listDistricts(@RequestParam(defaultValue = "Tamil Nadu") String state) {
        List<String> districts = destinationRepository.findByStateIgnoreCase(state.trim()).stream()
                .filter(TourismDestination::isActive)
                .map(TourismDestination::getDistrict)
                .filter(Objects::nonNull)
                .distinct()
                .sorted()
                .toList();
        return ResponseEntity.ok(districts);
    }

    @GetMapping("/recommendations")
    public ResponseEntity<Map<String, Object>> recommendByLocation(
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lon,
            @RequestParam(required = false, defaultValue = "") String state,
            @RequestParam(required = false, defaultValue = "") String district,
            @RequestParam(required = false, defaultValue = "") String preference,
            @RequestParam(defaultValue = "12") int limit,
            Authentication auth
    ) {
        double refLat = lat != null ? lat : 13.0827;
        double refLon = lon != null ? lon : 80.2707;
        String activeState = state;
        String activeDistrict = district;

        if (auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getPrincipal())) {
            User user = userServices.findById(auth.getName());
            if (user != null) {
                if (lat == null && user.isLocationConsent() && user.getLatitude() != null && user.getLongitude() != null) {
                    refLat = user.getLatitude();
                    refLon = user.getLongitude();
                }
                if (activeState.isBlank() && user.getState() != null) activeState = user.getState();
                if (activeDistrict.isBlank() && user.getDistrict() != null) activeDistrict = user.getDistrict();
            }
        }

        final double fLat = refLat;
        final double fLon = refLon;
        final String fState = activeState.trim().toLowerCase(Locale.ROOT);
        final String fPref = preference.trim().toLowerCase(Locale.ROOT);

        List<Map<String, Object>> ranked = destinationRepository.findAll().stream()
                .filter(TourismDestination::isActive)
                .filter(d -> d.getLatitude() != null && d.getLongitude() != null)
                .map(d -> {
                    double distKm = haversineKm(fLat, fLon, d.getLatitude(), d.getLongitude());
                    double score = distKm;
                    if (!fState.isEmpty() && d.getState() != null && d.getState().toLowerCase(Locale.ROOT).equals(fState)) {
                        score *= 0.65;
                    }
                    if (!fPref.isEmpty() && d.getCategory() != null && d.getCategory().toLowerCase(Locale.ROOT).contains(fPref)) {
                        score *= 0.7;
                    }
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("destination", d);
                    row.put("distanceKm", Math.round(distKm * 10.0) / 10.0);
                    row.put("score", score);
                    return row;
                })
                .sorted(Comparator.comparingDouble(m -> (double) m.get("score")))
                .limit(Math.max(1, Math.min(limit, 36)))
                .toList();

        return ResponseEntity.ok(Map.of(
                "centerLat", fLat,
                "centerLon", fLon,
                "state", activeState,
                "district", activeDistrict,
                "items", ranked
        ));
    }

    @PostMapping("/destinations/{id}/reviews")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<DestinationReview> addReview(
            @PathVariable String id,
            Authentication auth,
            @Valid @RequestBody DestinationReview review
    ) {
        TourismDestination dest = destinationRepository.findById(id)
                .filter(TourismDestination::isActive)
                .orElseThrow(() -> new IllegalArgumentException("Destination was not found."));
        User user = userServices.findById(auth.getName());
        review.setId(null);
        review.setDestinationId(dest.getId());
        review.setUserId(auth.getName());
        review.setUserName(user != null ? user.getName() : "Traveler");
        return ResponseEntity.status(HttpStatus.CREATED).body(reviewRepository.save(review));
    }

    @GetMapping("/summary")
    public ResponseEntity<Map<String, Object>> summary() {
        return ResponseEntity.ok(Map.of(
                "totalDestinations", destinationRepository.count(),
                "lastImportStats", datasetImportService.getLastImportStats()
        ));
    }

    private boolean containsIgnoreCase(String value, String needle) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(needle);
    }

    private double haversineKm(double lat1, double lon1, double lat2, double lon2) {
        double r = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return r * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
}
