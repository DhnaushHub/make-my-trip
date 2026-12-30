package com.makemytrip.makemytrip.services;

import com.makemytrip.makemytrip.config.CancellationPolicyConfig;
import com.makemytrip.makemytrip.config.DemoPricingProperties;
import com.makemytrip.makemytrip.exception.BookingConflictException;
import com.makemytrip.makemytrip.exception.ResourceNotFoundException;
import com.makemytrip.makemytrip.models.*;
import com.makemytrip.makemytrip.pricing.dto.*;
import com.makemytrip.makemytrip.pricing.service.PricingEngineService;
import com.makemytrip.makemytrip.repositories.*;
import com.makemytrip.makemytrip.search.SearchInputValidator;
import org.bson.types.ObjectId;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class BookingService {

    private static final Logger logger = LoggerFactory.getLogger(BookingService.class);

    private final BookingRepository bookingRepository;
    private final FlightRepository flightRepository;
    private final HotelRepository hotelRepository;
    private final TrainRepository trainRepository;
    private final BusRepository busRepository;
    private final NotificationService notificationService;
    private final TrainTicketService trainTicketService;

    private CabRepository cabRepository;
    private RestaurantRepository restaurantRepository;
    private CancellationRepository cancellationRepository;
    private RefundRecordRepository refundRecordRepository;
    private MongoTemplate mongoTemplate;
    private PricingEngineService pricingEngineService;
    private DemoPricingProperties pricingProperties = new DemoPricingProperties();
    private CancellationPolicyConfig cancellationPolicyConfig = new CancellationPolicyConfig();
    private TicketService ticketService;
    private WalletService walletService;

    // Preserved 7-arg constructor for unit tests
    public BookingService(
            BookingRepository bookingRepository,
            FlightRepository flightRepository,
            HotelRepository hotelRepository,
            TrainRepository trainRepository,
            BusRepository busRepository,
            NotificationService notificationService,
            TrainTicketService trainTicketService
    ) {
        this.bookingRepository = bookingRepository;
        this.flightRepository = flightRepository;
        this.hotelRepository = hotelRepository;
        this.trainRepository = trainRepository;
        this.busRepository = busRepository;
        this.notificationService = notificationService;
        this.trainTicketService = trainTicketService;
        this.walletService = null;
    }

    // Preserved 9-arg constructor for existing unit tests with CabRepository + PricingEngineService
    public BookingService(
            BookingRepository bookingRepository,
            FlightRepository flightRepository,
            HotelRepository hotelRepository,
            TrainRepository trainRepository,
            BusRepository busRepository,
            CabRepository cabRepository,
            NotificationService notificationService,
            TrainTicketService trainTicketService,
            PricingEngineService pricingEngineService
    ) {
        this(bookingRepository, flightRepository, hotelRepository, trainRepository, busRepository, notificationService, trainTicketService);
        this.cabRepository = cabRepository;
        this.pricingEngineService = pricingEngineService;
        this.walletService = null;
    }

    // Preserved 10-arg constructor for unit tests with TicketService
    public BookingService(
            BookingRepository bookingRepository,
            FlightRepository flightRepository,
            HotelRepository hotelRepository,
            TrainRepository trainRepository,
            BusRepository busRepository,
            CabRepository cabRepository,
            NotificationService notificationService,
            TrainTicketService trainTicketService,
            PricingEngineService pricingEngineService,
            DemoPricingProperties pricingProperties,
            TicketService ticketService
    ) {
        this(bookingRepository, flightRepository, hotelRepository, trainRepository, busRepository, notificationService, trainTicketService);
        this.cabRepository = cabRepository;
        this.pricingEngineService = pricingEngineService;
        this.pricingProperties = pricingProperties;
        this.ticketService = ticketService;
        this.walletService = null;
    }

    // Preserved 14-arg constructor for DatasetAndCancellationTest (MongoTemplate null, no TicketService)
    public BookingService(
            BookingRepository bookingRepository,
            FlightRepository flightRepository,
            HotelRepository hotelRepository,
            TrainRepository trainRepository,
            BusRepository busRepository,
            NotificationService notificationService,
            TrainTicketService trainTicketService,
            CabRepository cabRepository,
            RestaurantRepository restaurantRepository,
            CancellationRepository cancellationRepository,
            RefundRecordRepository refundRecordRepository,
            MongoTemplate mongoTemplate,
            PricingEngineService pricingEngineService,
            DemoPricingProperties pricingProperties
    ) {
        this(bookingRepository, flightRepository, hotelRepository, trainRepository, busRepository, notificationService, trainTicketService);
        this.cabRepository = cabRepository;
        this.restaurantRepository = restaurantRepository;
        this.cancellationRepository = cancellationRepository;
        this.refundRecordRepository = refundRecordRepository;
        this.mongoTemplate = mongoTemplate;
        this.pricingEngineService = pricingEngineService;
        this.pricingProperties = pricingProperties;
        this.cancellationPolicyConfig = new CancellationPolicyConfig();
        this.ticketService = null; // Explicitly null for this constructor
        this.walletService = null; // Explicitly null for this constructor
    }

    @Autowired
    public BookingService(
            BookingRepository bookingRepository,
            FlightRepository flightRepository,
            HotelRepository hotelRepository,
            TrainRepository trainRepository,
            BusRepository busRepository,
            NotificationService notificationService,
            TrainTicketService trainTicketService,
            CabRepository cabRepository,
            RestaurantRepository restaurantRepository,
            CancellationRepository cancellationRepository,
            RefundRecordRepository refundRecordRepository,
            MongoTemplate mongoTemplate,
            PricingEngineService pricingEngineService,
            DemoPricingProperties pricingProperties,
            CancellationPolicyConfig cancellationPolicyConfig,
            TicketService ticketService,
            WalletService walletService
    ) {
        this(bookingRepository, flightRepository, hotelRepository, trainRepository, busRepository, notificationService, trainTicketService);
        this.cabRepository = cabRepository;
        this.restaurantRepository = restaurantRepository;
        this.cancellationRepository = cancellationRepository;
        this.refundRecordRepository = refundRecordRepository;
        this.mongoTemplate = mongoTemplate;
        this.pricingEngineService = pricingEngineService;
        this.pricingProperties = pricingProperties;
        this.cancellationPolicyConfig = cancellationPolicyConfig;
        this.ticketService = ticketService;
        this.walletService = walletService;
    }

    public Booking createBooking(Booking booking, String userId) {
        String type = booking.getBookingType().trim().toUpperCase(Locale.ROOT);
        booking.setBookingType(type);
        booking.setUserId(userId);
        booking.setId(null);
        
        // Validate service ID before proceeding
        validateServiceId(booking.getReferenceId(), type);
        
        String prefix = switch (type) {
            case "FLIGHT" -> "FL-DEMO-";
            case "TRAIN" -> "TR-DEMO-";
            case "BUS" -> "BS-DEMO-";
            case "CAB" -> "CB-DEMO-";
            case "HOTEL" -> "HT-DEMO-";
            case "RESTAURANT" -> "RS-DEMO-";
            default -> "REQ-";
        };
        booking.setBookingReference(prefix + UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase());
        booking.setTravelDate(booking.getTravelDate().trim());
        booking.setCheckOutDate(clean(booking.getCheckOutDate()));
        validateDates(booking);
        booking.setOrigin(clean(booking.getOrigin()));
        booking.setDestination(booking.getDestination().trim());
        booking.setLeadPassengerName(clean(booking.getLeadPassengerName()));
        booking.setSeatOrRoom(clean(booking.getSeatOrRoom()));
        booking.setPromoCode(clean(booking.getPromoCode()));
        booking.setCurrency("INR");

        if (pricingEngineService == null) {
            if (isGeneratedDemoReference(booking.getReferenceId(), type)) {
                applyGeneratedDemoBooking(booking);
            } else {
                booking.setStatus("REQUESTED");
                booking.setPrice(applyPromotion(resolveSimpleQuote(booking), booking));
            }
        } else {
            resolveAndReserveAtomic(booking);
        }

        booking.setCreatedAt(LocalDateTime.now());
        booking.setUpdatedAt(booking.getCreatedAt());

        Train selectedTrain = "TRAIN".equals(type) && !isGeneratedDemoReference(booking.getReferenceId(), type)
                ? findTrain(booking.getReferenceId())
                : null;
        Booking saved = bookingRepository.save(booking);
        if (selectedTrain != null) {
            trainTicketService.createRequest(saved, selectedTrain);
        }
        
        // Generate QR token for confirmed bookings
        if (ticketService != null && ("CONFIRMED".equals(saved.getStatus()) || "DEMO_CONFIRMED".equals(saved.getStatus()))) {
            try {
                ticketService.generateQrToken(saved.getId(), userId);
            } catch (Exception e) {
                // QR generation failure should not block booking creation
            }
        }
        
        String notifTitle = "CONFIRMED".equals(saved.getStatus()) ? "Booking Confirmed!" : "Booking Pending";
        String notifMsg = "CONFIRMED".equals(saved.getStatus())
                ? "Your " + type.toLowerCase(Locale.ROOT) + " booking " + saved.getBookingReference() + " has been confirmed (DEMO)."
                : "Your booking request " + saved.getBookingReference() + " has been received and is awaiting confirmation.";
        notificationService.createNotification(
                userId,
                notifTitle,
                notifMsg,
                "CONFIRMED".equals(saved.getStatus()) ? "SUCCESS" : "INFO"
        );
        
        logger.info("Booking created: {} for user {}, type {}, status {}", 
                saved.getBookingReference(), userId, type, saved.getStatus());
        
        return saved;
    }

    /**
     * Validate that the service ID exists and is active before proceeding with booking
     */
    private void validateServiceId(String referenceId, String type) {
        if (referenceId == null || referenceId.isBlank()) {
            throw new IllegalArgumentException("Service ID is required");
        }
        if (isGeneratedDemoReference(referenceId, type)) {
            return;
        }
        
        switch (type) {
            case "FLIGHT" -> {
                Flight flight = flightRepository.findById(referenceId).orElse(null);
                if (flight == null) throw new ResourceNotFoundException("Flight not found");
                if (flight.getAvailableSeats() < 1) {
                    throw new BookingConflictException("This flight has no available seats");
                }
                break;
            }
            case "TRAIN" -> {
                Train train = trainRepository.findById(referenceId).orElse(null);
                if (train == null) throw new ResourceNotFoundException("Train not found");
                if (train.getAvailableSeats() < 1) {
                    throw new BookingConflictException("This train has no available berths");
                }
                break;
            }
            case "BUS" -> {
                Bus bus = busRepository.findById(referenceId).orElse(null);
                if (bus == null) throw new ResourceNotFoundException("Bus not found");
                if (bus.getAvailableSeats() < 1) {
                    throw new BookingConflictException("This bus has no available seats");
                }
                break;
            }
            case "CAB" -> {
                if (cabRepository != null) {
                    Cab cab = cabRepository.findById(referenceId).orElse(null);
                    if (cab == null) throw new ResourceNotFoundException("Cab not found");
                    if (!cab.isActive()) {
                        throw new BookingConflictException("This cab is not available");
                    }
                }
                break;
            }
            case "HOTEL" -> {
                Hotel hotel = hotelRepository.findById(referenceId).orElse(null);
                if (hotel == null) throw new ResourceNotFoundException("Hotel not found");
                if (hotel.getAvailableRooms() < 1) {
                    throw new BookingConflictException("This hotel has no available rooms");
                }
                break;
            }
            case "RESTAURANT" -> {
                if (restaurantRepository != null) {
                    Restaurant restaurant = restaurantRepository.findById(referenceId).orElse(null);
                    if (restaurant == null) throw new ResourceNotFoundException("Restaurant not found");
                }
                break;
            }
        }
    }

    public List<Booking> getBookingsByUserId(String userId, Pageable pageable) {
        return bookingRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);
    }

    public Optional<Booking> getBookingById(String id, String userId) {
        if (!ObjectId.isValid(id)) {
            return Optional.empty();
        }
        return bookingRepository.findByIdAndUserId(id, userId);
    }

    public Optional<Booking> cancelBooking(String id, String userId) {
        return cancelBooking(id, userId, "Customer requested cancellation");
    }

    public Optional<Booking> cancelBooking(String id, String userId, String reason) {
        Optional<Booking> existing = getBookingById(id, userId);
        if (existing.isEmpty()) {
            return Optional.empty();
        }
        Booking booking = existing.get();
        String status = booking.getStatus() == null ? "" : booking.getStatus().toUpperCase(Locale.ROOT);
        if ("CANCELLED".equals(status)) {
            throw new BookingConflictException("This booking has already been cancelled.");
        }
        if ("COMPLETED".equals(status)) {
            throw new BookingConflictException("Completed trips or reservations cannot be cancelled.");
        }
        if (!"REQUESTED".equals(status) && !"PENDING".equals(status) && !"CONFIRMED".equals(status)) {
            throw new BookingConflictException("Only pending, requested, or confirmed bookings can be cancelled.");
        }

        // Calculate hours since booking
        long hoursSinceBooking = 0;
        if (booking.getCreatedAt() != null) {
            hoursSinceBooking = ChronoUnit.HOURS.between(booking.getCreatedAt(), LocalDateTime.now());
        }

        // Use time-based cancellation policy
        BigDecimal refundPercent = cancellationPolicyConfig.calculateRefundPercent(
                booking.getBookingType(), 
                hoursSinceBooking
        );

        BigDecimal total = BigDecimal.valueOf(booking.getPrice()).setScale(2, RoundingMode.HALF_UP);
        boolean isPaidOrConfirmed = "PAID".equalsIgnoreCase(booking.getPaymentStatus())
                || "DEMO_VERIFIED".equalsIgnoreCase(booking.getPaymentStatus())
                || "VERIFIED".equalsIgnoreCase(booking.getPaymentStatus())
                || "CONFIRMED".equals(status);

        BigDecimal charge = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal refund = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        String refundStatus = "NOT_APPLICABLE";
        
        if (total.compareTo(BigDecimal.ZERO) > 0 && isPaidOrConfirmed) {
            // Calculate refund based on time-based policy
            refund = total.multiply(refundPercent).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
            charge = total.subtract(refund).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
            refundStatus = refund.compareTo(BigDecimal.ZERO) > 0 ? "REFUND_INITIATED" : "NOT_APPLICABLE";
        }

        booking.setStatus("CANCELLED");
        booking.setCancellationReason((reason == null || reason.isBlank()) ? "Personal reasons" : reason.trim());
        booking.setCancellationCharge(charge.doubleValue());
        booking.setRefundAmount(refund.doubleValue());
        booking.setRefundStatus(refundStatus);
        booking.setCancellationDate(LocalDateTime.now());
        booking.setUpdatedAt(LocalDateTime.now());
        Booking saved = bookingRepository.save(booking);

        // Invalidate QR token on cancellation
        if (ticketService != null) {
            try {
                ticketService.invalidateQrToken(saved.getId(), userId);
            } catch (Exception e) {
                // QR invalidation failure should not block cancellation
            }
        }

        restoreInventoryOnCancel(saved);
        trainTicketService.cancelForBooking(saved.getId());

        if (cancellationRepository != null) {
            CancellationRecord rec = new CancellationRecord();
            rec.setBookingId(saved.getId());
            rec.setBookingReference(saved.getBookingReference());
            rec.setUserId(userId);
            rec.setReason(saved.getCancellationReason());
            rec.setCancellationFee(charge.doubleValue());
            rec.setRefundAmount(refund.doubleValue());
            rec.setRefundStatus(refundStatus);
            CancellationRecord savedCancel = cancellationRepository.save(rec);

            if (refundRecordRepository != null && refund.compareTo(BigDecimal.ZERO) > 0) {
                int processingDays = cancellationPolicyConfig.getRefundProcessingDays(booking.getBookingType());
                LocalDateTime expectedCompletion = LocalDateTime.now().plusDays(processingDays);

                RefundRecord rr = new RefundRecord();
                rr.setBookingId(saved.getId());
                rr.setBookingReference(saved.getBookingReference());
                rr.setCancellationId(savedCancel.getId());
                rr.setUserId(userId);
                rr.setRefundAmount(refund.doubleValue());
                rr.setRefundStatus(refundStatus);
                rr.setPolicyApplied("Time-based policy: " + refundPercent + "% refund (" + hoursSinceBooking + "h since booking)");
                rr.setExpectedCompletionDate(expectedCompletion);
                rr.setProcessingDays(processingDays);
                refundRecordRepository.save(rr);

                // Credit refund to demo wallet if payment was made via wallet
                if (walletService != null && ("DEMO_VERIFIED".equalsIgnoreCase(booking.getPaymentStatus()))) {
                    try {
                        Wallet wallet = walletService.getOrCreateWallet(userId);
                        long refundInPaise = (long) (refund.doubleValue() * 100); // Convert to paise
                        walletService.refundWallet(
                                wallet,
                                refundInPaise,
                                saved.getId(),
                                saved.getBookingReference(),
                                "Cancellation refund for " + booking.getBookingType() + " booking",
                                Map.of(
                                        "cancellationId", savedCancel.getId(),
                                        "refundPercentage", refundPercent.doubleValue(),
                                        "cancellationCharge", charge.doubleValue()
                                )
                        );
                    } catch (Exception e) {
                        // Log wallet refund failure but don't block cancellation
                        logger.error("Failed to credit wallet refund for booking {}: {}", saved.getId(), e.getMessage());
                    }
                }
            }
        }

        notificationService.createNotification(
                userId,
                "Booking Cancelled",
                "Your booking " + saved.getBookingReference() + " has been cancelled successfully."
                        + (refund.compareTo(BigDecimal.ZERO) > 0
                        ? " Your refund of ₹" + refund + " has been initiated and will be processed within " 
                        + cancellationPolicyConfig.getRefundProcessingDays(booking.getBookingType()) + " days."
                        : ""),
                "INFO"
        );
        
        logger.info("Booking cancelled: {} for user {}, reason: {}, refund status: {}, refund amount: {}, policy: {}h elapsed", 
                saved.getBookingReference(), userId, reason, refundStatus, refund, hoursSinceBooking);
        
        return Optional.of(saved);
    }

    public Map<String, Object> previewCancellation(String id, String userId) {
        Booking booking = getBookingById(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking was not found."));
        
        // Calculate hours since booking
        long hoursSinceBooking = 0;
        if (booking.getCreatedAt() != null) {
            hoursSinceBooking = ChronoUnit.HOURS.between(booking.getCreatedAt(), LocalDateTime.now());
        }
        
        // Use time-based cancellation policy
        BigDecimal refundPercent = cancellationPolicyConfig.calculateRefundPercent(
                booking.getBookingType(), 
                hoursSinceBooking
        );
        
        BigDecimal total = BigDecimal.valueOf(booking.getPrice()).setScale(2, RoundingMode.HALF_UP);
        BigDecimal refund = total.multiply(refundPercent).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
        BigDecimal charge = total.subtract(refund).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
        
        int processingDays = cancellationPolicyConfig.getRefundProcessingDays(booking.getBookingType());
        LocalDateTime expectedCompletion = LocalDateTime.now().plusDays(processingDays);
        
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("bookingId", booking.getId());
        res.put("bookingReference", booking.getBookingReference());
        res.put("bookingType", booking.getBookingType());
        res.put("totalAmount", total);
        res.put("hoursSinceBooking", hoursSinceBooking);
        res.put("refundPercent", refundPercent);
        res.put("cancellationCharge", charge);
        res.put("estimatedRefund", refund);
        res.put("refundStatus", refund.compareTo(BigDecimal.ZERO) > 0 ? "REFUND_INITIATED" : "NOT_APPLICABLE");
        res.put("processingDays", processingDays);
        res.put("expectedCompletionDate", expectedCompletion);
        res.put("isTimeBasedPolicy", true);
        res.put("note", "Refund calculated based on time elapsed since booking. Actual refund may vary based on provider policy.");
        return res;
    }

    public Optional<CancellationRecord> getCancellationForBooking(String bookingId, String userId) {
        if (cancellationRepository == null) return Optional.empty();
        return cancellationRepository.findByBookingIdAndUserId(bookingId, userId);
    }

    public List<CancellationRecord> getUserCancellations(String userId) {
        if (cancellationRepository == null) return List.of();
        return cancellationRepository.findByUserIdOrderByCancelledAtDesc(userId);
    }

    public Map<String, Object> getCancellationStatistics(String startDate, String endDate) {
        if (cancellationRepository == null) {
            Map<String, Object> emptyStats = new LinkedHashMap<>();
            emptyStats.put("totalCancellations", 0);
            emptyStats.put("reasonStatistics", Map.of());
            emptyStats.put("bookingTypeStatistics", Map.of());
            emptyStats.put("totalRefundAmount", 0.0);
            emptyStats.put("averageRefundAmount", 0.0);
            return emptyStats;
        }

        List<CancellationRecord> cancellations;
        LocalDateTime start = null;
        LocalDateTime end = null;

        if (startDate != null && !startDate.isBlank()) {
            try {
                start = LocalDate.parse(startDate).atStartOfDay();
            } catch (Exception e) {
                start = null;
            }
        }
        if (endDate != null && !endDate.isBlank()) {
            try {
                end = LocalDate.parse(endDate).atTime(23, 59, 59);
            } catch (Exception e) {
                end = null;
            }
        }

        if (start != null && end != null) {
            cancellations = cancellationRepository.findByCancelledAtBetween(start, end);
        } else {
            cancellations = cancellationRepository.findAll();
        }

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalCancellations", cancellations.size());
        stats.put("periodStart", start);
        stats.put("periodEnd", end);

        // Reason statistics
        Map<String, Long> reasonStats = new LinkedHashMap<>();
        for (CancellationRecord record : cancellations) {
            String reason = record.getReason() != null ? record.getReason() : "unknown";
            reasonStats.put(reason, reasonStats.getOrDefault(reason, 0L) + 1);
        }
        stats.put("reasonStatistics", reasonStats);

        // Booking type statistics (need to fetch booking details)
        Map<String, Long> bookingTypeStats = new LinkedHashMap<>();
        double totalRefundAmount = 0.0;
        int refundCount = 0;

        for (CancellationRecord record : cancellations) {
            if (record.getBookingId() != null) {
                Optional<Booking> bookingOpt = bookingRepository.findById(record.getBookingId());
                if (bookingOpt.isPresent()) {
                    Booking booking = bookingOpt.get();
                    String type = booking.getBookingType() != null ? booking.getBookingType() : "unknown";
                    bookingTypeStats.put(type, bookingTypeStats.getOrDefault(type, 0L) + 1);
                }
            }
            if (record.getRefundAmount() > 0) {
                totalRefundAmount += record.getRefundAmount();
                refundCount++;
            }
        }
        stats.put("bookingTypeStatistics", bookingTypeStats);
        stats.put("totalRefundAmount", totalRefundAmount);
        stats.put("averageRefundAmount", refundCount > 0 ? totalRefundAmount / refundCount : 0.0);

        return stats;
    }

    private void resolveAndReserveAtomic(Booking booking) {
        String type = booking.getBookingType();
        if (isGeneratedDemoReference(booking.getReferenceId(), type)) {
            applyGeneratedDemoBooking(booking);
            return;
        }
        if ("CAB".equals(type) && (booking.getReferenceId() == null || booking.getReferenceId().isBlank())) {
            throw new IllegalArgumentException("Invalid cab reference identifier.");
        }
        switch (type) {
            case "FLIGHT" -> {
                Flight flight = findFlight(booking.getReferenceId());
                int adults = booking.getAdults() != null ? booking.getAdults() : booking.getPassengers();
                int children = booking.getChildren() != null ? booking.getChildren() : 0;
                int infants = booking.getInfants() != null ? booking.getInfants() : 0;
                PricingQuoteResponse quote = pricingEngineService.quoteFlight(new FlightQuoteRequest(
                        flight.getId(), adults, children, infants, adults + children + infants,
                        booking.getTravelClass(), List.of(), null
                ));
                decrementAtomic(Flight.class, flight.getId(), "availableSeats", adults + children + infants, "No seats remaining on this flight.");
                booking.setOrigin(flight.getFrom());
                booking.setDestination(flight.getTo());
                booking.setTitle(flight.getAirline() + " · " + flight.getFlightNo());
                booking.setTravelClass(flight.getCabinClass());
                booking.setPassengers(adults + children + infants);
                applyQuote(booking, quote);
                booking.setStatus("REQUESTED");
                booking.setPaymentStatus("UNPAID");
            }
            case "TRAIN" -> {
                Train train = findTrain(booking.getReferenceId());
                PricingQuoteResponse quote = pricingEngineService.quoteTrain(new TrainQuoteRequest(
                        train.getId(), booking.getTravelClass(), booking.getPassengers(), null
                ));
                decrementAtomic(Train.class, train.getId(), "availableSeats", booking.getPassengers(), "No berths remaining on this train.");
                booking.setOrigin(train.getSource());
                booking.setDestination(train.getDestination());
                booking.setTitle(train.getTrainName() + " (#" + train.getTrainNumber() + ")");
                booking.setTravelClass(booking.getTravelClass() != null ? booking.getTravelClass() : train.getTrainClass());
                booking.setPnrDemo("DEMO-" + String.format("%010d", Math.abs(UUID.randomUUID().getLeastSignificantBits()) % 10_000_000_000L));
                applyQuote(booking, quote);
                booking.setStatus("REQUESTED");
                booking.setPaymentStatus("UNPAID");
            }
            case "BUS" -> {
                Bus bus = findBus(booking.getReferenceId());
                List<String> seats = booking.getSelectedSeats() != null ? booking.getSelectedSeats() : List.of();
                int seatCount = seats.isEmpty() ? booking.getPassengers() : seats.size();
                PricingQuoteResponse quote = pricingEngineService.quoteBus(new BusQuoteRequest(
                        bus.getId(), seatCount, seats, bus.getBusType(), null
                ));
                reserveBusSeatsAtomic(bus.getId(), seatCount, seats);
                booking.setOrigin(bus.getSource());
                booking.setDestination(bus.getDestination());
                booking.setTitle(bus.getOperatorName() + " · " + bus.getBusType());
                booking.setPassengers(seatCount);
                if (!seats.isEmpty()) booking.setSeatOrRoom(String.join(", ", seats));
                applyQuote(booking, quote);
                booking.setStatus("REQUESTED");
                booking.setPaymentStatus("UNPAID");
            }
            case "CAB" -> {
                Cab cab = findCab(booking.getReferenceId());
                PricingQuoteResponse quote = pricingEngineService.quoteCab(new CabQuoteRequest(
                        cab.getId(), cab.getSource(), cab.getDestination(), cab.getCategory(), booking.getPassengers(), 0, null, null
                ));
                reserveCabAtomic(cab.getId());
                booking.setOrigin(cab.getSource());
                booking.setDestination(cab.getDestination());
                booking.setTitle(cab.getCategory() + " Cab · " + cab.getVehicleNumber());
                booking.setDriverName(cab.getDriverName());
                booking.setDriverPhone(cab.getDriverPhone());
                booking.setVehicleNumber(cab.getVehicleNumber());
                booking.setDistanceKm(cab.getDistanceKm());
                booking.setEstimatedDurationMinutes(cab.getEstimatedDurationMinutes());
                applyQuote(booking, quote);
                booking.setStatus("REQUESTED");
                booking.setPaymentStatus("UNPAID");
            }
            case "HOTEL" -> {
                Hotel hotel = findHotel(booking.getReferenceId());
                int rooms = booking.getRoomsBooked() != null
                        ? booking.getRoomsBooked()
                        : (booking.getRooms() != null ? booking.getRooms() : 1);
                int adults = booking.getAdults() != null ? booking.getAdults() : booking.getPassengers();
                int children = booking.getChildren() != null ? booking.getChildren() : 0;
                String rtName = booking.getRoomTypeName() != null ? booking.getRoomTypeName() : booking.getRoomTypeId();
                PricingQuoteResponse quote = pricingEngineService.quoteHotel(new HotelQuoteRequest(
                        hotel.getId(), rtName, booking.getTravelDate(), booking.getCheckOutDate(),
                        rooms, adults, children, List.of(), null
                ));
                decrementAtomic(Hotel.class, hotel.getId(), "availableRooms", rooms, "Selected hotel rooms are sold out.");
                booking.setDestination(hotel.getLocation());
                booking.setTitle(hotel.getHotelName());
                booking.setRooms(rooms);
                booking.setRoomsBooked(rooms);
                booking.setRoomTypeName(String.valueOf(quote.details().get("roomType")));
                applyQuote(booking, quote);
                booking.setStatus("REQUESTED");
                booking.setPaymentStatus("UNPAID");
            }
            case "RESTAURANT" -> {
                Restaurant restaurant = findRestaurant(booking.getReferenceId());
                String resTime = booking.getReservationTime() != null ? booking.getReservationTime() : restaurant.getReservationTime();
                String table = booking.getTableNumber() != null && !booking.getTableNumber().isBlank()
                        ? booking.getTableNumber().trim()
                        : (restaurant.getTableNumbers() != null && !restaurant.getTableNumbers().isEmpty()
                        ? restaurant.getTableNumbers().get(0) : "T1");
                PricingQuoteResponse quote = pricingEngineService.quoteRestaurant(new RestaurantQuoteRequest(
                        restaurant.getId(), booking.getTravelDate(), resTime, booking.getPassengers(), null
                ));
                reserveRestaurantSlotAtomic(restaurant.getId(), booking.getTravelDate(), resTime, table);
                booking.setDestination(restaurant.getCity());
                booking.setTitle(restaurant.getRestaurantName());
                booking.setReservationTime(resTime);
                booking.setTableNumber(table);
                booking.setSeatOrRoom("Table " + table + " · " + resTime);
                applyQuote(booking, quote);
                booking.setStatus("CONFIRMED");
                booking.setPaymentStatus(quote.chargeApplicable() ? "DEMO_VERIFIED" : "NOT_APPLICABLE");
            }
            default -> throw new IllegalArgumentException("Unsupported booking category.");
        }
        booking.setDataSource("DEMO_DATA");
    }

    private void applyQuote(Booking booking, PricingQuoteResponse quote) {
        double charges = quote.chargesTotal() != null ? quote.chargesTotal().doubleValue() : 0.0;
        double extras = quote.extrasTotal() != null ? quote.extrasTotal().doubleValue() : 0.0;
        booking.setBaseAmount(quote.baseAmount() != null ? quote.baseAmount().doubleValue() : 0.0);
        booking.setTaxAmount(quote.taxesTotal() != null ? quote.taxesTotal().doubleValue() : 0.0);
        booking.setFeeAmount(charges);
        booking.setChargesAmount(charges);
        booking.setAddonAmount(extras);
        booking.setExtrasAmount(extras);
        booking.setPricingStatus(quote.pricingStatus());
        booking.setPrice(quote.finalAmount() != null ? quote.finalAmount().doubleValue() : 0.0);
    }

    private <T> void decrementAtomic(Class<T> entityClass, String id, String field, int qty, String errorMessage) {
        if (mongoTemplate == null) return;
        Query q = new Query(new Criteria().andOperator(
                Criteria.where("_id").is(id),
                Criteria.where(field).gte(qty)
        ));
        Update u = new Update().inc(field, -qty);
        T updated = mongoTemplate.findAndModify(q, u, FindAndModifyOptions.options().returnNew(true), entityClass);
        if (updated == null) {
            throw new BookingConflictException(errorMessage);
        }
    }

    private void reserveBusSeatsAtomic(String busId, int count, List<String> seats) {
        if (mongoTemplate == null) return;
        List<Criteria> checks = new ArrayList<>();
        checks.add(Criteria.where("_id").is(busId));
        checks.add(Criteria.where("availableSeats").gte(count));
        if (!seats.isEmpty()) {
            checks.add(Criteria.where("bookedSeats").nin(seats));
        }
        Update u = new Update().inc("availableSeats", -count);
        if (!seats.isEmpty()) {
            u.addToSet("bookedSeats").each(seats.toArray());
        }
        Bus updated = mongoTemplate.findAndModify(
                new Query(new Criteria().andOperator(checks.toArray(Criteria[]::new))),
                u, FindAndModifyOptions.options().returnNew(true), Bus.class
        );
        if (updated == null) {
            throw new BookingConflictException("One or more selected seats are already booked or sold out.");
        }
    }

    private void reserveCabAtomic(String cabId) {
        if (mongoTemplate == null) return;
        Query q = new Query(new Criteria().andOperator(
                Criteria.where("_id").is(cabId),
                Criteria.where("active").is(true),
                Criteria.where("availableSeats").gte(1)
        ));
        Update u = new Update().set("active", false);
        Cab updated = mongoTemplate.findAndModify(q, u, FindAndModifyOptions.options().returnNew(true), Cab.class);
        if (updated == null) {
            throw new BookingConflictException("This cab has just been booked by another traveler.");
        }
    }

    private void reserveRestaurantSlotAtomic(String restaurantId, String date, String time, String table) {
        if (mongoTemplate == null) return;
        String slotKey = date + "|" + time + "|" + table;
        Query q = new Query(new Criteria().andOperator(
                Criteria.where("_id").is(restaurantId),
                Criteria.where("reservedSlots").ne(slotKey)
        ));
        Update u = new Update().addToSet("reservedSlots", slotKey);
        Restaurant updated = mongoTemplate.findAndModify(q, u, FindAndModifyOptions.options().returnNew(true), Restaurant.class);
        if (updated == null) {
            throw new BookingConflictException("Table " + table + " at " + time + " on " + date + " is already reserved.");
        }
    }

    private void restoreInventoryOnCancel(Booking booking) {
        if (mongoTemplate == null || booking.getReferenceId() == null) return;
        if (isGeneratedDemoReference(booking.getReferenceId(), booking.getBookingType())) return;
        String ref = booking.getReferenceId();
        
        // Add a check to ensure restoration only happens if status is CANCELLED
        // This prevents double restoration on repeated cancellation calls
        String currentStatus = booking.getStatus();
        if (!"CANCELLED".equals(currentStatus)) {
            return;
        }
        
        switch (booking.getBookingType()) {
            case "FLIGHT" -> mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(ref)), new Update().inc("availableSeats", booking.getPassengers()), Flight.class);
            case "TRAIN" -> mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(ref)), new Update().inc("availableSeats", booking.getPassengers()), Train.class);
            case "BUS" -> {
                Update u = new Update().inc("availableSeats", booking.getPassengers());
                if (booking.getSelectedSeats() != null && !booking.getSelectedSeats().isEmpty()) {
                    u.pullAll("bookedSeats", booking.getSelectedSeats().toArray());
                }
                mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(ref)), u, Bus.class);
            }
            case "CAB" -> mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(ref)), new Update().set("active", true), Cab.class);
            case "HOTEL" -> mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(ref)), new Update().inc("availableRooms", booking.getRoomsBooked() != null ? booking.getRoomsBooked() : 1), Hotel.class);
            case "RESTAURANT" -> {
                if (booking.getTableNumber() != null && booking.getReservationTime() != null) {
                    String slotKey = booking.getTravelDate() + "|" + booking.getReservationTime() + "|" + booking.getTableNumber();
                    mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(ref)), new Update().pull("reservedSlots", slotKey), Restaurant.class);
                }
            }
            default -> {}
        }
    }

    private double resolveSimpleQuote(Booking booking) {
        if (booking.getPassengers() < 1 || booking.getPassengers() > 9) {
            throw new IllegalArgumentException("Passenger count must be between 1 and 9.");
        }
        return switch (booking.getBookingType()) {
            case "FLIGHT" -> {
                Flight flight = findFlight(booking.getReferenceId());
                booking.setOrigin(flight.getFrom());
                booking.setDestination(flight.getTo());
                booking.setTitle(flight.getAirline() + " · " + flight.getFlightNo());
                yield flight.getPrice() * booking.getPassengers();
            }
            case "HOTEL" -> {
                Hotel hotel = findHotel(booking.getReferenceId());
                booking.setDestination(hotel.getLocation());
                booking.setTitle(hotel.getHotelName());
                long nights = ChronoUnit.DAYS.between(
                        LocalDate.parse(booking.getTravelDate()),
                        LocalDate.parse(booking.getCheckOutDate())
                );
                yield hotel.getPricePerNight() * nights;
            }
            case "TRAIN" -> {
                Train train = findTrain(booking.getReferenceId());
                booking.setOrigin(train.getSource());
                booking.setDestination(train.getDestination());
                booking.setTitle(train.getTrainName());
                yield train.getPrice() * booking.getPassengers();
            }
            case "BUS" -> {
                Bus bus = findBus(booking.getReferenceId());
                booking.setOrigin(bus.getSource());
                booking.setDestination(bus.getDestination());
                booking.setTitle(bus.getOperatorName());
                yield bus.getPrice() * booking.getPassengers();
            }
            default -> throw new IllegalArgumentException("Unsupported booking category.");
        };
    }

    private boolean isGeneratedDemoReference(String referenceId, String type) {
        if (referenceId == null) return false;
        String prefix = switch (type) {
            case "FLIGHT" -> "demo-flight-";
            case "TRAIN" -> "demo-train-";
            case "BUS" -> "demo-bus-";
            case "CAB" -> "demo-cab-";
            case "HOTEL" -> "demo-hotel-";
            case "RESTAURANT" -> "demo-restaurant-";
            default -> null;
        };
        return prefix != null && referenceId.matches(
                java.util.regex.Pattern.quote(prefix) + "[a-z0-9-]+-(0[1-9]|[12][0-9]|30)"
        );
    }

    private void applyGeneratedDemoBooking(Booking booking) {
        String type = booking.getBookingType();
        int index = Integer.parseInt(booking.getReferenceId().substring(booking.getReferenceId().length() - 2)) - 1;
        int rooms = booking.getRoomsBooked() != null
                ? booking.getRoomsBooked()
                : (booking.getRooms() != null ? booking.getRooms() : 1);
        long nights = "HOTEL".equals(type)
                ? ChronoUnit.DAYS.between(
                        LocalDate.parse(booking.getTravelDate()),
                        LocalDate.parse(booking.getCheckOutDate())
                )
                : 1;
        int requestedUnits = switch (type) {
            case "FLIGHT", "TRAIN" -> booking.getPassengers();
            case "BUS" -> booking.getSelectedSeats() == null || booking.getSelectedSeats().isEmpty()
                    ? booking.getPassengers()
                    : booking.getSelectedSeats().size();
            case "CAB", "RESTAURANT" -> 1;
            case "HOTEL" -> Math.toIntExact(Math.max(1, nights) * rooms);
            default -> throw new IllegalArgumentException("Unsupported demo booking category.");
        };
        int capacityRequested = switch (type) {
            case "FLIGHT", "TRAIN" -> booking.getPassengers();
            case "BUS" -> requestedUnits;
            case "CAB", "RESTAURANT" -> booking.getPassengers();
            case "HOTEL" -> rooms;
            default -> 0;
        };

        int capacity = switch (type) {
            case "FLIGHT" -> 4 + index % 21;
            case "TRAIN" -> 8 + index % 48;
            case "BUS" -> 4 + index % 31;
            case "CAB" -> new int[]{4, 4, 6, 4, 6}[index % 5];
            case "HOTEL" -> 2 + index % 12;
            case "RESTAURANT" -> 2 + index % 7;
            default -> 0;
        };
        if (capacityRequested > capacity) {
            throw new BookingConflictException("The selected SAMPLE / DEMO listing does not have enough capacity.");
        }
        if ("HOTEL".equals(type)) {
            booking.setRooms(rooms);
            booking.setRoomsBooked(rooms);
        }

        double unitPrice = switch (type) {
            case "FLIGHT" -> 2400 + index * 185;
            case "TRAIN" -> 350 + index * 92;
            case "BUS" -> 480 + index * 115;
            case "CAB" -> 700 + index * 140;
            case "HOTEL" -> {
                boolean deluxe = booking.getRoomTypeName() != null
                        && booking.getRoomTypeName().toLowerCase(Locale.ROOT).contains("deluxe");
                yield deluxe ? 2600 + index * 350 : 1800 + index * 315;
            }
            case "RESTAURANT" -> index % 3 == 0 ? 0 : 99 + (index % 5) * 50;
            default -> throw new IllegalArgumentException("Unsupported demo booking category.");
        };
        double baseAmount = Math.round(unitPrice * requestedUnits * 100.0) / 100.0;
        booking.setBaseAmount(baseAmount);
        booking.setTaxAmount(0.0);
        booking.setFeeAmount(0.0);
        booking.setChargesAmount(0.0);
        booking.setAddonAmount(0.0);
        booking.setExtrasAmount(0.0);
        booking.setPricingStatus("DEMO_ESTIMATE");
        booking.setDataSource("DEMO_DATA");
        booking.setPrice(applyPromotion(baseAmount, booking));
        booking.setStatus("RESTAURANT".equals(type) && baseAmount == 0 ? "CONFIRMED" : "REQUESTED");
        booking.setPaymentStatus("RESTAURANT".equals(type) && baseAmount == 0 ? "NOT_APPLICABLE" : "UNPAID");
        if (booking.getTitle() == null || booking.getTitle().isBlank()) {
            booking.setTitle("Sample " + type.toLowerCase(Locale.ROOT) + " listing");
        }
        if ("TRAIN".equals(type)) {
            booking.setPnrDemo("DEMO-" + String.format("%010d", Math.abs(UUID.randomUUID().getLeastSignificantBits()) % 10_000_000_000L));
        }
        if ("BUS".equals(type) && booking.getSelectedSeats() != null && !booking.getSelectedSeats().isEmpty()) {
            booking.setPassengers(booking.getSelectedSeats().size());
            booking.setSeatOrRoom(String.join(", ", booking.getSelectedSeats()));
        }
        if ("RESTAURANT".equals(type) && booking.getTableNumber() != null && booking.getReservationTime() != null) {
            booking.setSeatOrRoom("Table " + booking.getTableNumber() + " · " + booking.getReservationTime());
        }
    }

    private void validateDates(Booking booking) {
        try {
            LocalDate travelDate = LocalDate.parse(booking.getTravelDate());
            if (travelDate.isBefore(LocalDate.now(SearchInputValidator.IST_ZONE))) {
                throw new IllegalArgumentException("Travel date cannot be in the past.");
            }
            if ("HOTEL".equals(booking.getBookingType())) {
                if (booking.getCheckOutDate() == null) {
                    throw new IllegalArgumentException("Hotel requests require a check-out date.");
                }
                LocalDate checkOutDate = LocalDate.parse(booking.getCheckOutDate());
                if (!checkOutDate.isAfter(travelDate)) {
                    throw new IllegalArgumentException("Hotel check-out must be after check-in.");
                }
            }
        } catch (DateTimeParseException exception) {
            throw new IllegalArgumentException("Travel dates must use YYYY-MM-DD format.");
        }
    }

    private double applyPromotion(double price, Booking booking) {
        String code = booking.getPromoCode();
        if (code == null || code.isBlank()) {
            return price;
        }
        double discount = switch (code.toUpperCase(Locale.ROOT)) {
            case "SKYFIRST" -> {
                if (!"FLIGHT".equals(booking.getBookingType())) {
                    throw new IllegalArgumentException("SKYFIRST is only valid for flight requests.");
                }
                yield 0.12;
            }
            case "STAYSOFT" -> {
                if (!"HOTEL".equals(booking.getBookingType())) {
                    throw new IllegalArgumentException("STAYSOFT is only valid for hotel requests.");
                }
                yield 0.15;
            }
            case "ORBIT20" -> 0.10;
            default -> throw new IllegalArgumentException("The promotion code is not valid.");
        };
        booking.setPromoCode(code.toUpperCase(Locale.ROOT));
        return Math.round(price * (1 - discount) * 100.0) / 100.0;
    }

    private Flight findFlight(String id) {
        if (id == null || id.isBlank()) throw new ResourceNotFoundException("Flight listing was not found.");
        return flightRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Flight listing was not found."));
    }

    private Hotel findHotel(String id) {
        if (id == null || id.isBlank()) throw new ResourceNotFoundException("Hotel listing was not found.");
        return hotelRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Hotel listing was not found."));
    }

    private Train findTrain(String id) {
        if (id == null || id.isBlank()) throw new ResourceNotFoundException("Train listing was not found.");
        return trainRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Train listing was not found."));
    }

    private Bus findBus(String id) {
        if (id == null || id.isBlank()) throw new ResourceNotFoundException("Bus listing was not found.");
        return busRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Bus listing was not found."));
    }

    private Cab findCab(String id) {
        if (cabRepository == null || id == null || id.isBlank()) throw new ResourceNotFoundException("Cab listing was not found.");
        return cabRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Cab listing was not found."));
    }

    private Restaurant findRestaurant(String id) {
        if (restaurantRepository == null || id == null || id.isBlank()) throw new ResourceNotFoundException("Restaurant listing was not found.");
        return restaurantRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Restaurant listing was not found."));
    }

    private String clean(String value) {
        return value == null ? null : value.trim();
    }
}
