package com.makemytrip.makemytrip.pricing;

import com.makemytrip.makemytrip.config.DemoPricingProperties;
import com.makemytrip.makemytrip.exception.GlobalExceptionHandler;
import com.makemytrip.makemytrip.models.Bus;
import com.makemytrip.makemytrip.models.Cab;
import com.makemytrip.makemytrip.models.Flight;
import com.makemytrip.makemytrip.models.Hotel;
import com.makemytrip.makemytrip.models.Restaurant;
import com.makemytrip.makemytrip.models.Train;
import com.makemytrip.makemytrip.pricing.controller.PricingController;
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
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDate;
import java.util.Optional;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class PricingControllerTest {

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
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        flightRepository = mock(FlightRepository.class);
        trainRepository = mock(TrainRepository.class);
        busRepository = mock(BusRepository.class);
        cabRepository = mock(CabRepository.class);
        hotelRepository = mock(HotelRepository.class);
        restaurantRepository = mock(RestaurantRepository.class);
        PricingConfigurationRepository pricingConfigRepository = mock(PricingConfigurationRepository.class);

        PricingEngineService service = new PricingEngineService(
                flightRepository,
                trainRepository,
                busRepository,
                cabRepository,
                hotelRepository,
                restaurantRepository,
                pricingConfigRepository,
                new DemoPricingProperties()
        );
        PricingController controller = new PricingController(service);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void configEndpointReturnsAuthoritativeDemoRules() throws Exception {
        mockMvc.perform(get("/api/pricing/config"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.currency").value("INR"))
                .andExpect(jsonPath("$.services.flight.percentageRate").value(5.0))
                .andExpect(jsonPath("$.services.hotel.percentageRate").value(10.0));
    }

    @Test
    void flightQuoteEndpointReturnsBreakdownAndIgnoresTamperedTotal() throws Exception {
        Flight flight = new Flight();
        flight.setId(ID_FLIGHT);
        flight.setAirline("SkyLuxe Jet");
        flight.setFlightNo("6E 309");
        flight.setFrom("Mumbai");
        flight.setTo("Goa");
        flight.setCabinClass("Economy");
        flight.setPrice(2000);
        flight.setAvailableSeats(8);
        when(flightRepository.findById(ID_FLIGHT)).thenReturn(Optional.of(flight));

        mockMvc.perform(post("/api/pricing/flights/quote")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"flightId\":\"" + ID_FLIGHT + "\",\"adults\":2,\"children\":0,\"infants\":0,\"clientSubmittedTotal\":1}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.serviceType").value("FLIGHT"))
                .andExpect(jsonPath("$.currency").value("INR"))
                .andExpect(jsonPath("$.baseAmount").value(4000.0))
                .andExpect(jsonPath("$.taxesTotal").value(200.0))
                .andExpect(jsonPath("$.chargesTotal").value(150.0))
                .andExpect(jsonPath("$.finalAmount").value(4350.0))
                .andExpect(jsonPath("$.demoBadge").value("SAMPLE / DEMO"));
    }

    @Test
    void trainBusCabHotelRestaurantEndpointsReturnExpectedPayloads() throws Exception {
        Train train = new Train();
        train.setId(ID_TRAIN);
        train.setTrainNumber("20901");
        train.setTrainName("Vande Bharat");
        train.setTrainClass("CC");
        train.setPrice(1000);
        train.setAvailableSeats(10);
        when(trainRepository.findById(ID_TRAIN)).thenReturn(Optional.of(train));

        mockMvc.perform(post("/api/pricing/trains/quote")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"trainId\":\"" + ID_TRAIN + "\",\"travelClass\":\"CC\",\"passengerCount\":2}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.serviceType").value("TRAIN"))
                .andExpect(jsonPath("$.finalAmount").value(2040.0));

        Bus bus = new Bus();
        bus.setId(ID_BUS);
        bus.setOperatorName("Konkan Express");
        bus.setBusType("AC Sleeper");
        bus.setPrice(1000);
        bus.setAvailableSeats(5);
        when(busRepository.findById(ID_BUS)).thenReturn(Optional.of(bus));

        mockMvc.perform(post("/api/pricing/buses/quote")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"busId\":\"" + ID_BUS + "\",\"seatCount\":2,\"selectedSeats\":[\"L1\",\"L2\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.serviceType").value("BUS"))
                .andExpect(jsonPath("$.finalAmount").value(2125.0));

        Cab cab = new Cab();
        cab.setId(ID_CAB);
        cab.setProviderName("Coastal Cabs");
        cab.setSource("Mumbai");
        cab.setDestination("Pune");
        cab.setCategory("Sedan");
        cab.setVehicleType("Sedan");
        cab.setPrice(500);
        cab.setDistanceKm(100.0);
        cab.setPerKmRate(15.0);
        cab.setAvailableSeats(4);
        cab.setActive(true);
        when(cabRepository.findById(ID_CAB)).thenReturn(Optional.of(cab));

        mockMvc.perform(post("/api/pricing/cabs/quote")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"cabId\":\"" + ID_CAB + "\",\"pickupLocation\":\"Mumbai\",\"dropLocation\":\"Pune\",\"passengers\":3}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.serviceType").value("CAB"))
                .andExpect(jsonPath("$.distanceAmount").value(1500.0))
                .andExpect(jsonPath("$.finalAmount").value(2130.0));

        Hotel hotel = new Hotel();
        hotel.setId(ID_HOTEL);
        hotel.setHotelName("Ashore Stay");
        hotel.setPricePerNight(2000);
        hotel.setAvailableRooms(5);
        hotel.setMaxGuests(2);
        when(hotelRepository.findById(ID_HOTEL)).thenReturn(Optional.of(hotel));

        String checkIn = LocalDate.now().plusDays(2).toString();
        String checkOut = LocalDate.now().plusDays(4).toString();
        mockMvc.perform(post("/api/pricing/hotels/quote")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"hotelId\":\"" + ID_HOTEL + "\",\"checkInDate\":\"" + checkIn + "\",\"checkOutDate\":\"" + checkOut + "\",\"rooms\":1,\"adults\":2,\"children\":0}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.serviceType").value("HOTEL"))
                .andExpect(jsonPath("$.baseAmount").value(4000.0))
                .andExpect(jsonPath("$.finalAmount").value(4500.0));

        Restaurant restaurant = new Restaurant();
        restaurant.setId(ID_RESTAURANT);
        restaurant.setName("Salt Kitchen");
        restaurant.setGuestCapacity(10);
        restaurant.setActive(true);
        when(restaurantRepository.findById(ID_RESTAURANT)).thenReturn(Optional.of(restaurant));

        mockMvc.perform(post("/api/pricing/restaurants/quote")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"restaurantId\":\"" + ID_RESTAURANT + "\",\"reservationDate\":\"" + checkIn + "\",\"reservationTime\":\"19:30\",\"guests\":4}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.serviceType").value("RESTAURANT"))
                .andExpect(jsonPath("$.chargeApplicable").value(false))
                .andExpect(jsonPath("$.finalAmount").doesNotExist());
    }

    @Test
    void invalidRequestReturns400AndMissingServiceReturns404() throws Exception {
        String missingId = "507f1f77bcf86cd799439099";
        when(hotelRepository.findById(missingId)).thenReturn(Optional.empty());

        mockMvc.perform(post("/api/pricing/hotels/quote")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"hotelId\":\"" + missingId + "\",\"checkInDate\":\"2027-01-10\",\"checkOutDate\":\"2027-01-12\",\"rooms\":1}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").exists());

        mockMvc.perform(post("/api/pricing/hotels/quote")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"hotelId\":\"" + missingId + "\",\"checkInDate\":\"2027-01-10\",\"checkOutDate\":\"2027-01-12\",\"rooms\":0}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Validation failed"));
    }
}
