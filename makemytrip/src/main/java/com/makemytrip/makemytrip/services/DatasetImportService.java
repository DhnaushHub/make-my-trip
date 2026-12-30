package com.makemytrip.makemytrip.services;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.makemytrip.makemytrip.models.*;
import com.makemytrip.makemytrip.repositories.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.dao.DataAccessException;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.geo.GeoJsonPoint;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

import jakarta.annotation.PostConstruct;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.function.Supplier;

@Service
public class DatasetImportService {

    private static final Logger log = LoggerFactory.getLogger(DatasetImportService.class);
    public static final ZoneId IST_ZONE = ZoneId.of("Asia/Kolkata");

    private final ObjectMapper objectMapper;
    private final TourismDestinationRepository destinationRepository;
    private final FlightRepository flightRepository;
    private final TrainRepository trainRepository;
    private final BusRepository busRepository;
    private final CabRepository cabRepository;
    private final HotelRepository hotelRepository;
    private final RestaurantRepository restaurantRepository;
    private final SampleBookingRecordRepository sampleRecordRepository;
    private final WalletConfigurationRepository walletConfigurationRepository;

    @Value("${app.demo-import.enabled:true}")
    private boolean importEnabled;

    @Autowired(required = false)
    private MongoTemplate mongoTemplate;

    private volatile Map<String, Integer> lastImportStats = new LinkedHashMap<>();

    public DatasetImportService(
            ObjectMapper objectMapper,
            TourismDestinationRepository destinationRepository,
            FlightRepository flightRepository,
            TrainRepository trainRepository,
            BusRepository busRepository,
            CabRepository cabRepository,
            HotelRepository hotelRepository,
            RestaurantRepository restaurantRepository,
            SampleBookingRecordRepository sampleRecordRepository,
            WalletConfigurationRepository walletConfigurationRepository
    ) {
        this.objectMapper = objectMapper;
        this.destinationRepository = destinationRepository;
        this.flightRepository = flightRepository;
        this.trainRepository = trainRepository;
        this.busRepository = busRepository;
        this.cabRepository = cabRepository;
        this.hotelRepository = hotelRepository;
        this.restaurantRepository = restaurantRepository;
        this.sampleRecordRepository = sampleRecordRepository;
        this.walletConfigurationRepository = walletConfigurationRepository;
    }

    @PostConstruct
    public void runImportOnStartup() {
        if (!importEnabled) {
            log.info("Demo JSON dataset import is disabled (app.demo-import.enabled=false).");
            return;
        }
        try {
            importAllDatasets();
        } catch (DataAccessException ex) {
            log.warn("MongoDB unavailable during startup import; skipping demo dataset seeding: {}", ex.getMessage());
        } catch (Exception ex) {
            log.warn("Non-fatal error during dataset import: {}", ex.getMessage());
        }
    }

    public synchronized Map<String, Integer> importAllDatasets() {
        Map<String, Integer> stats = new LinkedHashMap<>();
        LocalDate todayIst = LocalDate.now(IST_ZONE);

        // Initialize wallet configuration if not exists
        initializeWalletConfiguration(stats);

        Set<String> existingSampleIds = loadExistingFieldValues(
                SampleBookingRecord.class, "bookingId",
                () -> sampleRecordRepository.findAll().stream().map(SampleBookingRecord::getBookingId).filter(Objects::nonNull).toList()
        );

        Map<String, String> cityToDestId = importDestinations(stats);
        importFlights(todayIst, cityToDestId, existingSampleIds, stats);
        importTrains(todayIst, cityToDestId, existingSampleIds, stats);
        importBuses(todayIst, cityToDestId, existingSampleIds, stats);
        importCabs(todayIst, cityToDestId, existingSampleIds, stats);
        importRestaurants(todayIst, cityToDestId, existingSampleIds, stats);
        importHotels(todayIst, cityToDestId, stats);

        this.lastImportStats = Collections.unmodifiableMap(stats);
        log.info("Dataset import summary: {}", stats);
        return this.lastImportStats;
    }

    private Set<String> loadExistingFieldValues(Class<?> entityClass, String fieldName, Supplier<List<String>> fallback) {
        if (mongoTemplate != null) {
            List<String> values = mongoTemplate.findDistinct(new Query(), fieldName, entityClass, String.class);
            Set<String> set = new HashSet<>(values.size());
            for (String v : values) {
                if (v != null) set.add(v);
            }
            return set;
        }
        return new HashSet<>(fallback.get());
    }

    public Map<String, Integer> getLastImportStats() {
        return lastImportStats;
    }

    private Map<String, String> importDestinations(Map<String, Integer> stats) {
        Map<String, String> cityToDestId = new HashMap<>();
        try {
            if (destinationRepository.count() == 0) {
                ClassPathResource resource = new ClassPathResource("datasets/indian_destinations.json");
                if (resource.exists()) {
                    try (InputStream is = resource.getInputStream()) {
                        List<TourismDestination> items = objectMapper.readValue(is, new TypeReference<>() {});
                        List<TourismDestination> toSave = new ArrayList<>();
                        Set<String> existingCodes = loadExistingFieldValues(
                                TourismDestination.class, "destinationCode",
                                () -> destinationRepository.findAll().stream().map(TourismDestination::getDestinationCode).filter(Objects::nonNull).toList()
                        );
                        for (TourismDestination item : items) {
                            if (item.getDestinationCode() != null && existingCodes.add(item.getDestinationCode())) {
                                toSave.add(item);
                            }
                        }
                        if (!toSave.isEmpty()) {
                            destinationRepository.saveAll(toSave);
                        }
                        stats.put("destinationsImported", toSave.size());
                    }
                }
            } else {
                stats.put("destinationsImported", 0);
            }
            List<TourismDestination> allDestinations = destinationRepository.findAll();
            allDestinations.forEach(d -> {
                if (d.getName() != null) cityToDestId.put(d.getName().toLowerCase(Locale.ROOT), d.getId());
                if (d.getDistrict() != null) cityToDestId.putIfAbsent(d.getDistrict().toLowerCase(Locale.ROOT), d.getId());
            });
            stats.put("destinationsTotal", (int) destinationRepository.count());
            stats.put("geoPointsBackfilled", backfillDestinationGeoPoints(allDestinations));
        } catch (IOException ex) {
            log.warn("Failed reading indian_destinations.json: {}", ex.getMessage());
        }
        return cityToDestId;
    }

    /**
     * Idempotent migration: materializes the GeoJSON `location` field (backed by a
     * 2dsphere index) for destination documents that only carry latitude/longitude.
     * Never overwrites an existing Point and never touches non-destination data.
     */
    private int backfillDestinationGeoPoints(List<TourismDestination> destinations) {
        List<TourismDestination> toSave = new ArrayList<>();
        for (TourismDestination d : destinations) {
            if (d.getLocation() != null) continue;
            if (d.getLatitude() == null || d.getLongitude() == null) continue;
            double lat = d.getLatitude();
            double lon = d.getLongitude();
            if (!isValidCoordinate(lat, lon)) continue;
            d.setLocation(new GeoJsonPoint(lon, lat));
            toSave.add(d);
        }
        if (!toSave.isEmpty()) {
            try {
                destinationRepository.saveAll(toSave);
            } catch (DataAccessException ex) {
                log.warn("Geo point backfill deferred (MongoDB unavailable): {}", ex.getMessage());
                return 0;
            }
        }
        return toSave.size();
    }

    private boolean isValidCoordinate(double lat, double lon) {
        return lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180 && !(lat == 0 && lon == 0);
    }

    private void importFlights(LocalDate todayIst, Map<String, String> cityToDestId, Set<String> existingSampleIds, Map<String, Integer> stats) {
        Path path = resolveDatasetPath("flights_bookings.json");
        if (path == null) return;
        int sampleCount = 0;
        int invCount = 0;
        try {
            List<Map<String, Object>> rows = objectMapper.readValue(Files.newInputStream(path), new TypeReference<>() {});
            Set<String> existingIds = loadExistingFieldValues(
                    Flight.class, "demoRecordId",
                    () -> flightRepository.findAll().stream().map(Flight::getDemoRecordId).filter(Objects::nonNull).toList()
            );
            List<SampleBookingRecord> samples = new ArrayList<>();
            List<Flight> flights = new ArrayList<>();
            for (Map<String, Object> row : rows) {
                String bookingId = str(row.get("bookingId"));
                String status = str(row.get("bookingStatus"));
                String depDate = str(row.get("departureDate"));
                boolean eligible = isEligibleFutureService(depDate, status, todayIst);

                if (bookingId != null && existingSampleIds.add(bookingId)) {
                    samples.add(buildSampleRecord(bookingId, "FLIGHT", status, str(row.get("paymentStatus")), depDate, eligible, row));
                    sampleCount++;
                }
                if (eligible && bookingId != null && existingIds.add(bookingId)) {
                    Flight f = new Flight();
                    f.setDemoRecordId(bookingId);
                    f.setAirline(strOr(row.get("airline"), "Demo Airline"));
                    f.setFlightNo(strOr(row.get("flightNumber"), "DM100"));
                    f.setFrom(strOr(row.get("fromCity"), ""));
                    f.setTo(strOr(row.get("toCity"), ""));
                    f.setScheduledDate(depDate);
                    String depT = strOr(row.get("departureTime"), "09:00");
                    String arrT = strOr(row.get("arrivalTime"), "11:00");
                    f.setDepartureTime(depT);
                    f.setArrivalTime(arrT);
                    f.setDuration(computeDurationLabel(depT, arrT));
                    f.setCabinClass(strOr(row.get("travelClass"), "Economy"));
                    int pax = Math.max(1, intVal(row.get("passengerCount"), 1));
                    double total = doubleVal(row.get("totalAmount"), 4500.0);
                    f.setPrice(round2(total / pax));
                    int bagKg = intVal(row.get("baggageAllowanceKg"), 15);
                    f.setBaggageAllowanceKg(bagKg);
                    f.setBaggageInfo(bagKg + " kg check-in · 7 kg cabin");
                    f.setStops("Non-stop");
                    // Derived simulated demo seat capacity since raw booking dataset only reports passengerCount
                    f.setAvailableSeats(Math.max(4, 18 - pax));
                    f.setDestinationId(lookupDestinationId(cityToDestId, f.getTo()));
                    f.setDataSource("DEMO_DATA");
                    flights.add(f);
                    invCount++;
                }
            }
            if (!samples.isEmpty()) sampleRecordRepository.saveAll(samples);
            if (!flights.isEmpty()) flightRepository.saveAll(flights);
        } catch (IOException ex) {
            log.warn("Failed reading flights_bookings.json: {}", ex.getMessage());
        }
        stats.put("flightsSampleRecords", sampleCount);
        stats.put("flightsInventoryImported", invCount);
    }

    private void importTrains(LocalDate todayIst, Map<String, String> cityToDestId, Set<String> existingSampleIds, Map<String, Integer> stats) {
        Path path = resolveDatasetPath("trains_bookings.json");
        if (path == null) return;
        int sampleCount = 0;
        int invCount = 0;
        try {
            List<Map<String, Object>> rows = objectMapper.readValue(Files.newInputStream(path), new TypeReference<>() {});
            Set<String> existingIds = loadExistingFieldValues(
                    Train.class, "demoRecordId",
                    () -> trainRepository.findAll().stream().map(Train::getDemoRecordId).filter(Objects::nonNull).toList()
            );
            List<SampleBookingRecord> samples = new ArrayList<>();
            List<Train> trains = new ArrayList<>();
            for (Map<String, Object> row : rows) {
                String bookingId = str(row.get("bookingId"));
                String status = str(row.get("bookingStatus"));
                String jDate = str(row.get("journeyDate"));
                boolean eligible = isEligibleFutureService(jDate, status, todayIst);

                if (bookingId != null && existingSampleIds.add(bookingId)) {
                    samples.add(buildSampleRecord(bookingId, "TRAIN", status, str(row.get("paymentStatus")), jDate, eligible, row));
                    sampleCount++;
                }
                if (eligible && bookingId != null && existingIds.add(bookingId)) {
                    Train t = new Train();
                    t.setDemoRecordId(bookingId);
                    t.setTrainName(strOr(row.get("trainName"), "Demo Express"));
                    t.setTrainNumber(strOr(row.get("trainNumber"), "10001"));
                    t.setSource(strOr(row.get("fromStation"), ""));
                    t.setDestination(strOr(row.get("toStation"), ""));
                    t.setDepartureDateStr(jDate);
                    String depT = strOr(row.get("departureTime"), "08:00");
                    String arrT = strOr(row.get("arrivalTime"), "14:00");
                    LocalDate dDate = LocalDate.parse(jDate);
                    LocalTime dTime = parseTimeOrDefault(depT, LocalTime.of(8, 0));
                    LocalTime aTime = parseTimeOrDefault(arrT, LocalTime.of(14, 0));
                    LocalDateTime depDt = LocalDateTime.of(dDate, dTime);
                    LocalDateTime arrDt = aTime.isBefore(dTime)
                            ? LocalDateTime.of(dDate.plusDays(1), aTime)
                            : LocalDateTime.of(dDate, aTime);
                    t.setDepartureTime(depDt);
                    t.setArrivalTime(arrDt);
                    t.setDuration(computeDurationLabel(depT, arrT));
                    String cls = strOr(row.get("class"), "SL");
                    t.setTrainClass(cls);
                    t.setAvailableClasses(List.of(cls));
                    t.setCoach(strOr(row.get("coach"), "C1"));
                    int pax = Math.max(1, intVal(row.get("passengerCount"), 1));
                    double total = doubleVal(row.get("totalAmount"), 1200.0);
                    t.setPrice(round2(total / pax));
                    t.setAvailableSeats(Math.max(6, 28 - pax));
                    t.setRunningStatus("Scheduled (DEMO)");
                    t.setRunningDays(List.of("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"));
                    t.setDestinationId(lookupDestinationId(cityToDestId, t.getDestination()));
                    t.setDataSource("DEMO_DATA");
                    trains.add(t);
                    invCount++;
                }
            }
            if (!samples.isEmpty()) sampleRecordRepository.saveAll(samples);
            if (!trains.isEmpty()) trainRepository.saveAll(trains);
        } catch (IOException ex) {
            log.warn("Failed reading trains_bookings.json: {}", ex.getMessage());
        }
        stats.put("trainsSampleRecords", sampleCount);
        stats.put("trainsInventoryImported", invCount);
    }

    private void importBuses(LocalDate todayIst, Map<String, String> cityToDestId, Set<String> existingSampleIds, Map<String, Integer> stats) {
        Path path = resolveDatasetPath("buses_bookings.json");
        if (path == null) return;
        int sampleCount = 0;
        int invCount = 0;
        try {
            List<Map<String, Object>> rows = objectMapper.readValue(Files.newInputStream(path), new TypeReference<>() {});
            Set<String> existingIds = loadExistingFieldValues(
                    Bus.class, "demoRecordId",
                    () -> busRepository.findAll().stream().map(Bus::getDemoRecordId).filter(Objects::nonNull).toList()
            );
            List<SampleBookingRecord> samples = new ArrayList<>();
            List<Bus> buses = new ArrayList<>();
            for (Map<String, Object> row : rows) {
                String bookingId = str(row.get("bookingId"));
                String status = str(row.get("bookingStatus"));
                String jDate = str(row.get("journeyDate"));
                boolean eligible = isEligibleFutureService(jDate, status, todayIst);

                if (bookingId != null && existingSampleIds.add(bookingId)) {
                    samples.add(buildSampleRecord(bookingId, "BUS", status, str(row.get("paymentStatus")), jDate, eligible, row));
                    sampleCount++;
                }
                if (eligible && bookingId != null && existingIds.add(bookingId)) {
                    Bus b = new Bus();
                    b.setDemoRecordId(bookingId);
                    b.setOperatorName(strOr(row.get("operator"), "Demo Bus Travels"));
                    b.setBusNumber(strOr(row.get("busNumber"), "TN-01-DEMO"));
                    b.setBusType(strOr(row.get("busType"), "AC Sleeper"));
                    b.setSource(strOr(row.get("fromCity"), ""));
                    b.setDestination(strOr(row.get("toCity"), ""));
                    b.setBoardingLocation(strOr(row.get("boardingPoint"), b.getSource() + " Bus Stand"));
                    b.setDroppingLocation(strOr(row.get("droppingPoint"), b.getDestination() + " Bus Stand"));
                    b.setDepartureDateStr(jDate);
                    String depT = strOr(row.get("departureTime"), "21:00");
                    b.setDepartureTime(LocalDateTime.of(LocalDate.parse(jDate), parseTimeOrDefault(depT, LocalTime.of(21, 0))));
                    // Arrival time is not present in buses_bookings.json; do not invent it.
                    b.setArrivalTime(null);
                    List<String> booked = extractStringList(row.get("seatNumbers"));
                    b.setBookedSeats(booked);
                    b.setTotalSeats(36);
                    b.setAvailableSeats(Math.max(0, 36 - booked.size()));
                    int pax = Math.max(1, intVal(row.get("passengerCount"), 1));
                    double total = doubleVal(row.get("totalAmount"), 900.0);
                    b.setPrice(round2(total / pax));
                    b.setDestinationId(lookupDestinationId(cityToDestId, b.getDestination()));
                    b.setDataSource("DEMO_DATA");
                    buses.add(b);
                    invCount++;
                }
            }
            if (!samples.isEmpty()) sampleRecordRepository.saveAll(samples);
            if (!buses.isEmpty()) busRepository.saveAll(buses);
        } catch (IOException ex) {
            log.warn("Failed reading buses_bookings.json: {}", ex.getMessage());
        }
        stats.put("busesSampleRecords", sampleCount);
        stats.put("busesInventoryImported", invCount);
    }

    private void importCabs(LocalDate todayIst, Map<String, String> cityToDestId, Set<String> existingSampleIds, Map<String, Integer> stats) {
        Path path = resolveDatasetPath("cabs_bookings.json");
        if (path == null) return;
        int sampleCount = 0;
        int invCount = 0;
        try {
            List<Map<String, Object>> rows = objectMapper.readValue(Files.newInputStream(path), new TypeReference<>() {});
            Set<String> existingIds = loadExistingFieldValues(
                    Cab.class, "demoRecordId",
                    () -> cabRepository.findAll().stream().map(Cab::getDemoRecordId).filter(Objects::nonNull).toList()
            );
            List<SampleBookingRecord> samples = new ArrayList<>();
            List<Cab> cabs = new ArrayList<>();
            for (Map<String, Object> row : rows) {
                String bookingId = str(row.get("bookingId"));
                String status = str(row.get("bookingStatus"));
                String pickupDt = str(row.get("pickupDateTime"));
                String pickupDate = pickupDt != null && pickupDt.length() >= 10 ? pickupDt.substring(0, 10) : null;
                boolean eligible = isEligibleFutureService(pickupDate, status, todayIst);

                if (bookingId != null && existingSampleIds.add(bookingId)) {
                    samples.add(buildSampleRecord(bookingId, "CAB", status, str(row.get("paymentStatus")), pickupDate, eligible, row));
                    sampleCount++;
                }
                if (eligible && bookingId != null && existingIds.add(bookingId)) {
                    Cab c = new Cab();
                    c.setDemoRecordId(bookingId);
                    String cabType = strOr(row.get("cabType"), "Sedan");
                    c.setCategory(cabType);
                    c.setProviderName(cabType + " Cab (DEMO)");
                    c.setVehicleNumber(strOr(row.get("vehicleNumber"), "TN-01-CAB"));
                    c.setVehicleType(cabType);
                    c.setDriverName(strOr(row.get("driverName"), "Assigned Driver (DEMO)"));
                    c.setDriverPhone(strOr(row.get("driverPhone"), "+919000000000"));
                    c.setSource(strOr(row.get("pickupLocation"), ""));
                    c.setDestination(strOr(row.get("dropLocation"), ""));
                    c.setAvailableDate(pickupDate);
                    c.setPickupTime(pickupDt != null && pickupDt.length() >= 16 ? pickupDt.substring(11, 16) : "09:00");
                    double dist = doubleVal(row.get("distanceKm"), 25.0);
                    c.setDistanceKm(dist);
                    c.setEstimatedDurationMinutes(intVal(row.get("estimatedDurationMinutes"), 60));
                    double total = doubleVal(row.get("totalAmount"), 1200.0);
                    c.setPrice(round2(total));
                    c.setBaseFare(round2(total * 0.25));
                    c.setPerKmRate(dist > 0 ? round2((total * 0.75) / dist) : 18.0);
                    c.setAvailableSeats("SUV".equalsIgnoreCase(cabType) ? 6 : 4);
                    c.setActive(true);
                    c.setDestinationId(lookupDestinationId(cityToDestId, c.getDestination()));
                    c.setDataSource("DEMO_DATA");
                    cabs.add(c);
                    invCount++;
                }
            }
            if (!samples.isEmpty()) sampleRecordRepository.saveAll(samples);
            if (!cabs.isEmpty()) cabRepository.saveAll(cabs);
        } catch (IOException ex) {
            log.warn("Failed reading cabs_bookings.json: {}", ex.getMessage());
        }
        stats.put("cabsSampleRecords", sampleCount);
        stats.put("cabsInventoryImported", invCount);
    }

    private void importRestaurants(LocalDate todayIst, Map<String, String> cityToDestId, Set<String> existingSampleIds, Map<String, Integer> stats) {
        Path path = resolveDatasetPath("restaurants_bookings.json");
        if (path == null) return;
        int sampleCount = 0;
        int invCount = 0;
        try {
            List<Map<String, Object>> rows = objectMapper.readValue(Files.newInputStream(path), new TypeReference<>() {});
            Set<String> existingIds = loadExistingFieldValues(
                    Restaurant.class, "demoRecordId",
                    () -> restaurantRepository.findAll().stream().map(Restaurant::getDemoRecordId).filter(Objects::nonNull).toList()
            );
            List<SampleBookingRecord> samples = new ArrayList<>();
            List<Restaurant> restaurants = new ArrayList<>();
            for (Map<String, Object> row : rows) {
                String bookingId = str(row.get("bookingId"));
                String status = str(row.get("bookingStatus"));
                String rDate = str(row.get("reservationDate"));
                boolean eligible = isEligibleFutureService(rDate, status, todayIst);

                if (bookingId != null && existingSampleIds.add(bookingId)) {
                    samples.add(buildSampleRecord(bookingId, "RESTAURANT", status, str(row.get("paymentStatus")), rDate, eligible, row));
                    sampleCount++;
                }
                if (eligible && bookingId != null && existingIds.add(bookingId)) {
                    Restaurant r = new Restaurant();
                    r.setDemoRecordId(bookingId);
                    r.setRestaurantName(strOr(row.get("restaurantName"), "Demo Bistro"));
                    r.setCity(strOr(row.get("restaurantCity"), ""));
                    r.setAddress(r.getCity() + " Dining Zone (Demo)");
                    r.setReservationDate(rDate);
                    String rTime = strOr(row.get("reservationTime"), "19:30");
                    r.setReservationTime(rTime);
                    Set<String> slots = new LinkedHashSet<>(List.of("12:00", "13:00", "18:30", "19:30", "20:30", rTime));
                    r.setAvailableTimeSlots(new ArrayList<>(slots));
                    String table = strOr(row.get("tableNumber"), "T1");
                    Set<String> tables = new LinkedHashSet<>(List.of("T1", "T4", "T8", "T12", "T18", table));
                    r.setTableNumbers(new ArrayList<>(tables));
                    String resStatus = strOr(row.get("reservationStatus"), "");
                    if ("RESERVED".equalsIgnoreCase(resStatus) || "SEATED".equalsIgnoreCase(resStatus)) {
                        r.setReservedSlots(new ArrayList<>(List.of(rDate + "|" + rTime + "|" + table)));
                    }
                    r.setMaxGuests(Math.max(8, intVal(row.get("guestCount"), 4)));
                    r.setOccasion(str(row.get("occasion")));
                    // Do not invent openingHours, cuisine, photo, or reservationFee when missing from dataset.
                    r.setOpeningHours(null);
                    r.setImageUrl(null);
                    r.setReservationFee(null);
                    r.setDestinationId(lookupDestinationId(cityToDestId, r.getCity()));
                    r.setDataSource("DEMO_DATA");
                    restaurants.add(r);
                    invCount++;
                }
            }
            if (!samples.isEmpty()) sampleRecordRepository.saveAll(samples);
            if (!restaurants.isEmpty()) restaurantRepository.saveAll(restaurants);
        } catch (IOException ex) {
            log.warn("Failed reading restaurants_bookings.json: {}", ex.getMessage());
        }
        stats.put("restaurantsSampleRecords", sampleCount);
        stats.put("restaurantsInventoryImported", invCount);
    }

    private void importHotels(LocalDate todayIst, Map<String, String> cityToDestId, Map<String, Integer> stats) {
        Path path = resolveDatasetPath("hotel_demo_datasets_300_single.json");
        if (path == null) return;
        int invCount = 0;
        try {
            JsonNode root = objectMapper.readTree(Files.newInputStream(path));
            JsonNode hotelsNode = root.has("hotels") ? root.get("hotels") : root;
            if (!hotelsNode.isArray()) return;
            List<Hotel> hotels = new ArrayList<>();
            Set<String> existingIds = loadExistingFieldValues(
                    Hotel.class, "demoRecordId",
                    () -> hotelRepository.findAll().stream().map(Hotel::getDemoRecordId).filter(Objects::nonNull).toList()
            );
            String checkInDefault = todayIst.toString();
            String checkOutDefault = todayIst.plusDays(180).toString();
            for (JsonNode node : hotelsNode) {
                String hotelId = node.path("hotelId").asText(null);
                if (hotelId == null || !existingIds.add(hotelId)) continue;
                Hotel h = new Hotel();
                h.setDemoRecordId(hotelId);
                h.setHotelName(node.path("hotelName").asText("Demo Hotel"));
                h.setLocation(node.path("city").asText(""));
                h.setState(node.path("state").asText(null));
                h.setAddress(node.path("address").asText(null));
                h.setPropertyType(node.path("propertyType").asText(null));
                h.setDescription(node.path("description").asText(null));
                h.setStarRating(node.hasNonNull("starRating") ? node.get("starRating").asInt() : null);
                h.setRating(node.hasNonNull("averageRating") ? node.get("averageRating").asDouble() : null);
                h.setReviewCount(node.hasNonNull("reviewCount") ? node.get("reviewCount").asInt() : null);
                h.setCheckInTime(node.path("checkInTime").asText("14:00"));
                h.setCheckOutTime(node.path("checkOutTime").asText("11:00"));
                h.setCheckInDate(checkInDefault);
                h.setCheckOutDate(checkOutDefault);
                List<String> amen = new ArrayList<>();
                if (node.has("amenities") && node.get("amenities").isArray()) {
                    node.get("amenities").forEach(a -> amen.add(a.asText()));
                }
                h.setAmenities(String.join(", ", amen));
                List<Hotel.RoomTypeOption> roomTypes = new ArrayList<>();
                double minPrice = Double.MAX_VALUE;
                int totalAvail = 0;
                int maxGuests = 1;
                if (node.has("roomTypes") && node.get("roomTypes").isArray()) {
                    for (JsonNode rt : node.get("roomTypes")) {
                        Hotel.RoomTypeOption opt = new Hotel.RoomTypeOption();
                        opt.setRoomTypeId(rt.path("roomTypeId").asText());
                        opt.setRoomType(rt.path("roomType").asText());
                        opt.setPricePerNightINR(rt.path("pricePerNightINR").asDouble(2500.0));
                        opt.setMaxGuests(rt.path("maxGuests").asInt(2));
                        int totR = rt.path("totalRooms").asInt(10);
                        int availR = Math.min(totR, Math.max(0, rt.path("availableRoomsDemo").asInt(0)));
                        opt.setTotalRooms(totR);
                        opt.setAvailableRoomsDemo(availR);
                        opt.setBedType(rt.path("bedType").asText(null));
                        opt.setView(rt.path("view").asText(null));
                        opt.setMealPlan(rt.path("mealPlan").asText(null));
                        roomTypes.add(opt);
                        minPrice = Math.min(minPrice, opt.getPricePerNightINR());
                        totalAvail += availR;
                        maxGuests = Math.max(maxGuests, opt.getMaxGuests());
                    }
                }
                h.setRoomTypes(roomTypes);
                h.setPricePerNight(minPrice == Double.MAX_VALUE ? 3000.0 : minPrice);
                h.setAvailableRooms(totalAvail);
                h.setMaxGuests(maxGuests);
                h.setImageUrl(node.hasNonNull("imageUrl") ? node.get("imageUrl").asText() : null);
                h.setImageSource(node.hasNonNull("imageSource") ? node.get("imageSource").asText() : null);
                h.setDestinationId(lookupDestinationId(cityToDestId, h.getLocation()));
                h.setDataSource("DEMO_DATA");
                hotels.add(h);
                invCount++;
            }
            if (!hotels.isEmpty()) hotelRepository.saveAll(hotels);
        } catch (IOException ex) {
            log.warn("Failed reading hotel_demo_datasets_300_single.json: {}", ex.getMessage());
        }
        stats.put("hotelsInventoryImported", invCount);
    }

    private Path resolveDatasetPath(String filename) {
        List<Path> candidates = List.of(
                Paths.get(filename),
                Paths.get("makemytrip", filename),
                Paths.get("..", filename)
        );
        for (Path p : candidates) {
            if (Files.exists(p) && Files.isRegularFile(p)) {
                return p;
            }
        }
        // Try classpath as fallback - extract to temp file
        try {
            ClassPathResource resource = new ClassPathResource("datasets/" + filename);
            if (resource.exists()) {
                // Extract to temp file for processing
                Path tempFile = Files.createTempFile("dataset-", "-" + filename);
                try (InputStream is = resource.getInputStream()) {
                    Files.copy(is, tempFile, StandardCopyOption.REPLACE_EXISTING);
                }
                tempFile.toFile().deleteOnExit();
                return tempFile;
            }
        } catch (IOException ex) {
            log.warn("Dataset file not found on disk or classpath: {}", filename);
            return null;
        }
        log.warn("Dataset file not found on disk or classpath: {}", filename);
        return null;
    }

    private SampleBookingRecord buildSampleRecord(
            String bookingId, String serviceType, String status, String paymentStatus,
            String serviceDate, boolean eligible, Map<String, Object> payload
    ) {
        SampleBookingRecord rec = new SampleBookingRecord();
        rec.setBookingId(bookingId);
        rec.setServiceType(serviceType);
        rec.setBookingStatus(status);
        rec.setPaymentStatus(paymentStatus);
        rec.setServiceDate(serviceDate);
        rec.setEligibleForInventory(eligible);
        rec.setPayload(payload);
        return rec;
    }

    private boolean isEligibleFutureService(String dateStr, String status, LocalDate todayIst) {
        if (dateStr == null || dateStr.isBlank()) return false;
        if ("CANCELLED".equalsIgnoreCase(status) || "COMPLETED".equalsIgnoreCase(status)) return false;
        try {
            LocalDate d = LocalDate.parse(dateStr.trim());
            // For demo data, accept dates within last 90 days as well as future dates
            LocalDate ninetyDaysAgo = todayIst.minusDays(90);
            return !d.isBefore(ninetyDaysAgo);
        } catch (Exception ex) {
            return false;
        }
    }

    private String lookupDestinationId(Map<String, String> map, String location) {
        if (location == null || location.isBlank()) return null;
        String clean = location.trim().toLowerCase(Locale.ROOT);
        if (map.containsKey(clean)) return map.get(clean);
        String firstToken = clean.split("\\s+")[0];
        return map.get(firstToken);
    }

    private String computeDurationLabel(String dep, String arr) {
        try {
            LocalTime t1 = LocalTime.parse(dep);
            LocalTime t2 = LocalTime.parse(arr);
            long mins = ChronoUnit.MINUTES.between(t1, t2);
            if (mins <= 0) mins += 24 * 60;
            return (mins / 60) + "h " + (mins % 60) + "m";
        } catch (Exception ex) {
            return "Scheduled";
        }
    }

    private LocalTime parseTimeOrDefault(String t, LocalTime def) {
        try {
            return LocalTime.parse(t);
        } catch (Exception ex) {
            return def;
        }
    }

    private String str(Object o) { return o == null ? null : String.valueOf(o).trim(); }
    private String strOr(Object o, String def) {
        String s = str(o);
        return (s == null || s.isEmpty()) ? def : s;
    }
    private int intVal(Object o, int def) {
        if (o instanceof Number n) return n.intValue();
        try { return o == null ? def : Integer.parseInt(String.valueOf(o)); } catch (Exception e) { return def; }
    }
    private double doubleVal(Object o, double def) {
        if (o instanceof Number n) return n.doubleValue();
        try { return o == null ? def : Double.parseDouble(String.valueOf(o)); } catch (Exception e) { return def; }
    }
    private double round2(double v) {
        return BigDecimal.valueOf(v).setScale(2, RoundingMode.HALF_UP).doubleValue();
    }
    private List<String> extractStringList(Object o) {
        if (o instanceof List<?> list) {
            List<String> out = new ArrayList<>();
            for (Object item : list) {
                if (item != null) out.add(String.valueOf(item).trim());
            }
            return out;
        }
        return List.of();
    }

    /**
     * Initialize wallet configuration if not already present in database.
     */
    private void initializeWalletConfiguration(Map<String, Integer> stats) {
        try {
            if (walletConfigurationRepository.findByActiveTrue().isEmpty()) {
                WalletConfiguration config = new WalletConfiguration();
                config.setVersion(1);
                config.setActive(true);
                config.setWelcomeFirstBonusInPaise(5_000_000L); // ₹50,000
                config.setWelcomeSevenDayBonusInPaise(5_000_000L); // ₹50,000
                config.setMaxWelcomeBonusInPaise(10_000_000L); // ₹1,00,000
                config.setSevenDayEligibilityDays(7);
                config.setUseCalendarDays(true);
                config.setAutoCreateWallet(true);
                config.setMinimumBalanceForBooking(0L);
                config.setMaximumBalanceCap(null);
                walletConfigurationRepository.save(config);
                stats.put("walletConfigInitialized", 1);
                log.info("Wallet configuration initialized with default values");
            } else {
                stats.put("walletConfigInitialized", 0);
                log.info("Wallet configuration already exists, skipping initialization");
            }
        } catch (Exception e) {
            log.warn("Failed to initialize wallet configuration: {}", e.getMessage());
            stats.put("walletConfigInitialized", 0);
        }
    }
}
