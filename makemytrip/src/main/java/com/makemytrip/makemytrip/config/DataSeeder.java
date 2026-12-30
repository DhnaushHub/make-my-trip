package com.makemytrip.makemytrip.config;

import com.makemytrip.makemytrip.models.Bus;
import com.makemytrip.makemytrip.models.Cab;
import com.makemytrip.makemytrip.models.Flight;
import com.makemytrip.makemytrip.models.Hotel;
import com.makemytrip.makemytrip.models.Restaurant;
import com.makemytrip.makemytrip.models.Train;
import com.makemytrip.makemytrip.models.User;
import com.makemytrip.makemytrip.repositories.BusRepository;
import com.makemytrip.makemytrip.repositories.CabRepository;
import com.makemytrip.makemytrip.repositories.FlightRepository;
import com.makemytrip.makemytrip.repositories.HotelRepository;
import com.makemytrip.makemytrip.repositories.RestaurantRepository;
import com.makemytrip.makemytrip.repositories.TrainRepository;
import com.makemytrip.makemytrip.repositories.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.function.Function;

@Configuration
@ConditionalOnProperty(name = "app.data-seed.enabled", havingValue = "true")
public class DataSeeder {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    @Bean
    public CommandLineRunner seedTravelCatalog(
            FlightRepository flightRepository,
            HotelRepository hotelRepository,
            TrainRepository trainRepository,
            BusRepository busRepository,
            CabRepository cabRepository,
            RestaurantRepository restaurantRepository
    ) {
        return args -> {
            String seedDate = LocalDateTime.now().plusDays(1).toLocalDate().toString();
            saveMissing(List.of(
                    createFlight("6E 309", "Mumbai", "Goa", "07:45", "09:05", "1h 20m", "SkyLuxe Jet", seedDate, 4250, 28),
                    createFlight("AI 685", "Mumbai", "Goa", "10:20", "11:40", "1h 20m", "Air India", seedDate, 4890, 24),
                    createFlight("UK 841", "Mumbai", "Goa", "14:10", "15:30", "1h 20m", "Vistara Sky", seedDate, 5360, 18),
                    createFlight("SG 455", "Mumbai", "Goa", "18:35", "19:55", "1h 20m", "SpiceJet", seedDate, 3980, 20),
                    createFlight("AI 512", "New Delhi", "Bengaluru", "10:30", "13:15", "2h 45m", "Air Horizon", seedDate, 6490, 21),
                    createFlight("6E 418", "Chennai", "Madurai", "09:10", "10:20", "1h 10m", "IndiSky", seedDate, 3150, 32),
                    createFlight("UK 821", "Mumbai", "Udaipur", "13:20", "14:55", "1h 35m", "Vistara Sky", seedDate, 5290, 18),
                    createFlight("JL 412", "New Delhi", "Tokyo", "22:15", "09:40", "7h 55m", "Aero Horizon", seedDate, 44800, 16)
            ), flightRepository, Flight::getId);

            saveMissing(List.of(
                    createHotel("Ashore Salt & Cedar", "Goa", 7850, 12, "Beachfront cabanas, Ayurvedic spa, Sunset lounge"),
                    createHotel("Taj Aravalli Lake Pavilion", "Udaipur", 11400, 7, "Lake Pichola boat jetty, Courtyard pool, Heritage breakfast"),
                    createHotel("Heritage Courtyard, Madurai", "Madurai", 5600, 10, "Meenakshi Temple view, Rooftop dining, Airport pickup"),
                    createHotel("Nilgiri Tea Estate Villa", "Ooty", 6900, 8, "Valley mist terrace, Fireplace lounge, Guided tea walk"),
                    createHotel("Kamo River Machiya", "Kyoto", 22900, 6, "Private cedar onsen, Tea ceremony room, Garden courtyard")
            ), hotelRepository, Hotel::getId);

            LocalDateTime trainBase = LocalDateTime.now().plusDays(1).withHour(6).withMinute(0).withSecond(0).withNano(0);
            saveMissing(List.of(
                    createTrain("20901", "Vande Bharat Coastal", "Mumbai", "Goa", trainBase, trainBase.plusHours(7).plusMinutes(45), "CC", 1640, 56),
                    createTrain("20665", "Chennai–Madurai Vande Bharat", "Chennai", "Madurai", trainBase.plusHours(1), trainBase.plusHours(7), "CC", 1390, 48),
                    createTrain("12671", "Nilgiri Blue Mountain Express", "Chennai", "Ooty", trainBase.plusHours(15), trainBase.plusHours(25), "2A", 1480, 36),
                    createTrain("12050", "Gatimaan Heritage Express", "New Delhi", "Jaipur", trainBase.plusMinutes(5), trainBase.plusHours(4).plusMinutes(35), "2A", 1290, 64)
            ), trainRepository, Train::getId);

            LocalDateTime busBase = LocalDateTime.now().plusDays(1).withHour(7).withMinute(0).withSecond(0).withNano(0);
            saveMissing(List.of(
                    createBus("SkyLuxe Pink Line Coach", "New Delhi", "Jaipur", busBase, busBase.plusHours(5).plusMinutes(20), "AC Recliner Lounge", 890, 18),
                    createBus("Coromandel Scenic Express", "Chennai", "Mahabalipuram", busBase.plusHours(1), busBase.plusHours(2).plusMinutes(45), "EV Panoramic Seater", 340, 26),
                    createBus("Konkan Night Cruiser", "Mumbai", "Goa", busBase.plusHours(14), busBase.plusHours(23), "AC Sleeper Suite", 1450, 14),
                    createBus("Cardamom Hills Express", "Kochi", "Munnar", busBase.plusHours(1), busBase.plusHours(5), "AC Executive Coach", 680, 16)
            ), busRepository, Bus::getId);

            saveMissing(List.of(
                    createCab("Coastal Demo Cabs", "Mumbai", "Goa", "Sedan", seedDate, 6200, 4, "Sedan"),
                    createCab("Aravalli Demo Rides", "New Delhi", "Jaipur", "SUV", seedDate, 4100, 6, "SUV"),
                    createCab("Coromandel Demo Cars", "Chennai", "Madurai", "Hatchback", seedDate, 3800, 4, "Hatchback")
            ), cabRepository, Cab::getId);

            saveMissing(List.of(
                    createRestaurant("Salt & Kokum Kitchen", "Goa", "Coastal Goan", "Calangute, SAMPLE address", "11:00-23:00 (sample hours)", 4.4, "$$", 800, 2200, 24),
                    createRestaurant("Lake Palace Thali House", "Udaipur", "Rajasthani", "Lake Pichola, SAMPLE address", "12:00-22:30 (sample hours)", 4.6, "$$$", 1200, 3200, 40),
                    createRestaurant("Meenakshi Millet Kitchen", "Madurai", "South Indian", "Temple town, SAMPLE address", "07:00-22:00 (sample hours)", 4.3, "$", 250, 900, 30),
                    createRestaurant("Nilgiri Tea Lounge", "Ooty", "Cafe", "Charing Cross, SAMPLE address", "08:00-21:00 (sample hours)", 4.2, "$$", 400, 1400, 18),
                    createRestaurant("Bandra Spice Studio", "Mumbai", "Indian Fusion", "Bandra West, SAMPLE address", "12:00-00:00 (sample hours)", 4.5, "$$$", 1500, 3800, 28)
            ), restaurantRepository, Restaurant::getId);

            importJsonInventory(flightRepository, trainRepository, busRepository, cabRepository, restaurantRepository);
        };
    }

    @Bean
    @ConditionalOnProperty(name = "app.admin-user.enabled", havingValue = "true")
    public CommandLineRunner seedAdminUser(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.admin-user.email:}") String adminEmail,
            @Value("${app.admin-user.password:}") String adminPassword
    ) {
        if (adminEmail == null || adminEmail.isBlank() || adminPassword == null || adminPassword.isBlank()) {
            throw new IllegalStateException(
                    "Admin bootstrap requires ADMIN_USER_EMAIL and ADMIN_USER_PASSWORD when ADMIN_USER_ENABLED=true."
            );
        }
        if (adminPassword.length() < 10 || adminPassword.length() > 72) {
            throw new IllegalStateException("ADMIN_USER_PASSWORD must be between 10 and 72 characters.");
        }

        String normalizedEmail = adminEmail.trim().toLowerCase(Locale.ROOT);
        return args -> {
            if (!userRepository.existsByEmail(normalizedEmail)) {
                User admin = new User();
                admin.setName("Administrator");
                admin.setEmail(normalizedEmail);
                admin.setPassword(passwordEncoder.encode(adminPassword));
                admin.setPhone("0123456789");
                admin.setCountryCode("+91");
                admin.setCountry("India");
                admin.setState("Tamil Nadu");
                admin.setDistrict("Thanjavur");
                admin.setCityOrVillage("Thanjavur");
                admin.setPreferredLanguage("English");
                admin.setRoll("ADMIN");
                admin.setEmailVerified(true);
                admin.setMobileVerified(true);
                admin.setActive(true);
                admin.setCreatedAt(java.time.Instant.now());
                admin.setUpdatedAt(java.time.Instant.now());
                userRepository.save(admin);
                log.info("Initial admin account was created from configured environment credentials.");
            } else {
                log.info("Admin bootstrap skipped because the configured account already exists.");
            }
        };
    }

    private <T> void saveMissing(
            List<T> entries,
            org.springframework.data.mongodb.repository.MongoRepository<T, String> repository,
            Function<T, String> idExtractor
    ) {
        List<T> missing = entries.stream()
                .filter(entry -> !repository.existsById(idExtractor.apply(entry)))
                .toList();
        if (!missing.isEmpty()) {
            repository.saveAll(missing);
        }
    }

    private void importJsonInventory(
            FlightRepository flightRepository,
            TrainRepository trainRepository,
            BusRepository busRepository,
            CabRepository cabRepository,
            RestaurantRepository restaurantRepository
    ) {
        ObjectMapper mapper = new ObjectMapper();
        Path root = Path.of(System.getProperty("user.dir"));
        LocalDate today = LocalDate.now();

        try {
            Path flightsPath = root.resolve("flights_bookings.json");
            if (Files.isRegularFile(flightsPath)) {
                List<Flight> additions = new ArrayList<>();
                for (JsonNode row : mapper.readTree(Files.readAllBytes(flightsPath))) {
                    if (!eligibleFuture(row, "departureDate", today)) continue;
                    String id = "JSON-" + text(row, "bookingId");
                    if (flightRepository.existsById(id)) continue;
                    int passengers = positiveInt(row, "passengerCount", 1);
                    double perPassenger = perPassengerFare(row, "totalAmount", passengers);
                    Flight flight = new Flight();
                    flight.setId(id);
                    flight.setFlightNo(text(row, "flightNumber"));
                    flight.setAirline(text(row, "airline"));
                    flight.setFrom(text(row, "fromCity"));
                    flight.setTo(text(row, "toCity"));
                    flight.setScheduledDate(text(row, "departureDate"));
                    flight.setDepartureTime(text(row, "departureTime"));
                    flight.setArrivalTime(text(row, "arrivalTime"));
                    flight.setDuration("");
                    flight.setCabinClass(text(row, "travelClass"));
                    flight.setBaggageInfo(text(row, "baggageAllowanceKg") + " kg check-in (uploaded sample)");
                    flight.setPrice(perPassenger);
                    flight.setAvailableSeats(passengers);
                    flight.setDataSource("JSON_DEMO_BOOKING");
                    additions.add(flight);
                }
                if (!additions.isEmpty()) flightRepository.saveAll(additions);
            }

            Path trainsPath = root.resolve("trains_bookings.json");
            if (Files.isRegularFile(trainsPath)) {
                List<Train> additions = new ArrayList<>();
                for (JsonNode row : mapper.readTree(Files.readAllBytes(trainsPath))) {
                    if (!eligibleFuture(row, "journeyDate", today)) continue;
                    String id = "JSON-" + text(row, "bookingId");
                    if (trainRepository.existsById(id)) continue;
                    int passengers = positiveInt(row, "passengerCount", 1);
                    String date = text(row, "journeyDate");
                    LocalDateTime departure = parseLocalDateTime(date, text(row, "departureTime"));
                    LocalDateTime arrival = parseLocalDateTime(date, text(row, "arrivalTime"));
                    if (!arrival.isAfter(departure)) arrival = arrival.plusDays(1);
                    Train train = new Train();
                    train.setId(id);
                    train.setTrainNumber(text(row, "trainNumber"));
                    train.setTrainName(text(row, "trainName"));
                    train.setSource(text(row, "fromStation"));
                    train.setDestination(text(row, "toStation"));
                    train.setDepartureTime(departure);
                    train.setArrivalTime(arrival);
                    train.setTrainClass(text(row, "class"));
                    train.setPrice(perPassengerFare(row, "totalAmount", passengers));
                    train.setAvailableSeats(passengers);
                    train.setAvailableClasses(List.of(text(row, "class")));
                    train.setRunningStatus("SAMPLE_DEMO");
                    train.setDataSource("JSON_DEMO_BOOKING");
                    additions.add(train);
                }
                if (!additions.isEmpty()) trainRepository.saveAll(additions);
            }

            Path busesPath = root.resolve("buses_bookings.json");
            if (Files.isRegularFile(busesPath)) {
                List<Bus> additions = new ArrayList<>();
                for (JsonNode row : mapper.readTree(Files.readAllBytes(busesPath))) {
                    if (!eligibleFuture(row, "journeyDate", today)) continue;
                    String id = "JSON-" + text(row, "bookingId");
                    if (busRepository.existsById(id)) continue;
                    int passengers = positiveInt(row, "passengerCount", 1);
                    LocalDateTime departure = parseLocalDateTime(text(row, "journeyDate"), text(row, "departureTime"));
                    Bus bus = new Bus();
                    bus.setId(id);
                    bus.setOperatorName(text(row, "operator"));
                    bus.setSource(text(row, "fromCity"));
                    bus.setDestination(text(row, "toCity"));
                    bus.setDepartureTime(departure);
                    bus.setArrivalTime(departure.plusHours(8));
                    bus.setBusType(text(row, "busType"));
                    bus.setBoardingLocation(text(row, "boardingPoint"));
                    bus.setDroppingLocation(text(row, "droppingPoint"));
                    bus.setPrice(perPassengerFare(row, "totalAmount", passengers));
                    bus.setAvailableSeats(passengers);
                    bus.setDataSource("JSON_DEMO_BOOKING");
                    additions.add(bus);
                }
                if (!additions.isEmpty()) busRepository.saveAll(additions);
            }

            Path cabsPath = root.resolve("cabs_bookings.json");
            if (Files.isRegularFile(cabsPath)) {
                List<Cab> additions = new ArrayList<>();
                for (JsonNode row : mapper.readTree(Files.readAllBytes(cabsPath))) {
                    String pickup = text(row, "pickupDateTime");
                    if (!eligibleCab(row, pickup, today)) continue;
                    String id = "JSON-" + text(row, "bookingId");
                    if (cabRepository.existsById(id)) continue;
                    int passengers = positiveInt(row, "passengerCount", 1);
                    String date = pickup.length() >= 10 ? pickup.substring(0, 10) : "";
                    Cab cab = new Cab();
                    cab.setId(id);
                    cab.setProviderName("Demo Cab · " + text(row, "driverName"));
                    cab.setSource(text(row, "pickupLocation"));
                    cab.setDestination(text(row, "dropLocation"));
                    cab.setVehicleType(text(row, "vehicleNumber"));
                    cab.setAvailableDate(date);
                    cab.setPrice(perPassengerFare(row, "totalAmount", passengers));
                    cab.setAvailableSeats(passengers);
                    cab.setActive(true);
                    cab.setCategory(text(row, "cabType"));
                    cab.setEtaMinutes(row.has("estimatedDurationMinutes") ? row.get("estimatedDurationMinutes").asInt(0) : null);
                    cab.setDistanceKm(row.has("distanceKm") ? Double.valueOf(row.get("distanceKm").asDouble()) : null);
                    cab.setDataSource("JSON_DEMO_BOOKING");
                    additions.add(cab);
                }
                if (!additions.isEmpty()) cabRepository.saveAll(additions);
            }

            Path restaurantsPath = root.resolve("restaurants_bookings.json");
            if (Files.isRegularFile(restaurantsPath)) {
                List<Restaurant> additions = new ArrayList<>();
                for (JsonNode row : mapper.readTree(Files.readAllBytes(restaurantsPath))) {
                    if (!eligibleFuture(row, "reservationDate", today)) continue;
                    String id = "JSON-" + text(row, "bookingId");
                    if (restaurantRepository.existsById(id)) continue;
                    int guests = positiveInt(row, "guestCount", 1);
                    Restaurant restaurant = new Restaurant();
                    restaurant.setId(id);
                    restaurant.setName(text(row, "restaurantName"));
                    restaurant.setLocation(text(row, "restaurantCity"));
                    restaurant.setCuisine("Uploaded demo dining");
                    restaurant.setAddress("Uploaded JSON restaurant record");
                    restaurant.setGuestCapacity(Math.max(guests, 1));
                    restaurant.setReservationDate(text(row, "reservationDate"));
                    restaurant.setReservationTimes(List.of(text(row, "reservationTime")));
                    restaurant.setAvailableTables(Math.max(1, guests));
                    restaurant.setActive(true);
                    restaurant.setDataSource("JSON_DEMO_BOOKING");
                    additions.add(restaurant);
                }
                if (!additions.isEmpty()) restaurantRepository.saveAll(additions);
            }
        } catch (Exception exception) {
            // A missing or malformed optional demo file must not prevent normal startup.
            System.err.println("JSON demo inventory import skipped: " + exception.getMessage());
        }
    }

    private boolean eligibleCab(JsonNode row, String pickup, LocalDate today) {
        String status = text(row, "bookingStatus").toUpperCase();
        if (!"CONFIRMED".equals(status) && !"PENDING".equals(status)) return false;
        try {
            return pickup.length() >= 10 && !LocalDate.parse(pickup.substring(0, 10)).isBefore(today);
        } catch (Exception exception) {
            return false;
        }
    }

    private boolean eligibleFuture(JsonNode row, String dateField, LocalDate today) {
        String status = text(row, "bookingStatus").toUpperCase();
        if (!"CONFIRMED".equals(status) && !"PENDING".equals(status)) return false;
        try {
            return !LocalDate.parse(text(row, dateField)).isBefore(today);
        } catch (Exception exception) {
            return false;
        }
    }

    private boolean eligiblePickup(String pickup, LocalDate today) {
        try {
            String status = pickup;
            return pickup.length() >= 10 && !LocalDate.parse(pickup.substring(0, 10)).isBefore(today);
        } catch (Exception exception) {
            return false;
        }
    }

    private String text(JsonNode row, String field) {
        JsonNode value = row.get(field);
        return value == null || value.isNull() ? "" : value.asText();
    }

    private int positiveInt(JsonNode row, String field, int fallback) {
        JsonNode value = row.get(field);
        if (value == null) return fallback;
        int parsed = value.asInt(fallback);
        return parsed > 0 ? parsed : fallback;
    }

    private double perPassengerFare(JsonNode row, String amountField, int passengers) {
        JsonNode amount = row.get(amountField);
        if (amount == null || amount.isNull()) return 1.0;
        double total = amount.asDouble(1.0);
        return Math.round((total / Math.max(passengers, 1)) * 100.0) / 100.0;
    }

    private LocalDateTime parseLocalDateTime(String date, String time) {
        String safeTime = time == null || time.isBlank() ? "00:00" : time.trim();
        if (safeTime.length() == 5) {
            return LocalDateTime.parse(date + "T" + safeTime + ":00");
        }
        return LocalDateTime.parse(date + "T" + safeTime);
    }

    private Flight createFlight(String no, String from, String to, String dep, String arr, String dur, String airline, String date, double price, int seats) {
        Flight f = new Flight();
        f.setId(demoId("FLIGHT", no));
        f.setFlightNo(no);
        f.setFrom(from);
        f.setTo(to);
        f.setDepartureTime(dep);
        f.setArrivalTime(arr);
        f.setDuration(dur);
        f.setAirline(airline);
        f.setScheduledDate(date);
        f.setPrice(price);
        f.setAvailableSeats(seats);
        return f;
    }

    private Hotel createHotel(String name, String location, double price, int rooms, String amenities) {
        Hotel h = new Hotel();
        h.setId(demoId("HOTEL", name));
        h.setHotelName(name);
        h.setLocation(location);
        h.setCheckInDate(LocalDateTime.now().plusDays(1).toLocalDate().toString());
        h.setCheckOutDate(LocalDateTime.now().plusDays(4).toLocalDate().toString());
        h.setPricePerNight(price);
        h.setAvailableRooms(rooms);
        h.setMaxGuests(2);
        h.setAmenities(amenities);
        return h;
    }

    private Train createTrain(String number, String name, String src, String dest, LocalDateTime dep, LocalDateTime arr, String cls, double price, int seats) {
        Train t = new Train();
        t.setId(demoId("TRAIN", number));
        t.setTrainNumber(number);
        t.setTrainName(name);
        t.setSource(src);
        t.setDestination(dest);
        t.setDepartureTime(dep);
        t.setArrivalTime(arr);
        t.setTrainClass(cls);
        t.setPrice(price);
        t.setAvailableSeats(seats);
        return t;
    }

    private Bus createBus(String op, String src, String dest, LocalDateTime dep, LocalDateTime arr, String type, double price, int seats) {
        Bus b = new Bus();
        b.setId(demoId("BUS", op));
        b.setOperatorName(op);
        b.setSource(src);
        b.setDestination(dest);
        b.setDepartureTime(dep);
        b.setArrivalTime(arr);
        b.setBusType(type);
        b.setPrice(price);
        b.setAvailableSeats(seats);
        return b;
    }

    private Cab createCab(String provider, String source, String destination, String vehicle, String date, double price, int seats, String category) {
        Cab cab = new Cab();
        cab.setId(demoId("CAB", provider));
        cab.setProviderName(provider);
        cab.setSource(source);
        cab.setDestination(destination);
        cab.setVehicleType(vehicle);
        cab.setAvailableDate(date);
        cab.setPrice(price);
        cab.setAvailableSeats(seats);
        cab.setActive(true);
        cab.setCategory(category);
        cab.setDataSource("DEMO_DATA");
        return cab;
    }

    private Restaurant createRestaurant(
            String name,
            String location,
            String cuisine,
            String address,
            String hours,
            double rating,
            String category,
            double min,
            double max,
            int capacity
    ) {
        Restaurant restaurant = new Restaurant();
        restaurant.setId(demoId("RESTAURANT", name));
        restaurant.setName(name);
        restaurant.setLocation(location);
        restaurant.setCuisine(cuisine);
        restaurant.setAddress(address);
        restaurant.setOpeningHours(hours);
        restaurant.setRating(rating);
        restaurant.setPriceCategory(category);
        restaurant.setPriceRangeMin(min);
        restaurant.setPriceRangeMax(max);
        restaurant.setGuestCapacity(capacity);
        restaurant.setActive(true);
        restaurant.setDataSource("DEMO_DATA");
        return restaurant;
    }

    private String demoId(String category, String key) {
        String normalizedKey = key.replaceAll("[^A-Za-z0-9]+", "-").toUpperCase(Locale.ROOT);
        return "DEMO-" + category + "-" + normalizedKey;
    }
}
