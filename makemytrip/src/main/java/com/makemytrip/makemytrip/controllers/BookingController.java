package com.makemytrip.makemytrip.controllers;

import com.makemytrip.makemytrip.config.CancellationPolicyConfig;
import com.makemytrip.makemytrip.controllers.dto.BookingCancelRequest;
import com.makemytrip.makemytrip.controllers.dto.BookingStatusRequest;
import com.makemytrip.makemytrip.exception.ResourceNotFoundException;
import com.makemytrip.makemytrip.models.Booking;
import com.makemytrip.makemytrip.models.CancellationRecord;
import com.makemytrip.makemytrip.models.RefundRecord;
import com.makemytrip.makemytrip.repositories.RefundRecordRepository;
import com.makemytrip.makemytrip.services.BookingService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.validation.annotation.Validated;

import java.util.List;
import java.util.Map;

@RestController
@Validated
@RequestMapping("/api/bookings")
@PreAuthorize("isAuthenticated()")
public class BookingController {

    private final BookingService bookingService;
    private final CancellationPolicyConfig cancellationPolicyConfig;
    private final RefundRecordRepository refundRecordRepository;

    public BookingController(
            BookingService bookingService,
            CancellationPolicyConfig cancellationPolicyConfig,
            RefundRecordRepository refundRecordRepository
    ) {
        this.bookingService = bookingService;
        this.cancellationPolicyConfig = cancellationPolicyConfig;
        this.refundRecordRepository = refundRecordRepository;
    }

    @PostMapping
    public ResponseEntity<Booking> createBooking(
            Authentication authentication,
            @Valid @RequestBody Booking booking
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(bookingService.createBooking(booking, authentication.getName()));
    }

    @PostMapping("/flights")
    public ResponseEntity<Booking> createFlightBooking(Authentication auth, @Valid @RequestBody Booking booking) {
        booking.setBookingType("FLIGHT");
        return ResponseEntity.status(HttpStatus.CREATED).body(bookingService.createBooking(booking, auth.getName()));
    }

    @PostMapping("/trains")
    public ResponseEntity<Booking> createTrainBooking(Authentication auth, @Valid @RequestBody Booking booking) {
        booking.setBookingType("TRAIN");
        return ResponseEntity.status(HttpStatus.CREATED).body(bookingService.createBooking(booking, auth.getName()));
    }

    @PostMapping("/buses")
    public ResponseEntity<Booking> createBusBooking(Authentication auth, @Valid @RequestBody Booking booking) {
        booking.setBookingType("BUS");
        return ResponseEntity.status(HttpStatus.CREATED).body(bookingService.createBooking(booking, auth.getName()));
    }

    @PostMapping("/cabs")
    public ResponseEntity<Booking> createCabBooking(Authentication auth, @Valid @RequestBody Booking booking) {
        booking.setBookingType("CAB");
        return ResponseEntity.status(HttpStatus.CREATED).body(bookingService.createBooking(booking, auth.getName()));
    }

    @PostMapping("/hotels")
    public ResponseEntity<Booking> createHotelBooking(Authentication auth, @Valid @RequestBody Booking booking) {
        booking.setBookingType("HOTEL");
        return ResponseEntity.status(HttpStatus.CREATED).body(bookingService.createBooking(booking, auth.getName()));
    }

    @PostMapping("/restaurants")
    public ResponseEntity<Booking> createRestaurantBooking(Authentication auth, @Valid @RequestBody Booking booking) {
        booking.setBookingType("RESTAURANT");
        return ResponseEntity.status(HttpStatus.CREATED).body(bookingService.createBooking(booking, auth.getName()));
    }

    @GetMapping({"", "/my-bookings"})
    public ResponseEntity<List<Booking>> getUserBookings(
            Authentication authentication,
            @Min(0) @RequestParam(defaultValue = "0") int page,
            @Min(1) @RequestParam(defaultValue = "100") int size
    ) {
        return ResponseEntity.ok(bookingService.getBookingsByUserId(
                authentication.getName(),
                PageRequest.of(page, Math.min(size, 100))
        ));
    }

    @GetMapping("/cancellations")
    public ResponseEntity<List<CancellationRecord>> getUserCancellations(Authentication authentication) {
        return ResponseEntity.ok(bookingService.getUserCancellations(authentication.getName()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Booking> getBookingById(@PathVariable String id, Authentication authentication) {
        return bookingService.getBookingById(id, authentication.getName())
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/cancellation-preview")
    public ResponseEntity<Map<String, Object>> previewCancellation(@PathVariable String id, Authentication authentication) {
        return ResponseEntity.ok(bookingService.previewCancellation(id, authentication.getName()));
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<Booking> cancelBookingWithReason(
            @PathVariable String id,
            Authentication authentication,
            @RequestBody(required = false) BookingCancelRequest request
    ) {
        String reason = request == null ? null : request.reason();
        return bookingService.cancelBooking(id, authentication.getName(), reason)
                .map(ResponseEntity::ok)
                .orElseThrow(() -> new ResourceNotFoundException("Booking was not found."));
    }

    @GetMapping("/{id}/cancellation")
    public ResponseEntity<CancellationRecord> getCancellationRecord(@PathVariable String id, Authentication authentication) {
        return bookingService.getCancellationForBooking(id, authentication.getName())
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}")
    public ResponseEntity<Booking> updateBookingStatus(
            @PathVariable String id,
            Authentication authentication,
            @Valid @RequestBody BookingStatusRequest request
    ) {
        if (!"CANCELLED".equals(request.status())) {
            throw new IllegalArgumentException("Only cancellation is supported for booking status updates.");
        }
        return bookingService.cancelBooking(id, authentication.getName())
                .map(ResponseEntity::ok)
                .orElseThrow(() -> new ResourceNotFoundException("Booking was not found."));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> cancelBooking(@PathVariable String id, Authentication authentication) {
        return bookingService.cancelBooking(id, authentication.getName()).isPresent()
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }

    @GetMapping("/cancellation-reasons")
    public ResponseEntity<Map<String, Object>> getCancellationReasons() {
        Map<String, Object> response = new java.util.LinkedHashMap<>();
        response.put("reasons", cancellationPolicyConfig.getReasons().values());
        response.put("note", "Select a reason for cancellation to help us improve our services");
        return ResponseEntity.ok(response);
    }

    /**
     * Get cancellation reason statistics (Admin only)
     */
    @GetMapping("/cancellation-statistics")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> getCancellationStatistics(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate
    ) {
        return ResponseEntity.ok(bookingService.getCancellationStatistics(startDate, endDate));
    }

    @GetMapping("/refunds")
    public ResponseEntity<List<RefundRecord>> getUserRefunds(Authentication authentication) {
        List<RefundRecord> refunds = refundRecordRepository.findByUserIdOrderByCreatedAtDesc(authentication.getName());
        return ResponseEntity.ok(refunds);
    }

    @GetMapping("/{id}/refund")
    public ResponseEntity<RefundRecord> getRefundForBooking(@PathVariable String id, Authentication authentication) {
        return refundRecordRepository.findByBookingIdAndUserId(id, authentication.getName())
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
