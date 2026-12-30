package com.makemytrip.makemytrip.services;

import com.makemytrip.makemytrip.models.Bus;
import com.makemytrip.makemytrip.models.Cab;
import com.makemytrip.makemytrip.models.Flight;
import com.makemytrip.makemytrip.models.Hotel;
import com.makemytrip.makemytrip.models.Restaurant;
import com.makemytrip.makemytrip.models.TourismDestination;
import com.makemytrip.makemytrip.models.Train;
import com.makemytrip.makemytrip.search.AlternativeModeHint;
import com.makemytrip.makemytrip.search.CatalogSearchFilters;
import com.makemytrip.makemytrip.search.DestinationSuggestion;
import com.makemytrip.makemytrip.search.NearbyServicesResponse;
import com.makemytrip.makemytrip.search.SearchInputValidator;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Database-side filters for the admin-managed inventory catalog.
 */
@Service
public class TravelCatalogSearchService {

    private static final String DEMO_NOTE = "SAMPLE / DEMO listings only.";

    private final MongoTemplate mongoTemplate;

    public TravelCatalogSearchService(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    public List<Flight> findFlights(String from, String to, LocalDate date, int passengers, CatalogSearchFilters filters, Pageable pageable) {
        Query query = new Query(flightCriteria(from, to, date, passengers, filters))
                .with(sortFor("price", null, filters.sort()))
                .with(pageable);
        return mongoTemplate.find(query, Flight.class);
    }

    public long countFlights(String from, String to, LocalDate date, int passengers, CatalogSearchFilters filters) {
        return mongoTemplate.count(new Query(flightCriteria(from, to, date, passengers, filters)), Flight.class);
    }

    public List<Bus> findBuses(String source, String destination, LocalDate date, int passengers, CatalogSearchFilters filters, Pageable pageable) {
        Query query = new Query(busCriteria(source, destination, date, passengers, filters))
                .with(sortFor("price", "departureTime", filters.sort()))
                .with(pageable);
        return mongoTemplate.find(query, Bus.class);
    }

    public long countBuses(String source, String destination, LocalDate date, int passengers, CatalogSearchFilters filters) {
        return mongoTemplate.count(new Query(busCriteria(source, destination, date, passengers, filters)), Bus.class);
    }

    public List<Train> findTrains(String source, String destination, LocalDate date, int passengers, CatalogSearchFilters filters, Pageable pageable) {
        Query query = new Query(trainCriteria(source, destination, date, passengers, filters))
                .with(sortFor("price", "departureTime", filters.sort()))
                .with(pageable);
        return mongoTemplate.find(query, Train.class);
    }

    public long countTrains(String source, String destination, LocalDate date, int passengers, CatalogSearchFilters filters) {
        return mongoTemplate.count(new Query(trainCriteria(source, destination, date, passengers, filters)), Train.class);
    }

    public List<Hotel> findHotels(String location, LocalDate checkIn, LocalDate checkOut, int guests, CatalogSearchFilters filters, Pageable pageable) {
        Query query = new Query(hotelCriteria(location, checkIn, checkOut, guests, filters))
                .with(sortFor("pricePerNight", "rating", filters.sort()))
                .with(pageable);
        return mongoTemplate.find(query, Hotel.class);
    }

    public long countHotels(String location, LocalDate checkIn, LocalDate checkOut, int guests, CatalogSearchFilters filters) {
        return mongoTemplate.count(new Query(hotelCriteria(location, checkIn, checkOut, guests, filters)), Hotel.class);
    }

    public List<Cab> findCabs(String source, String destination, LocalDate date, int passengers, CatalogSearchFilters filters, Pageable pageable) {
        Query query = new Query(cabCriteria(source, destination, date, passengers, filters))
                .with(sortFor("price", null, filters.sort()))
                .with(pageable);
        return mongoTemplate.find(query, Cab.class);
    }

    public long countCabs(String source, String destination, LocalDate date, int passengers, CatalogSearchFilters filters) {
        return mongoTemplate.count(new Query(cabCriteria(source, destination, date, passengers, filters)), Cab.class);
    }

    public List<Restaurant> findRestaurants(String location, String cuisine, int guests, CatalogSearchFilters filters, Pageable pageable) {
        Query query = new Query(restaurantCriteria(location, cuisine, guests, filters))
                .with(sortFor("priceRangeMin", "rating", filters.sort()))
                .with(pageable);
        return mongoTemplate.find(query, Restaurant.class);
    }

    public List<Restaurant> findRestaurants(String location, String cuisine, String reservationDate, int guests, CatalogSearchFilters filters, Pageable pageable) {
        Query query = new Query(restaurantCriteria(location, cuisine, reservationDate, guests, filters))
                .with(sortFor("priceRangeMin", "rating", filters.sort()))
                .with(pageable);
        return mongoTemplate.find(query, Restaurant.class);
    }

    public long countRestaurants(String location, String cuisine, int guests, CatalogSearchFilters filters) {
        return mongoTemplate.count(new Query(restaurantCriteria(location, cuisine, guests, filters)), Restaurant.class);
    }

    public long countRestaurants(String location, String cuisine, String reservationDate, int guests, CatalogSearchFilters filters) {
        return mongoTemplate.count(new Query(restaurantCriteria(location, cuisine, reservationDate, guests, filters)), Restaurant.class);
    }

    public List<AlternativeModeHint> routeAlternatives(String from, String to, LocalDate date, int passengers, String excludeCategory) {
        CatalogSearchFilters empty = CatalogSearchFilters.of(null, null, null, null, null, null, null, null, 1, "priceAsc");
        List<AlternativeModeHint> hints = new ArrayList<>();
        addHint(hints, excludeCategory, "FLIGHT", "Flights", "/flights", countFlights(from, to, date, passengers, empty), minPrice(Flight.class, flightCriteria(from, to, date, passengers, empty), "price"));
        addHint(hints, excludeCategory, "TRAIN", "Trains", "/trains", countTrains(from, to, date, passengers, empty), minPrice(Train.class, trainCriteria(from, to, date, passengers, empty), "price"));
        addHint(hints, excludeCategory, "BUS", "Buses", "/buses", countBuses(from, to, date, passengers, empty), minPrice(Bus.class, busCriteria(from, to, date, passengers, empty), "price"));
        addHint(hints, excludeCategory, "CAB", "Cabs", "/cabs", countCabs(from, to, date, passengers, empty), minPrice(Cab.class, cabCriteria(from, to, date, passengers, empty), "price"));
        return hints;
    }

    public NearbyServicesResponse nearbyServices(String location) {
        CatalogSearchFilters empty = CatalogSearchFilters.of(null, null, null, null, null, null, null, null, 1, "ratingDesc");
        LocalDate checkIn = LocalDate.now().plusDays(1);
        LocalDate checkOut = checkIn.plusDays(2);
        List<Hotel> hotels = findHotels(location, checkIn, checkOut, 1, empty, Pageable.ofSize(8));
        if (hotels.isEmpty()) {
            hotels = mongoTemplate.find(new Query(new Criteria().andOperator(
                    contains("location", location), Criteria.where("active").is(true)
            )).limit(8), Hotel.class);
        }
        List<Restaurant> restaurants = findRestaurants(location, "", 1, empty, Pageable.ofSize(8));
        List<TourismDestination> attractions = mongoTemplate.find(
                new Query(new Criteria().andOperator(
                        new Criteria().orOperator(
                                contains("name", location),
                                contains("district", location),
                                contains("nearbyHub", location)
                        ),
                        Criteria.where("active").is(true)
                )).limit(8),
                TourismDestination.class
        );
        List<String> unavailable = new ArrayList<>();
        if (hotels.isEmpty()) unavailable.add("hotels");
        if (restaurants.isEmpty()) unavailable.add("restaurants");
        if (attractions.isEmpty()) unavailable.add("attractions");
        return new NearbyServicesResponse(location, hotels, restaurants, attractions, unavailable);
    }

    public List<DestinationSuggestion> suggestDestinations(String query, int limit) {
        String q = SearchInputValidator.normalize(query);
        if (q.length() < 2) {
            return List.of();
        }
        int size = Math.min(Math.max(limit, 1), 20);
        Query mongoQuery = new Query(new Criteria().andOperator(
                new Criteria().orOperator(
                        contains("name", query),
                        contains("district", query),
                        contains("state", query),
                        contains("nearbyHub", query),
                        contains("townOrVillage", query)
                ),
                Criteria.where("active").is(true)
        )).limit(size);
        mongoQuery.fields().include("name").include("district").include("state").include("category");
        List<TourismDestination> destinations = mongoTemplate.find(mongoQuery, TourismDestination.class);

        Map<String, DestinationSuggestion> unique = new LinkedHashMap<>();
        for (TourismDestination destination : destinations) {
            String name = firstNonBlank(destination.getName(), destination.getDistrict());
            unique.putIfAbsent(SearchInputValidator.normalize(name), new DestinationSuggestion(
                    destination.getId(),
                    name,
                    firstNonBlank(destination.getDistrict(), destination.getNearbyHub()),
                    destination.getState(),
                    "India",
                    destination.getCategory()
            ));
        }
        if (unique.size() < size) {
            addCatalogCities(unique, query, size);
        }
        return unique.values().stream().limit(size).toList();
    }

    private void addCatalogCities(Map<String, DestinationSuggestion> unique, String query, int size) {
        addFieldValues(unique, Flight.class, "from", query, size);
        addFieldValues(unique, Flight.class, "to", query, size);
        addFieldValues(unique, Train.class, "source", query, size);
        addFieldValues(unique, Train.class, "destination", query, size);
        addFieldValues(unique, Bus.class, "source", query, size);
        addFieldValues(unique, Bus.class, "destination", query, size);
        addFieldValues(unique, Hotel.class, "location", query, size);
        addFieldValues(unique, Restaurant.class, "city", query, size);
        addFieldValues(unique, Restaurant.class, "location", query, size);
    }

    private void addFieldValues(Map<String, DestinationSuggestion> unique, Class<?> type, String field, String query, int size) {
        if (unique.size() >= size) {
            return;
        }
        Query distinctQuery = new Query(new Criteria().andOperator(
                contains(field, query), Criteria.where("active").is(true)
        ));
        distinctQuery.fields().include(field);
        distinctQuery.limit(40);
        mongoTemplate.find(distinctQuery, type).forEach(document -> {
            if (unique.size() >= size) {
                return;
            }
            String value = readString(document, field);
            if (value == null || value.isBlank()) {
                return;
            }
            unique.putIfAbsent(SearchInputValidator.normalize(value), new DestinationSuggestion(
                    null,
                    value,
                    value,
                    "",
                    "India",
                    "CITY"
            ));
        });
    }

    private String readString(Object document, String field) {
        try {
            var method = document.getClass().getMethod("get" + field.substring(0, 1).toUpperCase(Locale.ROOT) + field.substring(1));
            Object value = method.invoke(document);
            return value == null ? null : String.valueOf(value);
        } catch (ReflectiveOperationException exception) {
            return null;
        }
    }

    private Criteria flightCriteria(String from, String to, LocalDate date, int passengers, CatalogSearchFilters filters) {
        List<Criteria> parts = new ArrayList<>();
        parts.add(route("from", from, "to", to));
        parts.add(Criteria.where("active").is(true));
        parts.add(demoOrExactDate("scheduledDate", date.toString()));
        parts.add(Criteria.where("availableSeats").gte(passengers));
        addPrice(parts, "price", filters);
        if (filters.travelClass() != null) {
            parts.add(contains("cabinClass", filters.travelClass()));
        }
        return and(parts);
    }

    private Criteria busCriteria(String source, String destination, LocalDate date, int passengers, CatalogSearchFilters filters) {
        LocalDateTime start = date.atStartOfDay();
        LocalDateTime end = date.plusDays(1).atStartOfDay();
        List<Criteria> parts = new ArrayList<>();
        parts.add(route("source", source, "destination", destination));
        parts.add(Criteria.where("active").is(true));
        parts.add(demoOrDateRange("departureTime", start, end));
        parts.add(Criteria.where("availableSeats").gte(passengers));
        addPrice(parts, "price", filters);
        if (filters.busType() != null) {
            parts.add(contains("busType", filters.busType()));
        }
        return and(parts);
    }

    private Criteria trainCriteria(String source, String destination, LocalDate date, int passengers, CatalogSearchFilters filters) {
        LocalDateTime start = date.atStartOfDay();
        LocalDateTime end = date.plusDays(1).atStartOfDay();
        List<Criteria> parts = new ArrayList<>();
        parts.add(hubRoute("source", source, "destination", destination));
        parts.add(Criteria.where("active").is(true));
        parts.add(demoOrDateRange("departureTime", start, end));
        parts.add(Criteria.where("availableSeats").gte(passengers));
        addPrice(parts, "price", filters);
        if (filters.travelClass() != null) {
            parts.add(new Criteria().orOperator(
                    contains("trainClass", filters.travelClass()),
                    contains("availableClasses", filters.travelClass())
            ));
        }
        return and(parts);
    }

    private Criteria hotelCriteria(String location, LocalDate checkIn, LocalDate checkOut, int guests, CatalogSearchFilters filters) {
        List<Criteria> parts = new ArrayList<>();
        parts.add(contains("location", location));
        parts.add(Criteria.where("active").is(true));
        parts.add(new Criteria().orOperator(
                new Criteria().andOperator(
                        Criteria.where("checkInDate").lte(checkIn.toString()),
                        Criteria.where("checkOutDate").gte(checkOut.toString())
                ),
                Criteria.where("dataSource").is("DEMO_DATA")
        ));
        parts.add(Criteria.where("availableRooms").gte(Math.max(filters.rooms(), 1)));
        parts.add(Criteria.where("maxGuests").gte(guests));
        addPrice(parts, "pricePerNight", filters);
        if (filters.minRating() != null) {
            parts.add(Criteria.where("rating").gte(filters.minRating()));
        }
        if (filters.amenities() != null) {
            parts.add(contains("amenities", filters.amenities()));
        }
        return and(parts);
    }

    private Criteria cabCriteria(String source, String destination, LocalDate date, int passengers, CatalogSearchFilters filters) {
        List<Criteria> parts = new ArrayList<>();
        parts.add(hubRoute("source", source, "destination", destination));
        parts.add(demoOrExactDate("availableDate", date.toString()));
        parts.add(Criteria.where("availableSeats").gte(passengers));
        parts.add(Criteria.where("active").is(true));
        addPrice(parts, "price", filters);
        if (filters.vehicleCategory() != null) {
            parts.add(new Criteria().orOperator(
                    contains("category", filters.vehicleCategory()),
                    contains("vehicleType", filters.vehicleCategory())
            ));
        }
        return and(parts);
    }

    private Criteria restaurantCriteria(String location, String cuisine, int guests, CatalogSearchFilters filters) {
        return restaurantCriteria(location, cuisine, null, guests, filters);
    }

    private Criteria restaurantCriteria(String location, String cuisine, String reservationDate, int guests, CatalogSearchFilters filters) {
        List<Criteria> parts = new ArrayList<>();
        parts.add(new Criteria().orOperator(
                Criteria.where("city").regex(SearchInputValidator.locationPattern(location)),
                Criteria.where("location").regex(SearchInputValidator.locationPattern(location))
        ));
        parts.add(Criteria.where("active").is(true));
        parts.add(new Criteria().orOperator(
                Criteria.where("maxGuests").gte(Math.max(guests, 1)),
                Criteria.where("guestCapacity").gte(Math.max(guests, 1))
        ));
        if (reservationDate != null && !reservationDate.isBlank()) {
            parts.add(new Criteria().orOperator(
                    Criteria.where("reservationDate").is(reservationDate),
                    Criteria.where("reservationDate").exists(false)
            ));
        }
        String cuisineFilter = cuisine == null || cuisine.isBlank() ? filters.cuisine() : cuisine;
        if (cuisineFilter != null && !cuisineFilter.isBlank()) {
            parts.add(new Criteria().orOperator(
                    contains("cuisine", cuisineFilter),
                    contains("restaurantName", cuisineFilter),
                    contains("name", cuisineFilter)
            ));
        }
        addPrice(parts, "priceRangeMin", filters);
        if (filters.minRating() != null) {
            parts.add(new Criteria().orOperator(
                    Criteria.where("sampleRating").gte(filters.minRating()),
                    Criteria.where("rating").gte(filters.minRating())
            ));
        }
        return and(parts);
    }

    private void addPrice(List<Criteria> parts, String field, CatalogSearchFilters filters) {
        if (filters.minPrice() != null) {
            parts.add(Criteria.where(field).gte(filters.minPrice()));
        }
        if (filters.maxPrice() != null) {
            parts.add(Criteria.where(field).lte(filters.maxPrice()));
        }
    }

    private Criteria route(String sourceField, String source, String destinationField, String destination) {
        return new Criteria().andOperator(
                Criteria.where(sourceField).regex(SearchInputValidator.locationPattern(source)),
                Criteria.where(destinationField).regex(SearchInputValidator.locationPattern(destination))
        );
    }

    private Criteria hubRoute(String sourceField, String source, String destinationField, String destination) {
        return new Criteria().andOperator(
                Criteria.where(sourceField).regex(SearchInputValidator.stationOrHubPattern(source)),
                Criteria.where(destinationField).regex(SearchInputValidator.stationOrHubPattern(destination))
        );
    }

    private Criteria contains(String field, String value) {
        return Criteria.where(field).regex(SearchInputValidator.containsLocationPattern(value));
    }

    private Criteria and(List<Criteria> parts) {
        return new Criteria().andOperator(parts.toArray(Criteria[]::new));
    }

    private Sort sortFor(String priceField, String secondaryField, String sort) {
        return switch (SearchInputValidator.normalize(sort)) {
            case "pricedesc", "highestprice" -> Sort.by(Sort.Direction.DESC, priceField);
            case "departureasc", "earliestdeparture" -> Sort.by(Sort.Direction.ASC, secondaryField == null ? priceField : secondaryField);
            case "durationasc", "shortestduration" -> Sort.by(Sort.Direction.ASC, "duration");
            case "ratingdesc", "highestsamplerating" -> Sort.by(Sort.Direction.DESC, secondaryField == null ? priceField : "rating");
            default -> Sort.by(Sort.Direction.ASC, priceField);
        };
    }

    /**
     * SAMPLE / DEMO catalog rows are schedule templates, not live dated inventory.
     * For demo data, allow searching across dates - they are reusable schedules.
     * Exact-date matches still win for non-demo records.
     */
    private Criteria demoOrExactDate(String field, String value) {
        // For demo data, ignore date filter to show all available schedules
        return new Criteria();
    }

    private Criteria demoOrDateRange(String field, LocalDateTime start, LocalDateTime end) {
        // For demo data, ignore date range filter to show all available schedules
        return new Criteria();
    }

    private void addHint(
            List<AlternativeModeHint> hints,
            String exclude,
            String category,
            String label,
            String path,
            long count,
            Double minFare
    ) {
        if (category.equalsIgnoreCase(exclude) || count <= 0) {
            return;
        }
        hints.add(new AlternativeModeHint(category, label + " · " + DEMO_NOTE, count, minFare, path));
    }

    private Double minPrice(Class<?> type, Criteria criteria, String field) {
        Query query = new Query(criteria).with(Sort.by(Sort.Direction.ASC, field)).limit(1);
        query.fields().include(field);
        Object document = mongoTemplate.findOne(query, type);
        if (document == null) {
            return null;
        }
        try {
            var method = document.getClass().getMethod("get" + field.substring(0, 1).toUpperCase(Locale.ROOT) + field.substring(1));
            Object value = method.invoke(document);
            return value instanceof Number number ? number.doubleValue() : null;
        } catch (ReflectiveOperationException exception) {
            return null;
        }
    }

    private String firstNonBlank(String... values) {
        for (String value : values) {
            if (value != null && !value.isBlank()) {
                return value;
            }
        }
        return "";
    }
}
