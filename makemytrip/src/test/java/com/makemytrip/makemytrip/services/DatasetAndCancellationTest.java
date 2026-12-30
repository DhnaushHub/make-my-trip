package com.makemytrip.makemytrip.services;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.makemytrip.makemytrip.config.DemoPricingProperties;
import com.makemytrip.makemytrip.exception.BookingConflictException;
import com.makemytrip.makemytrip.models.AuthToken;
import com.makemytrip.makemytrip.models.Booking;
import com.makemytrip.makemytrip.models.CancellationRecord;
import com.makemytrip.makemytrip.models.RefundRecord;
import com.makemytrip.makemytrip.models.User;
import com.makemytrip.makemytrip.pricing.service.PricingEngineService;
import com.makemytrip.makemytrip.repositories.AuthTokenRepository;
import com.makemytrip.makemytrip.repositories.BookingRepository;
import com.makemytrip.makemytrip.repositories.BusRepository;
import com.makemytrip.makemytrip.repositories.CabRepository;
import com.makemytrip.makemytrip.repositories.CancellationRepository;
import com.makemytrip.makemytrip.repositories.FlightRepository;
import com.makemytrip.makemytrip.repositories.HotelRepository;
import com.makemytrip.makemytrip.repositories.RefundRecordRepository;
import com.makemytrip.makemytrip.repositories.RestaurantRepository;
import com.makemytrip.makemytrip.repositories.TrainRepository;
import com.makemytrip.makemytrip.repositories.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.io.InputStream;
import java.util.HashSet;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class DatasetAndCancellationTest {

    @Test
    void indianDestinationsDatasetCoversAllStatesAndTnKeralaDistrictsWithoutDuplicates() throws Exception {
        ObjectMapper mapper = new ObjectMapper();
        try (InputStream is = getClass().getClassLoader().getResourceAsStream("datasets/indian_destinations.json")) {
            assertNotNull(is, "datasets/indian_destinations.json must exist on classpath");
            JsonNode root = mapper.readTree(is);
            assertTrue(root.isArray());
            assertTrue(root.size() >= 200 && root.size() <= 350, "Expected 200-300+ destinations");

            Set<String> codes = new HashSet<>();
            Set<String> states = new HashSet<>();
            Set<String> tnDistricts = new HashSet<>();
            Set<String> klDistricts = new HashSet<>();

            for (JsonNode node : root) {
                String code = node.get("destinationCode").asText();
                assertTrue(codes.add(code), "Duplicate destinationCode: " + code);
                String state = node.get("state").asText();
                states.add(state);
                if ("Tamil Nadu".equals(state) && node.hasNonNull("district")) {
                    tnDistricts.add(node.get("district").asText());
                }
                if ("Kerala".equals(state) && node.hasNonNull("district")) {
                    klDistricts.add(node.get("district").asText());
                }
                double lat = node.get("latitude").asDouble();
                double lng = node.get("longitude").asDouble();
                assertTrue(lat >= 6.0 && lat <= 38.0, "Valid Indian latitude for " + code);
                assertTrue(lng >= 68.0 && lng <= 98.0, "Valid Indian longitude for " + code);
            }

            assertTrue(states.size() >= 30, "Expected all major states and union territories");
            assertEquals(38, tnDistricts.size(), "Expected all 38 Tamil Nadu districts");
            assertEquals(14, klDistricts.size(), "Expected all 14 Kerala districts");
        }
    }

    @Test
    void cancelBookingCalculatesServiceSpecificDemoFeePersistsRefundAndRejectsDuplicates() {
        BookingRepository bookingRepo = mock(BookingRepository.class);
        CancellationRepository cancelRepo = mock(CancellationRepository.class);
        RefundRecordRepository refundRepo = mock(RefundRecordRepository.class);
        NotificationService notificationService = mock(NotificationService.class);
        TrainTicketService trainTicketService = mock(TrainTicketService.class);

        when(bookingRepo.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(cancelRepo.save(any())).thenAnswer(inv -> {
            CancellationRecord rec = inv.getArgument(0);
            rec.setId("507f1f77bcf86cd799439099");
            return rec;
        });

        DemoPricingProperties props = new DemoPricingProperties();
        BookingService bookingService = new BookingService(
                bookingRepo,
                mock(FlightRepository.class),
                mock(HotelRepository.class),
                mock(TrainRepository.class),
                mock(BusRepository.class),
                notificationService,
                trainTicketService,
                mock(CabRepository.class),
                mock(RestaurantRepository.class),
                cancelRepo,
                refundRepo,
                null,
                mock(PricingEngineService.class),
                props
        );

        String bookingId = "507f1f77bcf86cd799439011";
        Booking flightBooking = new Booking();
        flightBooking.setId(bookingId);
        flightBooking.setUserId("user-1");
        flightBooking.setBookingType("FLIGHT");
        flightBooking.setBookingReference("FL-DEMO-AAA111");
        flightBooking.setStatus("CONFIRMED");
        flightBooking.setPaymentStatus("DEMO_VERIFIED");
        flightBooking.setPrice(5000.0);

        when(bookingRepo.findByIdAndUserId(bookingId, "user-1")).thenReturn(Optional.of(flightBooking));

        Booking cancelled = bookingService.cancelBooking(bookingId, "user-1", "Change of plans").orElseThrow();

        // Flight default demo cancellation percent is 15% => 750.00 fee, 4250.00 refund
        assertEquals("CANCELLED", cancelled.getStatus());
        assertEquals("Change of plans", cancelled.getCancellationReason());
        assertEquals(750.0, cancelled.getCancellationCharge(), 0.001);
        assertEquals(4250.0, cancelled.getRefundAmount(), 0.001);
        assertEquals("REFUND_INITIATED", cancelled.getRefundStatus());

        verify(cancelRepo).save(any(CancellationRecord.class));
        verify(refundRepo).save(any(RefundRecord.class));
        verify(notificationService).createNotification(eq("user-1"), eq("Booking Cancelled"), anyString(), eq("INFO"));

        // Attempting to cancel an already cancelled booking must be rejected
        assertThrows(BookingConflictException.class, () -> bookingService.cancelBooking(bookingId, "user-1", "Again"));

        // Completed booking cannot be cancelled
        String completedId = "507f1f77bcf86cd799439012";
        Booking completed = new Booking();
        completed.setId(completedId);
        completed.setUserId("user-1");
        completed.setStatus("COMPLETED");
        when(bookingRepo.findByIdAndUserId(completedId, "user-1")).thenReturn(Optional.of(completed));
        assertThrows(BookingConflictException.class, () -> bookingService.cancelBooking(completedId, "user-1", "Late"));
    }

    @Test
    void passwordResetAndMobileOtpIssueHashedTokensAndRejectInvalidCodes() {
        UserRepository userRepo = mock(UserRepository.class);
        AuthTokenRepository tokenRepo = mock(AuthTokenRepository.class);
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
        UserServices userServices = new UserServices(userRepo, encoder, tokenRepo);

        User user = new User();
        user.setId("507f1f77bcf86cd799439042");
        user.setEmail("traveler@example.com");
        user.setPhone("9876543210");
        user.setPassword(encoder.encode("OldPassword123"));

        when(userRepo.findByEmail("traveler@example.com")).thenReturn(Optional.of(user));
        when(userRepo.findById("507f1f77bcf86cd799439042")).thenReturn(Optional.of(user));
        when(userRepo.save(any())).thenAnswer(inv -> inv.getArgument(0));

        AuthToken[] stored = new AuthToken[1];
        when(tokenRepo.save(any(AuthToken.class))).thenAnswer(inv -> {
            stored[0] = inv.getArgument(0);
            return stored[0];
        });

        String rawReset = userServices.issuePasswordResetToken("traveler@example.com").orElseThrow();
        assertNotNull(stored[0]);
        assertNotEquals(rawReset, stored[0].getTokenHash(), "Raw token must be hashed before DB persistence");

        when(tokenRepo.findByTokenHashAndPurposeAndUsedFalse(stored[0].getTokenHash(), "PASSWORD_RESET"))
                .thenReturn(Optional.of(stored[0]));

        User updated = userServices.resetPasswordWithToken(rawReset, "NewStrongPass99");
        assertTrue(encoder.matches("NewStrongPass99", updated.getPassword()));
        assertTrue(stored[0].isUsed());

        String otp = userServices.issueMobileOtp(user);
        assertEquals(6, otp.length());
        assertThrows(IllegalArgumentException.class, () -> userServices.verifyMobileOtp(user, "000000"));
    }
}
