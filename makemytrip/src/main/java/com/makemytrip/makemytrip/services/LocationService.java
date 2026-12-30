package com.makemytrip.makemytrip.services;

import com.makemytrip.makemytrip.models.Hotel;
import com.makemytrip.makemytrip.models.Restaurant;
import com.makemytrip.makemytrip.models.TourismDestination;
import com.makemytrip.makemytrip.repositories.HotelRepository;
import com.makemytrip.makemytrip.repositories.RestaurantRepository;
import com.makemytrip.makemytrip.repositories.TourismDestinationRepository;
import com.makemytrip.makemytrip.search.NearbyLocationsResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.geo.Distance;
import org.springframework.data.geo.Metrics;
import org.springframework.data.geo.Point;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.BasicQuery;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

import java.util.*;

/**
 * Location-based discovery over the stored SAMPLE/DEMO catalogue.
 *
 * Coordinates come only from persisted records: destination GeoJSON points
 * (2dsphere), hotel latitude/longitude fields, or the destination a hotel or
 * restaurant is linked to via destinationId. Listings without any resolvable
 * coordinate are excluded rather than given an invented map position.
 */
@Service
public class LocationService {

    public static final double MAX_RADIUS_KM = 500.0;
    public static final int MAX_LIMIT = 100;

    private final TourismDestinationRepository destinationRepository;
    private final HotelRepository hotelRepository;
    private final RestaurantRepository restaurantRepository;

    @Autowired(required = false)
    private MongoTemplate mongoTemplate;

    public LocationService(
            TourismDestinationRepository destinationRepository,
            HotelRepository hotelRepository,
            RestaurantRepository restaurantRepository
    ) {
        this.destinationRepository = destinationRepository;
        this.hotelRepository = hotelRepository;
        this.restaurantRepository = restaurantRepository;
    }

    public NearbyLocationsResponse nearby(double lat, double lon, double radiusKm, String category, int limit) {
        if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
            throw new IllegalArgumentException("Latitude must be between -90 and 90 and longitude between -180 and 180.");
        }
        if (radiusKm <= 0 || radiusKm > MAX_RADIUS_KM) {
            throw new IllegalArgumentException("Radius must be between 0 and " + (int) MAX_RADIUS_KM + " km.");
        }
        String cat = category == null ? "all" : category.trim().toLowerCase(Locale.ROOT);
        if (!Set.of("all", "destinations", "hotels", "restaurants").contains(cat)) {
            throw new IllegalArgumentException("Category must be one of: all, destinations, hotels, restaurants.");
        }
        int safeLimit = Math.max(1, Math.min(limit, MAX_LIMIT));

        Map<String, TourismDestination> destById = new HashMap<>();
        List<TourismDestination> destinations = destinationRepository.findAll();
        for (TourismDestination d : destinations) {
            if (d.getId() != null) destById.put(d.getId(), d);
        }

        List<Map<String, Object>> items = new ArrayList<>();
        if (!"hotels".equals(cat) && !"restaurants".equals(cat)) {
            items.addAll(nearbyDestinations(lat, lon, radiusKm, destinations));
        }
        if (!"destinations".equals(cat) && !"restaurants".equals(cat)) {
            items.addAll(nearbyHotels(lat, lon, radiusKm, destById));
        }
        if (!"destinations".equals(cat) && !"hotels".equals(cat)) {
            items.addAll(nearbyRestaurants(lat, lon, radiusKm, destById));
        }

        items.sort(Comparator.comparingDouble(i -> (double) i.get("distanceKm")));
        if (items.size() > safeLimit) {
            items = new ArrayList<>(items.subList(0, safeLimit));
        }
        return new NearbyLocationsResponse(lat, lon, radiusKm, cat, items);
    }

    private List<Map<String, Object>> nearbyDestinations(double lat, double lon, double radiusKm, List<TourismDestination> all) {
        List<Map<String, Object>> items = new ArrayList<>();
        Set<String> covered = new HashSet<>();

        // Primary path: 2dsphere $near query over the GeoJSON `location` field.
        if (mongoTemplate != null) {
            try {
                // 2dsphere $near over the GeoJSON `location` field (BasicQuery keeps
                // this independent of Criteria API differences across versions).
                String geoJson = "{location:{$near:{$geometry:{type:'Point',coordinates:["
                        + lon + "," + lat + "]},$maxDistance:" + (radiusKm * 1000) + "}}}";
                Query query = new BasicQuery(geoJson);
                for (TourismDestination d : mongoTemplate.find(query, TourismDestination.class)) {
                    if (d.getId() == null || !covered.add(d.getId()) || d.getLocation() == null) continue;
                    double km = haversineKm(lat, lon, d.getLocation().getY(), d.getLocation().getX());
                    if (km > radiusKm) continue;
                    items.add(destinationRow(d, d.getLocation().getY(), d.getLocation().getX(), km, "GEO_INDEX"));
                }
            } catch (RuntimeException ex) {
                // Fall through to the coordinate scan below.
            }
        }

        // Fallback/coverage path: documents without a materialized GeoJSON point.
        for (TourismDestination d : all) {
            if (d.getId() != null && covered.contains(d.getId())) continue;
            Double dLat;
            Double dLon;
            String coordSource;
            if (isValidPair(d.getLatitude(), d.getLongitude())) {
                dLat = d.getLatitude();
                dLon = d.getLongitude();
                coordSource = d.getLocation() != null ? "GEO_INDEX" : "LISTING";
            } else {
                continue;
            }
            double km = haversineKm(lat, lon, dLat, dLon);
            if (km > radiusKm) continue;
            items.add(destinationRow(d, dLat, dLon, km, coordSource));
        }
        return items;
    }

    private Map<String, Object> destinationRow(TourismDestination d, double dLat, double dLon, double km, String coordSource) {
        Map<String, Object> row = baseRow("DESTINATION", d.getId(), d.getName(), d.getCategory(), dLat, dLon, km, coordSource);
        row.put("subtitle", joinNonBlank(d.getDistrict(), d.getState()));
        row.put("description", d.getDescription());
        row.put("bestSeason", d.getBestSeason());
        row.put("attractions", d.getPopularAttractions());
        row.put("nearbyHub", d.getNearbyHub());
        row.put("verified", d.isVerified());
        row.put("popular", d.isPopular());
        return row;
    }

    private List<Map<String, Object>> nearbyHotels(double lat, double lon, double radiusKm, Map<String, TourismDestination> destById) {
        List<Map<String, Object>> items = new ArrayList<>();
        for (Hotel h : hotelRepository.findAll()) {
            Double hLat = null;
            Double hLon = null;
            String coordSource;
            if (h.getLatitude() != null && h.getLongitude() != null
                    && isValidPair(h.getLatitude(), h.getLongitude())) {
                hLat = h.getLatitude();
                hLon = h.getLongitude();
                coordSource = "LISTING";
            } else {
                TourismDestination dest = h.getDestinationId() != null ? destById.get(h.getDestinationId()) : null;
                if (dest == null || !isValidPair(dest.getLatitude(), dest.getLongitude())) continue;
                hLat = dest.getLatitude();
                hLon = dest.getLongitude();
                coordSource = "DESTINATION";
            }
            double km = haversineKm(lat, lon, hLat, hLon);
            if (km > radiusKm) continue;
            Map<String, Object> row = baseRow("HOTEL", h.getId(), h.getHotelName(), h.getPropertyType(), hLat, hLon, km, coordSource);
            row.put("subtitle", joinNonBlank(h.getLocation(), h.getStarRating() != null ? h.getStarRating() + " star" : null));
            row.put("pricePerNight", h.getPricePerNight());
            row.put("availableRooms", h.getAvailableRooms());
            row.put("rating", h.getRating());
            row.put("amenities", h.getAmenities());
            items.add(row);
        }
        return items;
    }

    private List<Map<String, Object>> nearbyRestaurants(double lat, double lon, double radiusKm, Map<String, TourismDestination> destById) {
        List<Map<String, Object>> items = new ArrayList<>();
        for (Restaurant r : restaurantRepository.findAll()) {
            if (!r.isActive()) continue;
            TourismDestination dest = r.getDestinationId() != null ? destById.get(r.getDestinationId()) : null;
            Double rLat = null;
            Double rLon = null;
            String coordSource;
            if (dest != null && isValidPair(dest.getLatitude(), dest.getLongitude())) {
                rLat = dest.getLatitude();
                rLon = dest.getLongitude();
                coordSource = "DESTINATION";
            } else {
                continue; // no resolvable coordinates — never fabricate a map position
            }
            double km = haversineKm(lat, lon, rLat, rLon);
            if (km > radiusKm) continue;
            Map<String, Object> row = baseRow("RESTAURANT", r.getId(), r.getRestaurantName(), r.getCuisine(), rLat, rLon, km, coordSource);
            row.put("subtitle", joinNonBlank(r.getCity(), dest != null ? dest.getName() : null));
            row.put("cuisine", r.getCuisine());
            row.put("openingHours", r.getOpeningHours());
            row.put("priceCategory", r.getPriceCategory());
            row.put("sampleRating", r.getSampleRating());
            row.put("maxGuests", r.getMaxGuests());
            items.add(row);
        }
        return items;
    }

    private Map<String, Object> baseRow(String kind, String id, String name, String category,
                                        double lat, double lon, double km, String coordSource) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("kind", kind);
        row.put("id", id);
        row.put("name", name);
        row.put("category", category);
        row.put("lat", lat);
        row.put("lon", lon);
        row.put("distanceKm", Math.round(km * 10.0) / 10.0);
        row.put("coordinateSource", coordSource);
        row.put("dataSource", "SAMPLE_DEMO");
        return row;
    }

    private String joinNonBlank(String... parts) {
        StringBuilder sb = new StringBuilder();
        for (String p : parts) {
            if (p != null && !p.isBlank()) {
                if (sb.length() > 0) sb.append(", ");
                sb.append(p.trim());
            }
        }
        return sb.toString();
    }

    private boolean isValidPair(Double lat, Double lon) {
        return lat != null && lon != null
                && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180
                && !(lat == 0 && lon == 0);
    }

    public static double haversineKm(double lat1, double lon1, double lat2, double lon2) {
        double r = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return r * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
}
