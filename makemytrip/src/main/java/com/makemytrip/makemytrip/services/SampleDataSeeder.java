package com.makemytrip.makemytrip.services;

import com.makemytrip.makemytrip.models.*;
import com.makemytrip.makemytrip.repositories.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import jakarta.annotation.PostConstruct;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.*;

/**
 * Seeds sample travel service data if collections are empty.
 * This ensures the booking system has bookable services for testing.
 */
@Service
@ConditionalOnProperty(name = "app.sample-data.enabled", havingValue = "true")
public class SampleDataSeeder {

    private static final Logger log = LoggerFactory.getLogger(SampleDataSeeder.class);
    private static final ZoneId IST_ZONE = ZoneId.of("Asia/Kolkata");

    private final FlightRepository flightRepository;
    private final TrainRepository trainRepository;
    private final BusRepository busRepository;
    private final CabRepository cabRepository;
    private final HotelRepository hotelRepository;
    private final RestaurantRepository restaurantRepository;
    private final TourismDestinationRepository destinationRepository;

    public SampleDataSeeder(
            FlightRepository flightRepository,
            TrainRepository trainRepository,
            BusRepository busRepository,
            CabRepository cabRepository,
            HotelRepository hotelRepository,
            RestaurantRepository restaurantRepository,
            TourismDestinationRepository destinationRepository
    ) {
        this.flightRepository = flightRepository;
        this.trainRepository = trainRepository;
        this.busRepository = busRepository;
        this.cabRepository = cabRepository;
        this.hotelRepository = hotelRepository;
        this.restaurantRepository = restaurantRepository;
        this.destinationRepository = destinationRepository;
    }

    @PostConstruct
    public void seedSampleData() {
        try {
            log.info("Seeding missing sample data...");
            seedDestinations();
            seedFlights();
            seedTrains();
            seedBuses();
            seedCabs();
            seedHotels();
            seedRestaurants();
            log.info("Sample data seeding completed successfully.");
        } catch (Exception e) {
            log.error("Sample data seeding failed; application will continue without complete sample data.", e);
        }
    }

    private void seedDestinations() {
        if (destinationRepository.count() > 0) {
            return;
        }
        List<TourismDestination> destinations = Arrays.asList(
            createDestination("Chennai", "Tamil Nadu", 13.0827, 80.2707),
            createDestination("Bengaluru", "Karnataka", 12.9716, 77.5946),
            createDestination("Mumbai", "Maharashtra", 19.0760, 72.8777),
            createDestination("Delhi", "Delhi", 28.6139, 77.2090),
            createDestination("Hyderabad", "Telangana", 17.3850, 78.4867),
            createDestination("Kolkata", "West Bengal", 22.5726, 88.3639),
            createDestination("Goa", "Goa", 15.2993, 74.1240),
            createDestination("Pune", "Maharashtra", 18.5204, 73.8567),
            createDestination("Jaipur", "Rajasthan", 26.9124, 75.7873),
            createDestination("Ahmedabad", "Gujarat", 23.0225, 72.5714)
        );
        destinationRepository.saveAll(destinations);
        log.info("Seeded {} destinations", destinations.size());
    }

    private TourismDestination createDestination(String name, String state, double lat, double lon) {
        TourismDestination dest = new TourismDestination();
        dest.setName(name);
        dest.setState(state);
        dest.setDistrict(state);
        dest.setCategory("ATTRACTION");
        dest.setLatitude(lat);
        dest.setLongitude(lon);
        dest.setDestinationCode(name.substring(0, 3).toUpperCase());
        dest.setDescription("Sample destination for " + name);
        return dest;
    }

    private void seedFlights() {
        if (flightRepository.count() > 0) return;

        List<Flight> flights = new ArrayList<>();
        String[] airlines = {"IndiGo", "Air India", "SpiceJet", "Vistara", "GoAir"};
        String[] routes = {
            "Chennai-Bengaluru", "Bengaluru-Mumbai", "Mumbai-Delhi", "Delhi-Hyderabad",
            "Chennai-Mumbai", "Bengaluru-Delhi", "Mumbai-Goa", "Delhi-Kolkata"
        };

        LocalDate today = LocalDate.now(IST_ZONE);
        Random random = new Random();

        for (int i = 0; i < 50; i++) {
            String route = routes[i % routes.length];
            String[] cities = route.split("-");
            String from = cities[0];
            String to = cities[1];

            Flight flight = new Flight();
            flight.setId("FL-" + UUID.randomUUID().toString().substring(0, 8));
            flight.setAirline(airlines[i % airlines.length]);
            flight.setFlightNo(airlines[i % airlines.length].substring(0, 2).toUpperCase() + (100 + i));
            flight.setFrom(from);
            flight.setTo(to);
            flight.setCabinClass(i % 3 == 0 ? "Business" : "Economy");
            // Use a fixed date for searchability
            flight.setScheduledDate("2026-12-22");
            flight.setDepartureTime(String.format("%02d:00", 6 + random.nextInt(14)));
            flight.setArrivalTime(String.format("%02d:00", 12 + random.nextInt(10)));
            flight.setDuration("2h 15m");
            flight.setPrice(2500 + random.nextInt(7500));
            flight.setAvailableSeats(10 + random.nextInt(40));
            flight.setBaggageAllowanceKg(15);
            flight.setBaggageInfo("15 kg check-in · 7 kg cabin");
            flight.setStops(i % 4 == 0 ? "1 stop" : "Non-stop");
            flight.setDataSource("SAMPLE_DATA");
            flights.add(flight);
        }

        flightRepository.saveAll(flights);
        log.info("Seeded {} flights", flights.size());
    }

    private void seedTrains() {
        if (trainRepository.count() > 0) return;

        List<Train> trains = new ArrayList<>();
        String[] trainNames = {
            "Chennai Express", "Bangalore Mail", "Mumbai Rajdhani", "Delhi Duronto",
            "Hyderabad Shatabdi", "Kolkata Mail", "Goa Sampark Kranti", "Pune Intercity"
        };
        String[] routes = {
            "Chennai-Bengaluru", "Bengaluru-Mumbai", "Mumbai-Delhi", "Delhi-Hyderabad",
            "Chennai-Mumbai", "Bengaluru-Delhi", "Mumbai-Goa", "Delhi-Kolkata"
        };

        LocalDate today = LocalDate.now(IST_ZONE);
        Random random = new Random();

        for (int i = 0; i < 40; i++) {
            String route = routes[i % routes.length];
            String[] cities = route.split("-");
            String source = cities[0];
            String destination = cities[1];

            Train train = new Train();
            train.setId("TR-" + UUID.randomUUID().toString().substring(0, 8));
            train.setTrainName(trainNames[i % trainNames.length]);
            train.setTrainNumber(String.valueOf(12000 + i));
            train.setSource(source);
            train.setDestination(destination);
            train.setTrainClass(i % 2 == 0 ? "1A" : "3A");
            LocalDate trainDate = LocalDate.of(2026, 12, 22);
            train.setDepartureDateStr(trainDate.toString());
            train.setDepartureTime(LocalDateTime.of(trainDate, LocalTime.of(5 + random.nextInt(10), 0)));
            train.setArrivalTime(LocalDateTime.of(trainDate, LocalTime.of(15 + random.nextInt(8), 0)));
            train.setDuration("8h 30m");
            train.setPrice(500.0 + random.nextInt(2000));
            train.setAvailableSeats(20 + random.nextInt(80));
            train.setDataSource("SAMPLE_DATA");
            trains.add(train);
        }

        trainRepository.saveAll(trains);
        log.info("Seeded {} trains", trains.size());
    }

    private void seedBuses() {
        if (busRepository.count() > 0) return;

        List<Bus> buses = new ArrayList<>();
        String[] operators = {"Volvo", "Mercedes", "Scania", "Yatra", "RedBus"};
        String[] routes = {
            "Chennai-Bengaluru", "Bengaluru-Mumbai", "Mumbai-Delhi", "Delhi-Hyderabad",
            "Chennai-Mumbai", "Bengaluru-Delhi", "Mumbai-Goa", "Delhi-Kolkata"
        };

        LocalDate today = LocalDate.now(IST_ZONE);
        Random random = new Random();

        for (int i = 0; i < 40; i++) {
            String route = routes[i % routes.length];
            String[] cities = route.split("-");
            String source = cities[0];
            String destination = cities[1];

            Bus bus = new Bus();
            bus.setId("BS-" + UUID.randomUUID().toString().substring(0, 8));
            bus.setOperatorName(operators[i % operators.length]);
            bus.setBusNumber(operators[i % operators.length].substring(0, 2).toUpperCase() + (1000 + i));
            bus.setBusType(i % 2 == 0 ? "AC Sleeper" : "AC Seater");
            bus.setSource(source);
            bus.setDestination(destination);
            LocalDate busDate = LocalDate.of(2026, 12, 22);
            bus.setDepartureDateStr(busDate.toString());
            bus.setDepartureTime(LocalDateTime.of(busDate, LocalTime.of(20 + random.nextInt(4), 0)));
            bus.setArrivalTime(LocalDateTime.of(busDate.plusDays(1), LocalTime.of(4 + random.nextInt(4), 0)));
            bus.setDuration("8h 00m");
            bus.setPrice(300.0 + random.nextInt(1500));
            bus.setAvailableSeats(10 + random.nextInt(30));
            bus.setDataSource("SAMPLE_DATA");
            buses.add(bus);
        }

        busRepository.saveAll(buses);
        log.info("Seeded {} buses", buses.size());
    }

    private void seedCabs() {
        if (cabRepository.count() > 0) return;

        List<Cab> cabs = new ArrayList<>();
        String[] categories = {"Sedan", "SUV", "Hatchback", "Premium"};
        String[] cities = {"Chennai", "Bengaluru", "Mumbai", "Delhi", "Hyderabad"};

        LocalDate today = LocalDate.now(IST_ZONE);
        Random random = new Random();

        for (int i = 0; i < 30; i++) {
            String city = cities[i % cities.length];
            Cab cab = new Cab();
            cab.setId("CB-" + UUID.randomUUID().toString().substring(0, 8));
            cab.setProviderName(categories[i % categories.length] + " Cab Services");
            cab.setVehicleNumber("TN-" + String.format("%02d", random.nextInt(99)) + "-AB-" + String.format("%04d", random.nextInt(9999)));
            cab.setVehicleType(categories[i % categories.length]);
            cab.setDriverName("Driver " + (i + 1));
            cab.setDriverPhone("+91" + String.format("%010d", 8000000000L + random.nextInt(1000000000)));
            cab.setSource(city);
            cab.setDestination(cities[(i + 1) % cities.length]);
            cab.setAvailableDate("2026-12-22");
            cab.setPickupTime(String.format("%02d:00", 8 + random.nextInt(12)));
            cab.setDistanceKm(10.0 + random.nextInt(50));
            cab.setEstimatedDurationMinutes(30 + random.nextInt(90));
            cab.setPrice(500.0 + random.nextInt(2000));
            cab.setBaseFare(200.0);
            cab.setPerKmRate(12.0);
            cab.setAvailableSeats(categories[i % categories.length].equals("SUV") ? 6 : 4);
            cab.setActive(true);
            cab.setDataSource("SAMPLE_DATA");
            cabs.add(cab);
        }

        cabRepository.saveAll(cabs);
        log.info("Seeded {} cabs", cabs.size());
    }

    private void seedHotels() {
        if (hotelRepository.count() > 0) return;

        List<Hotel> hotels = new ArrayList<>();
        String[] hotelNames = {
            "Grand Palace", "Royal Inn", "Luxury Suites", "Comfort Stay", "Budget Express"
        };
        String[] cities = {"Chennai", "Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Goa"};

        Random random = new Random();

        for (int i = 0; i < 25; i++) {
            String city = cities[i % cities.length];
            Hotel hotel = new Hotel();
            hotel.setId("HT-" + UUID.randomUUID().toString().substring(0, 8));
            hotel.setHotelName(hotelNames[i % hotelNames.length] + " " + city);
            hotel.setLocation(city);
            hotel.setAddress(city + " City Center, Main Road");
            hotel.setPricePerNight(1500.0 + random.nextInt(8500));
            hotel.setRating(3.0 + random.nextInt(3));
            hotel.setAvailableRooms(5 + random.nextInt(20));
            hotel.setAmenities("WiFi, AC, Room Service, Parking");
            hotel.setDataSource("SAMPLE_DATA");
            hotels.add(hotel);
        }

        hotelRepository.saveAll(hotels);
        log.info("Seeded {} hotels", hotels.size());
    }

    private void seedRestaurants() {
        if (restaurantRepository.count() > 0) return;

        List<Restaurant> restaurants = new ArrayList<>();
        String[] cuisines = {"Indian", "Chinese", "Italian", "Continental", "South Indian"};
        String[] cities = {"Chennai", "Bengaluru", "Mumbai", "Delhi", "Hyderabad"};

        Random random = new Random();

        for (int i = 0; i < 20; i++) {
            String city = cities[i % cities.length];
            Restaurant restaurant = new Restaurant();
            restaurant.setId("RS-" + UUID.randomUUID().toString().substring(0, 8));
            restaurant.setRestaurantName(cuisines[i % cuisines.length] + " Kitchen " + city);
            restaurant.setCity(city);
            restaurant.setAddress(city + " Food Street, Sector " + (i + 1));
            restaurant.setCuisine(cuisines[i % cuisines.length]);
            restaurant.setPriceRangeMin(200.0 + random.nextInt(500));
            restaurant.setPriceRangeMax(1000.0 + random.nextInt(1500));
            restaurant.setSampleRating(3.0 + random.nextInt(2));
            restaurant.setMaxGuests(2 + random.nextInt(8));
            restaurant.setAvailableTimeSlots(Arrays.asList("12:00", "13:00", "19:00", "20:00", "21:00"));
            restaurant.setTableNumbers(Arrays.asList("T1", "T2", "T3", "T4", "T5"));
            restaurant.setDataSource("SAMPLE_DATA");
            restaurants.add(restaurant);
        }

        restaurantRepository.saveAll(restaurants);
        log.info("Seeded {} restaurants", restaurants.size());
    }
}
