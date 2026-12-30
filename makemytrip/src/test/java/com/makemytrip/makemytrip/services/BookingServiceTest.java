package com.makemytrip.makemytrip.services;

import com.makemytrip.makemytrip.config.DemoPricingProperties;
import com.makemytrip.makemytrip.exception.ResourceNotFoundException;
import com.makemytrip.makemytrip.models.Booking;
import com.makemytrip.makemytrip.models.Flight;
import com.makemytrip.makemytrip.models.Hotel;
import com.makemytrip.makemytrip.pricing.service.PricingEngineService;
import com.makemytrip.makemytrip.repositories.BookingRepository;
import com.makemytrip.makemytrip.repositories.BusRepository;
import com.makemytrip.makemytrip.repositories.CabRepository;
import com.makemytrip.makemytrip.repositories.FlightRepository;
import com.makemytrip.makemytrip.repositories.HotelRepository;
import com.makemytrip.makemytrip.repositories.PricingConfigurationRepository;
import com.makemytrip.makemytrip.repositories.RestaurantRepository;
import com.makemytrip.makemytrip.repositories.TrainRepository;
import com.makemytrip.makemytrip.services.TicketService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class BookingServiceTest {

    private BookingRepository bookingRepository;
    private FlightRepository flightRepository;
    private HotelRepository hotelRepository;
    private TrainRepository trainRepository;
    private BusRepository busRepository;
    private CabRepository cabRepository;
    private RestaurantRepository restaurantRepository;
    private PricingConfigurationRepository pricingConfigRepository;
    private NotificationService notificationService;
    private TrainTicketService trainTicketService;
    private PricingEngineService pricingEngineService;
    private TicketService ticketService;
    private BookingService bookingService;

    @BeforeEach
    void setUp() {
        bookingRepository = mock(BookingRepository.class);
        flightRepository = mock(FlightRepository.class);
        hotelRepository = mock(HotelRepository.class);
        trainRepository = mock(TrainRepository.class);
        busRepository = mock(BusRepository.class);
        cabRepository = mock(CabRepository.class);
        restaurantRepository = mock(RestaurantRepository.class);
        pricingConfigRepository = mock(PricingConfigurationRepository.class);
        notificationService = mock(NotificationService.class);
        trainTicketService = mock(TrainTicketService.class);
        ticketService = mock(TicketService.class);
        pricingEngineService = new PricingEngineService(
                flightRepository,
                trainRepository,
                busRepository,
                cabRepository,
                hotelRepository,
                restaurantRepository,
                pricingConfigRepository,
                new DemoPricingProperties()
        );
        when(bookingRepository.save(any(Booking.class))).thenAnswer(invocation -> invocation.getArgument(0));
        bookingService = new BookingService(
                bookingRepository,
                flightRepository,
                hotelRepository,
                trainRepository,
                busRepository,
                cabRepository,
                notificationService,
                trainTicketService,
                pricingEngineService,
                new DemoPricingProperties(),
                ticketService
        );
    }

    @Test
    void flightRequestUsesStoredFareAndDemoChargesInsteadOfClientPrice() {
        Flight flight = new Flight();
        flight.setId("507f1f77bcf86cd799439011");
        flight.setFrom("Mumbai");
        flight.setTo("Goa");
        flight.setAirline("Example Air");
        flight.setFlightNo("EX101");
        flight.setPrice(2500);
        flight.setAvailableSeats(10);
        when(flightRepository.findById(flight.getId())).thenReturn(Optional.of(flight));

        Booking request = booking("FLIGHT", flight.getId());
        request.setPassengers(2);
        request.setPrice(0.01);
        request.setStatus("CONFIRMED");

        Booking saved = bookingService.createBooking(request, "user-123");

        // Base 5000 + 5% DEMO air tax (250) + DEMO convenience fee (150) = 5400.00
        assertEquals(5000.0, saved.getBaseAmount(), 0.001);
        assertEquals(250.0, saved.getTaxAmount(), 0.001);
        assertEquals(150.0, saved.getChargesAmount(), 0.001);
        assertEquals(5400.0, saved.getPrice(), 0.001);
        assertEquals("REQUESTED", saved.getStatus());
        assertEquals("user-123", saved.getUserId());
        verify(bookingRepository).save(request);
    }

    @Test
    void hotelRequestMultipliesStoredNightlyRateByStayLengthAndAppliesDemoHospitalityCharges() {
        Hotel hotel = new Hotel();
        hotel.setId("507f1f77bcf86cd799439012");
        hotel.setHotelName("Example Stay");
        hotel.setLocation("Goa");
        hotel.setPricePerNight(1200);
        hotel.setAvailableRooms(5);
        hotel.setMaxGuests(2);
        when(hotelRepository.findById(hotel.getId())).thenReturn(Optional.of(hotel));

        LocalDate checkIn = LocalDate.now().plusDays(5);
        Booking request = booking("HOTEL", hotel.getId());
        request.setTravelDate(checkIn.toString());
        request.setCheckOutDate(checkIn.plusDays(3).toString());
        request.setPassengers(2);
        request.setRooms(1);
        request.setPrice(0.01);

        Booking saved = bookingService.createBooking(request, "user-123");

        // Base 3600 + 10% DEMO hospitality tax (360) + DEMO stay service fee (100) = 4060.00
        assertEquals(3600.0, saved.getBaseAmount(), 0.001);
        assertEquals(360.0, saved.getTaxAmount(), 0.001);
        assertEquals(100.0, saved.getChargesAmount(), 0.001);
        assertEquals(4060.0, saved.getPrice(), 0.001);
        verify(bookingRepository).save(request);
    }

    @Test
    void cabRequestIsRejectedWithoutTrustingClientQuote() {
        Booking request = booking("CAB", "client-controlled-id");
        request.setPrice(100);

        assertThrows(ResourceNotFoundException.class, () -> bookingService.createBooking(request, "user-123"));
        verify(cabRepository).findById("client-controlled-id");
        verifyNoInteractions(
                bookingRepository,
                flightRepository,
                hotelRepository,
                trainRepository,
                busRepository,
                notificationService,
                trainTicketService
        );
    }

    @Test
    void generatedDemoBusBookingUsesServerRateAndDoesNotRequireCatalogRecord() {
        Booking request = booking("BUS", "demo-bus-thanjavur-to-chennai-01");
        request.setOrigin("Thanjavur");
        request.setDestination("Chennai");
        request.setTitle("Kaveri Travels");
        request.setPassengers(2);
        request.setSelectedSeats(java.util.List.of("1L", "2L"));
        request.setPrice(0.01);

        Booking saved = bookingService.createBooking(request, "user-123");

        assertEquals(960.0, saved.getPrice(), 0.001);
        assertEquals(960.0, saved.getBaseAmount(), 0.001);
        assertEquals("DEMO_ESTIMATE", saved.getPricingStatus());
        assertEquals("DEMO_DATA", saved.getDataSource());
        assertEquals("REQUESTED", saved.getStatus());
        assertEquals(2, saved.getPassengers());
        verifyNoInteractions(flightRepository, hotelRepository, trainRepository, busRepository, cabRepository, restaurantRepository);
    }

    @Test
    void generatedDemoHotelBookingCalculatesNightsAndRoomCountOnServer() {
        LocalDate checkIn = LocalDate.now().plusDays(5);
        Booking request = booking("HOTEL", "demo-hotel-chennai-to-chennai-01");
        request.setTravelDate(checkIn.toString());
        request.setCheckOutDate(checkIn.plusDays(2).toString());
        request.setDestination("Chennai");
        request.setTitle("The Orchid House");
        request.setPassengers(2);
        request.setRooms(2);
        request.setPrice(0.01);

        Booking saved = bookingService.createBooking(request, "user-123");

        assertEquals(7200.0, saved.getPrice(), 0.001);
        assertEquals(7200.0, saved.getBaseAmount(), 0.001);
        assertEquals(2, saved.getRoomsBooked());
        assertEquals("DEMO_ESTIMATE", saved.getPricingStatus());
        verifyNoInteractions(flightRepository, hotelRepository, trainRepository, busRepository, cabRepository, restaurantRepository);
    }

    @Test
    void generatedDemoReferenceOutsideCatalogRangeIsRejected() {
        Booking request = booking("BUS", "demo-bus-thanjavur-to-chennai-31");

        assertThrows(ResourceNotFoundException.class, () -> bookingService.createBooking(request, "user-123"));
        verify(busRepository).findById(request.getReferenceId());
        verifyNoInteractions(bookingRepository, notificationService, trainTicketService);
    }

    private Booking booking(String type, String referenceId) {
        Booking booking = new Booking();
        booking.setBookingType(type);
        booking.setReferenceId(referenceId);
        booking.setDestination("Goa");
        booking.setTravelDate(LocalDate.now().plusDays(2).toString());
        booking.setPassengers(1);
        return booking;
    }
}
