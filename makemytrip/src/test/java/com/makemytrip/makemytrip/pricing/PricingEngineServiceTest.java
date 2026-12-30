package com.makemytrip.makemytrip.pricing;

import com.makemytrip.makemytrip.config.DemoPricingProperties;
import com.makemytrip.makemytrip.exception.ResourceNotFoundException;
import com.makemytrip.makemytrip.models.Bus;
import com.makemytrip.makemytrip.models.Cab;
import com.makemytrip.makemytrip.models.Flight;
import com.makemytrip.makemytrip.models.Hotel;
import com.makemytrip.makemytrip.models.Restaurant;
import com.makemytrip.makemytrip.models.Train;
import com.makemytrip.makemytrip.pricing.dto.BusQuoteRequest;
import com.makemytrip.makemytrip.pricing.dto.CabQuoteRequest;
import com.makemytrip.makemytrip.pricing.dto.FlightQuoteRequest;
import com.makemytrip.makemytrip.pricing.dto.HotelQuoteRequest;
import com.makemytrip.makemytrip.pricing.dto.PricingQuoteResponse;
import com.makemytrip.makemytrip.pricing.dto.RestaurantQuoteRequest;
import com.makemytrip.makemytrip.pricing.dto.TrainQuoteRequest;
import com.makemytrip.makemytrip.pricing.service.PricingEngineService;
import com.makemytrip.makemytrip.repositories.BusRepository;
import com.makemytrip.makemytrip.repositories.CabRepository;
import com.makemytrip.makemytrip.repositories.FlightRepository;
import com.makemytrip.makemytrip.repositories.HotelRepository;
import com.makemytrip.makemytrip.repositories.PricingConfigurationRepository;
import com.makemytrip.makemytrip.repositories.RestaurantRepository;
import com.makemytrip.makemytrip.repositories.TrainRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class PricingEngineServiceTest {

    private static final String ID_FLIGHT = "507f1f77bcf86cd799439011";
    private static final String ID_TRAIN = "507f1f77bcf86cd799439012";
    private static final String ID_BUS = "507f1f77bcf86cd799439013";
    private static final String ID_CAB = "507f1f77bcf86cd799439014";
    private static final String ID_HOTEL = "507f1f77bcf86cd799439015";
    private static final String ID_RESTAURANT = "507f1f77bcf86cd799439016";

    private FlightRepository flightRepository;
    private TrainRepository trainRepository;
    private BusRepository busRepository;
    private CabRepository cabRepository;
    private HotelRepository hotelRepository;
    private RestaurantRepository restaurantRepository;
    private PricingConfigurationRepository pricingConfigRepository;
    private DemoPricingProperties properties;
    private PricingEngineService pricingEngineService;

    @BeforeEach
    void setUp() {
        flightRepository = mock(FlightRepository.class);
        trainRepository = mock(TrainRepository.class);
        busRepository = mock(BusRepository.class);
        cabRepository = mock(CabRepository.class);
        hotelRepository = mock(HotelRepository.class);
        restaurantRepository = mock(RestaurantRepository.class);
        pricingConfigRepository = mock(PricingConfigurationRepository.class);
        properties = new DemoPricingProperties();
        pricingEngineService = new PricingEngineService(
                flightRepository,
                trainRepository,
                busRepository,
                cabRepository,
                hotelRepository,
                restaurantRepository,
                pricingConfigRepository,
                properties
        );
    }

    @Test
    void flightQuoteCalculatesMultiplePassengersAndIgnoresTamperedTotal() {
        Flight flight = new Flight();
        flight.setId(ID_FLIGHT);
        flight.setAirline("SkyLuxe Jet");
        flight.setFlightNo("6E 309");
        flight.setFrom("Mumbai");
        flight.setTo("Goa");
        flight.setCabinClass("Economy");
        flight.setPrice(4000.00);
        flight.setAvailableSeats(10);
        when(flightRepository.findById(ID_FLIGHT)).thenReturn(Optional.of(flight));

        PricingQuoteResponse quote = pricingEngineService.quoteFlight(new FlightQuoteRequest(
                ID_FLIGHT,
                2,
                1,
                1,
                null,
                "Economy",
                List.of("INCLUDED_BAGGAGE"),
                new BigDecimal("1.00")
        ));

        // 4 passengers * 4000 = 16000.00; 5% tax = 800.00; fixed fee = 150.00 -> 16950.00
        assertEquals("INR", quote.currency());
        assertEquals(new BigDecimal("16000.00"), quote.baseAmount());
        assertEquals(new BigDecimal("800.00"), quote.taxesTotal());
        assertEquals(new BigDecimal("150.00"), quote.chargesTotal());
        assertEquals(new BigDecimal("0.00"), quote.extrasTotal());
        assertEquals(new BigDecimal("16950.00"), quote.finalAmount());
        assertEquals(3, quote.passengerBreakdown().size());
        assertEquals("SAMPLE / DEMO", quote.demoBadge());
    }

    @Test
    void persistedPricingOverridesDefaultsAndUsesPropertyDefaultsForOmittedFields() {
        Flight flight = new Flight();
        flight.setId(ID_FLIGHT);
        flight.setAirline("SkyLuxe Jet");
        flight.setFlightNo("6E 309");
        flight.setFrom("Mumbai");
        flight.setTo("Goa");
        flight.setCabinClass("Economy");
        flight.setPrice(4000.00);
        flight.setAvailableSeats(10);
        when(flightRepository.findById(ID_FLIGHT)).thenReturn(Optional.of(flight));

        com.makemytrip.makemytrip.models.PricingConfiguration config =
                new com.makemytrip.makemytrip.models.PricingConfiguration();
        config.setServiceType("FLIGHT");
        config.setTaxPercentage(new BigDecimal("8.00"));
        config.setTaxCode(null);
        config.setTaxLabel(null);
        config.setFixedCharge(null);
        when(pricingConfigRepository.findByServiceTypeIgnoreCaseAndActiveTrueOrderByEffectiveFromDesc("flight"))
                .thenReturn(List.of(config));

        PricingQuoteResponse quote = pricingEngineService.quoteFlight(new FlightQuoteRequest(
                ID_FLIGHT, 1, 0, 0, 1, "Economy", List.of(), null
        ));

        assertEquals(new BigDecimal("320.00"), quote.taxesTotal());
        assertEquals(new BigDecimal("150.00"), quote.chargesTotal());
        assertTrue(quote.chargeBreakdown().stream().anyMatch(item -> "DEMO_FLIGHT_SAMPLE_TAX".equals(item.code())));
    }

    @Test
    void flightRejectsUnsupportedClassAndExcessPassengers() {
        Flight flight = new Flight();
        flight.setId(ID_FLIGHT);
        flight.setAirline("SkyLuxe Jet");
        flight.setFlightNo("6E 309");
        flight.setCabinClass("Economy");
        flight.setPrice(3000);
        flight.setAvailableSeats(2);
        when(flightRepository.findById(ID_FLIGHT)).thenReturn(Optional.of(flight));

        assertThrows(IllegalArgumentException.class, () -> pricingEngineService.quoteFlight(
                new FlightQuoteRequest(ID_FLIGHT, 1, 0, 0, 1, "Business", null, null)
        ));
        assertThrows(IllegalArgumentException.class, () -> pricingEngineService.quoteFlight(
                new FlightQuoteRequest(ID_FLIGHT, 3, 0, 0, 3, "Economy", null, null)
        ));
        assertThrows(IllegalArgumentException.class, () -> pricingEngineService.quoteFlight(
                new FlightQuoteRequest(ID_FLIGHT, 1, 0, 0, 1, "Economy", List.of("PAID_LOUNGE"), null)
        ));
    }

    @Test
    void trainQuoteMatchesDatabaseClassAndAppliesFixedCharge() {
        Train train = new Train();
        train.setId(ID_TRAIN);
        train.setTrainNumber("20901");
        train.setTrainName("Vande Bharat Coastal");
        train.setSource("Mumbai");
        train.setDestination("Goa");
        train.setTrainClass("CC");
        train.setPrice(1640.00);
        train.setAvailableSeats(20);
        when(trainRepository.findById(ID_TRAIN)).thenReturn(Optional.of(train));

        PricingQuoteResponse quote = pricingEngineService.quoteTrain(
                new TrainQuoteRequest(ID_TRAIN, "CC", 3, new BigDecimal("50.00"))
        );

        // 3 * 1640 = 4920.00; 0% tax = 0.00; fixed fee = 40.00 -> 4960.00
        assertEquals(new BigDecimal("4920.00"), quote.baseAmount());
        assertEquals(new BigDecimal("0.00"), quote.taxesTotal());
        assertEquals(new BigDecimal("40.00"), quote.chargesTotal());
        assertEquals(new BigDecimal("4960.00"), quote.finalAmount());

        assertThrows(IllegalArgumentException.class, () -> pricingEngineService.quoteTrain(
                new TrainQuoteRequest(ID_TRAIN, "1A", 1, null)
        ));
    }

    @Test
    void busQuoteSupportsMultipleSeatsAndRejectsInventoryOverflow() {
        Bus bus = new Bus();
        bus.setId(ID_BUS);
        bus.setOperatorName("Konkan Night Cruiser");
        bus.setBusType("AC Sleeper Suite");
        bus.setSource("Mumbai");
        bus.setDestination("Goa");
        bus.setPrice(1450.00);
        bus.setAvailableSeats(4);
        when(busRepository.findById(ID_BUS)).thenReturn(Optional.of(bus));

        PricingQuoteResponse quote = pricingEngineService.quoteBus(new BusQuoteRequest(
                ID_BUS,
                3,
                List.of("L1", "L3", "U2"),
                "AC Sleeper Suite",
                null
        ));

        // 3 * 1450 = 4350.00; 5% tax = 217.50; fixed fee = 25.00 -> 4592.50
        assertEquals(new BigDecimal("4350.00"), quote.baseAmount());
        assertEquals(new BigDecimal("217.50"), quote.taxesTotal());
        assertEquals(new BigDecimal("25.00"), quote.chargesTotal());
        assertEquals(new BigDecimal("4592.50"), quote.finalAmount());

        // Exceeds inventory (5 > 4)
        assertThrows(IllegalArgumentException.class, () -> pricingEngineService.quoteBus(
                new BusQuoteRequest(ID_BUS, 5, null, null, null)
        ));
        // Duplicate seats rejected
        assertThrows(IllegalArgumentException.class, () -> pricingEngineService.quoteBus(
                new BusQuoteRequest(ID_BUS, 2, List.of("L1", "L1"), null, null)
        ));
    }

    @Test
    void cabQuoteComputesDistanceFareWithoutMultiplyingByPassengers() {
        Cab cab = new Cab();
        cab.setId(ID_CAB);
        cab.setProviderName("Coastal Demo Cabs");
        cab.setSource("Mumbai");
        cab.setDestination("Pune");
        cab.setCategory("Sedan");
        cab.setVehicleType("Sedan");
        cab.setPrice(500.00);
        cab.setDistanceKm(150.0);
        cab.setPerKmRate(14.00);
        cab.setWaitingChargePerHour(180.00);
        cab.setAvailableSeats(4);
        cab.setActive(true);
        when(cabRepository.findById(ID_CAB)).thenReturn(Optional.of(cab));

        PricingQuoteResponse quote3Pax = pricingEngineService.quoteCab(new CabQuoteRequest(
                ID_CAB, "Mumbai", "Pune", "Sedan", 3, 30, null, null
        ));
        PricingQuoteResponse quote1Pax = pricingEngineService.quoteCab(new CabQuoteRequest(
                ID_CAB, "Mumbai", "Pune", "Sedan", 1, 30, null, null
        ));

        // Base 500 + Distance (150 * 14 = 2100) + Waiting (30m @ 180/hr = 90) = 2690.00
        // 5% tax = 134.50 + 30.00 dispatch fee = 2854.50
        assertEquals(new BigDecimal("500.00"), quote3Pax.baseAmount());
        assertEquals(new BigDecimal("2100.00"), quote3Pax.distanceAmount());
        assertEquals(new BigDecimal("90.00"), quote3Pax.extrasTotal());
        assertEquals(new BigDecimal("134.50"), quote3Pax.taxesTotal());
        assertEquals(new BigDecimal("30.00"), quote3Pax.chargesTotal());
        assertEquals(new BigDecimal("2854.50"), quote3Pax.finalAmount());
        assertEquals(quote1Pax.finalAmount(), quote3Pax.finalAmount());
    }

    @Test
    void cabWithoutDistanceMarksEstimateAndDoesNotFabricateDistance() {
        Cab cab = new Cab();
        cab.setId(ID_CAB);
        cab.setProviderName("Coastal Demo Cabs");
        cab.setSource("Mumbai");
        cab.setDestination("Goa");
        cab.setCategory("Sedan");
        cab.setVehicleType("Sedan");
        cab.setPrice(6200.00);
        cab.setDistanceKm(null);
        cab.setAvailableSeats(4);
        cab.setActive(true);
        when(cabRepository.findById(ID_CAB)).thenReturn(Optional.of(cab));

        PricingQuoteResponse quote = pricingEngineService.quoteCab(new CabQuoteRequest(
                ID_CAB, "Mumbai", "Goa", "Sedan", 2, 0, null, null
        ));

        assertTrue(quote.estimate());
        assertEquals("SAMPLE_DEMO_ESTIMATE_NO_DISTANCE", quote.pricingStatus());
        assertNull(quote.details().get("estimatedDistanceKm"));
        assertEquals(new BigDecimal("0.00"), quote.distanceAmount());
        // 6200 + 5% (310) + 30 = 6540.00
        assertEquals(new BigDecimal("6540.00"), quote.finalAmount());
    }

    @Test
    void cabQuoteUsesRouteProviderDistanceWhenSupplied() {
        Cab cab = new Cab();
        cab.setId(ID_CAB);
        cab.setProviderName("Coastal Demo Cabs");
        cab.setSource("Mumbai");
        cab.setDestination("Goa");
        cab.setCategory("Sedan");
        cab.setVehicleType("Sedan");
        cab.setPrice(500.00);
        cab.setDistanceKm(null); // no stored sample distance
        cab.setPerKmRate(14.00);
        cab.setAvailableSeats(4);
        cab.setActive(true);
        when(cabRepository.findById(ID_CAB)).thenReturn(Optional.of(cab));

        // Route provider measured 480 km -> distance charge = 480 * 14 = 6720
        PricingQuoteResponse quote = pricingEngineService.quoteCab(new CabQuoteRequest(
                ID_CAB, "Mumbai", "Goa", "Sedan", 2, 0, null,
                new BigDecimal("480.5")
        ));

        assertEquals("SAMPLE_DEMO_ESTIMATE", quote.pricingStatus());
        assertEquals(new BigDecimal("6727.00"), quote.distanceAmount()); // 480.5 * 14 = 6727
        assertEquals("ROUTE_PROVIDER", quote.details().get("distanceSource"));
        assertEquals(480.5, (Double) quote.details().get("estimatedDistanceKm"), 0.001);
    }

    @Test
    void cabQuoteWithoutRouteDistanceKeepsNoDistanceEstimate() {
        Cab cab = new Cab();
        cab.setId(ID_CAB);
        cab.setProviderName("Coastal Demo Cabs");
        cab.setSource("Mumbai");
        cab.setDestination("Goa");
        cab.setCategory("Sedan");
        cab.setVehicleType("Sedan");
        cab.setPrice(6200.00);
        cab.setDistanceKm(null);
        cab.setAvailableSeats(4);
        cab.setActive(true);
        when(cabRepository.findById(ID_CAB)).thenReturn(Optional.of(cab));

        PricingQuoteResponse quote = pricingEngineService.quoteCab(new CabQuoteRequest(
                ID_CAB, "Mumbai", "Goa", "Sedan", 2, 0, null, null
        ));

        assertEquals("SAMPLE_DEMO_ESTIMATE_NO_DISTANCE", quote.pricingStatus());
        assertNull(quote.details().get("distanceSource"));
    }

    @Test
    void hotelQuoteCalculatesNightsRoomsAndValidatesRoomTypeAndDates() {
        Hotel hotel = new Hotel();
        hotel.setId(ID_HOTEL);
        hotel.setHotelName("Taj Aravalli Lake Pavilion");
        hotel.setLocation("Udaipur");
        hotel.setPricePerNight(8000.00);
        hotel.setAvailableRooms(5);
        hotel.setMaxGuests(3);

        Hotel.RoomTypeOption suite = new Hotel.RoomTypeOption();
        suite.setRoomType("Lake View Suite");
        suite.setPricePerNight(12000.00);
        suite.setAvailableRooms(3);
        suite.setMaxGuests(3);
        hotel.setRoomTypes(List.of(suite));

        Hotel.ExtraOption breakfast = new Hotel.ExtraOption();
        breakfast.setCode("BREAKFAST");
        breakfast.setLabel("Sample Breakfast");
        breakfast.setPrice(500.00);
        breakfast.setPerNight(true);
        hotel.setSupportedExtras(List.of(breakfast));

        when(hotelRepository.findById(ID_HOTEL)).thenReturn(Optional.of(hotel));

        LocalDate checkIn = LocalDate.now().plusDays(3);
        LocalDate checkOut = checkIn.plusDays(2);

        PricingQuoteResponse quote = pricingEngineService.quoteHotel(new HotelQuoteRequest(
                ID_HOTEL,
                "Lake View Suite",
                checkIn.toString(),
                checkOut.toString(),
                2,
                3,
                1,
                List.of("BREAKFAST"),
                new BigDecimal("99.00")
        ));

        // Base = 12000 * 2 nights * 2 rooms = 48000.00
        // Extras = 500 * 2 nights * 2 rooms = 2000.00
        // Taxable = 50000.00 -> 10% tax = 5000.00 + fixed 100.00 -> 55100.00
        assertEquals(new BigDecimal("48000.00"), quote.baseAmount());
        assertEquals(new BigDecimal("2000.00"), quote.extrasTotal());
        assertEquals(new BigDecimal("5000.00"), quote.taxesTotal());
        assertEquals(new BigDecimal("100.00"), quote.chargesTotal());
        assertEquals(new BigDecimal("55100.00"), quote.finalAmount());

        // Room type not belonging to hotel rejected
        assertThrows(IllegalArgumentException.class, () -> pricingEngineService.quoteHotel(new HotelQuoteRequest(
                ID_HOTEL, "Presidential Villa", checkIn.toString(), checkOut.toString(), 1, 2, 0, null, null
        )));
        // Invalid date range rejected
        assertThrows(IllegalArgumentException.class, () -> pricingEngineService.quoteHotel(new HotelQuoteRequest(
                ID_HOTEL, "Lake View Suite", checkOut.toString(), checkIn.toString(), 1, 2, 0, null, null
        )));
        // Rooms exceeding available inventory rejected
        assertThrows(IllegalArgumentException.class, () -> pricingEngineService.quoteHotel(new HotelQuoteRequest(
                ID_HOTEL, "Lake View Suite", checkIn.toString(), checkOut.toString(), 4, 2, 0, null, null
        )));
    }

    @Test
    void restaurantQuoteDoesNotInventFoodBillUnlessConfiguredInDb() {
        Restaurant restaurant = new Restaurant();
        restaurant.setId(ID_RESTAURANT);
        restaurant.setName("Salt & Kokum Kitchen");
        restaurant.setLocation("Goa");
        restaurant.setCuisine("Coastal Goan");
        restaurant.setGuestCapacity(10);
        restaurant.setActive(true);
        when(restaurantRepository.findById(ID_RESTAURANT)).thenReturn(Optional.of(restaurant));

        PricingQuoteResponse quote = pricingEngineService.quoteRestaurant(new RestaurantQuoteRequest(
                ID_RESTAURANT,
                LocalDate.now().plusDays(1).toString(),
                "19:30",
                4,
                new BigDecimal("2000.00")
        ));

        assertFalse(quote.chargeApplicable());
        assertNull(quote.baseAmount());
        assertNull(quote.finalAmount());
        assertEquals("RESERVATION_ONLY_NO_CHARGE", quote.pricingStatus());

        // Capacity overflow rejected
        assertThrows(IllegalArgumentException.class, () -> pricingEngineService.quoteRestaurant(
                new RestaurantQuoteRequest(ID_RESTAURANT, LocalDate.now().plusDays(1).toString(), "19:30", 12, null)
        ));
    }

    @Test
    void currencyRoundingUsesHalfUpToTwoDecimalsAndRejectsNegativeDbPrice() {
        Flight flight = new Flight();
        flight.setId(ID_FLIGHT);
        flight.setAirline("Test Air");
        flight.setFlightNo("TA 101");
        flight.setCabinClass("Economy");
        flight.setPrice(333.33);
        flight.setAvailableSeats(5);
        when(flightRepository.findById(ID_FLIGHT)).thenReturn(Optional.of(flight));

        // Base = 333.33; 5% = 16.6665 -> 16.67 (HALF_UP); fixed = 150.00 -> 500.00
        PricingQuoteResponse quote = pricingEngineService.quoteFlight(
                new FlightQuoteRequest(ID_FLIGHT, 1, 0, 0, 1, "Economy", null, null)
        );
        assertEquals(new BigDecimal("333.33"), quote.baseAmount());
        assertEquals(new BigDecimal("16.67"), quote.taxesTotal());
        assertEquals(new BigDecimal("500.00"), quote.finalAmount());

        // Negative DB price rejected
        flight.setPrice(-100);
        assertThrows(IllegalArgumentException.class, () -> pricingEngineService.quoteFlight(
                new FlightQuoteRequest(ID_FLIGHT, 1, 0, 0, 1, "Economy", null, null)
        ));

        // Missing ID returns ResourceNotFoundException
        String missingId = "507f1f77bcf86cd799439099";
        when(flightRepository.findById(missingId)).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> pricingEngineService.quoteFlight(
                new FlightQuoteRequest(missingId, 1, 0, 0, 1, "Economy", null, null)
        ));
        assertNotNull(pricingEngineService.getConfigSummary());
    }
}
