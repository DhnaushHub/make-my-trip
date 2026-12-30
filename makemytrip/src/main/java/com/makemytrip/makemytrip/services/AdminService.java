package com.makemytrip.makemytrip.services;

import com.makemytrip.makemytrip.controllers.dto.AdminAuditLogResponse;
import com.makemytrip.makemytrip.controllers.dto.AdminBookingResponse;
import com.makemytrip.makemytrip.controllers.dto.AdminUserResponse;
import com.makemytrip.makemytrip.controllers.dto.PaginatedResponse;
import com.makemytrip.makemytrip.models.*;
import com.makemytrip.makemytrip.repositories.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class AdminService {

    private static final Logger logger = LoggerFactory.getLogger(AdminService.class);
    private static final int MAX_PAGE_SIZE = 100;
    private static final Set<String> ADMIN_SORT_FIELDS = Set.of(
            "createdAt", "updatedAt", "timestamp", "name", "email", "roll", "active", "status",
            "bookingReference", "bookingType", "travelDate", "price", "flightNo", "airline", "from", "to",
            "trainNumber", "trainName", "source", "destination", "operatorName", "busNumber", "providerName",
            "vehicleType", "hotelName", "location", "restaurantName", "city", "state", "district", "category",
            "serviceType", "effectiveFrom", "effectiveUntil"
    );

    private final AdminAuditLogRepository auditLogRepository;
    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;
    private final FlightRepository flightRepository;
    private final TrainRepository trainRepository;
    private final BusRepository busRepository;
    private final CabRepository cabRepository;
    private final HotelRepository hotelRepository;
    private final RestaurantRepository restaurantRepository;
    private final TourismDestinationRepository destinationRepository;
    private final PricingConfigurationRepository pricingConfigurationRepository;
    private final MongoTemplate mongoTemplate;

    public AdminService(
            AdminAuditLogRepository auditLogRepository,
            UserRepository userRepository,
            BookingRepository bookingRepository,
            FlightRepository flightRepository,
            TrainRepository trainRepository,
            BusRepository busRepository,
            CabRepository cabRepository,
            HotelRepository hotelRepository,
            RestaurantRepository restaurantRepository,
            TourismDestinationRepository destinationRepository,
            PricingConfigurationRepository pricingConfigurationRepository,
            MongoTemplate mongoTemplate
    ) {
        this.auditLogRepository = auditLogRepository;
        this.userRepository = userRepository;
        this.bookingRepository = bookingRepository;
        this.flightRepository = flightRepository;
        this.trainRepository = trainRepository;
        this.busRepository = busRepository;
        this.cabRepository = cabRepository;
        this.hotelRepository = hotelRepository;
        this.restaurantRepository = restaurantRepository;
        this.destinationRepository = destinationRepository;
        this.pricingConfigurationRepository = pricingConfigurationRepository;
        this.mongoTemplate = mongoTemplate;
    }

    public String getCurrentAdminId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null ? auth.getName() : null;
    }

    private String getCurrentAdminEmail() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof User) {
            return ((User) auth.getPrincipal()).getEmail();
        }
        return null;
    }

    private String getClientIp(HttpServletRequest request) {
        String ip = request.getHeader("X-Forwarded-For");
        if (ip == null || ip.isEmpty()) {
            ip = request.getHeader("X-Real-IP");
        }
        if (ip == null || ip.isEmpty()) {
            ip = request.getRemoteAddr();
        }
        return ip;
    }

    public void logAudit(String actionType, String entityType, String entityId, String entityName,
                          String changeSummary, String actionResult, HttpServletRequest request) {
        AdminAuditLog log = new AdminAuditLog();
        log.setAdminUserId(getCurrentAdminId());
        log.setAdminUserEmail(getCurrentAdminEmail());
        log.setActionType(actionType);
        log.setEntityType(entityType);
        log.setEntityId(entityId);
        log.setEntityName(entityName);
        log.setChangeSummary(changeSummary);
        log.setActionResult(actionResult);
        log.setIpAddress(getClientIp(request));
        auditLogRepository.save(log);
        
        // Also log to application log for immediate visibility
        logger.info("Admin audit: {} {} {} - {} - {} from {}", 
                actionType, entityType, entityName, changeSummary, actionResult, getClientIp(request));
    }

    private Pageable validateAndCreatePageable(int page, int size, String sortBy, String sortDirection) {
        int validatedPage = Math.max(0, page);
        int validatedSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);
        Sort.Direction direction = "desc".equalsIgnoreCase(sortDirection) ? Sort.Direction.DESC : Sort.Direction.ASC;
        String requestedSort = sortBy == null || sortBy.isBlank() ? "createdAt" : sortBy.trim();
        String validatedSortBy = ADMIN_SORT_FIELDS.contains(requestedSort) ? requestedSort : "createdAt";
        return PageRequest.of(validatedPage, validatedSize, Sort.by(direction, validatedSortBy));
    }

    public Map<String, Object> getDashboardStats() {
        List<Booking> allBookings = bookingRepository.findAll();
        Map<String, Long> byStatus = new java.util.LinkedHashMap<>();
        Map<String, Long> byType = new java.util.LinkedHashMap<>();
        double totalDemoValue = 0;
        for (Booking b : allBookings) {
            byStatus.merge(b.getStatus() == null ? "UNKNOWN" : b.getStatus(), 1L, Long::sum);
            byType.merge(b.getBookingType() == null ? "OTHER" : b.getBookingType(), 1L, Long::sum);
            if (!"CANCELLED".equalsIgnoreCase(b.getStatus())) totalDemoValue += b.getPrice();
        }

        Map<String, Object> stats = new java.util.LinkedHashMap<>();
        stats.put("users", userRepository.count());
        stats.put("bookings", allBookings.size());
        stats.put("destinations", destinationRepository.count());
        stats.put("flights", flightRepository.count());
        stats.put("trains", trainRepository.count());
        stats.put("buses", busRepository.count());
        stats.put("cabs", cabRepository.count());
        stats.put("hotels", hotelRepository.count());
        stats.put("restaurants", restaurantRepository.count());
        stats.put("bookingsByStatus", byStatus);
        stats.put("bookingsByType", byType);
        stats.put("totalDemoVolumeInr", Math.round(totalDemoValue * 100.0) / 100.0);
        stats.put("pendingBookings", byStatus.getOrDefault("REQUESTED", 0L) + byStatus.getOrDefault("PENDING", 0L));
        stats.put("confirmedBookings", byStatus.getOrDefault("CONFIRMED", 0L) + byStatus.getOrDefault("DEMO_CONFIRMED", 0L));
        stats.put("cancelledBookings", byStatus.getOrDefault("CANCELLED", 0L));
        return stats;
    }

    public PaginatedResponse<AdminUserResponse> getUsersPaginated(int page, int size, String search, String sortBy, String sortDirection) {
        Pageable pageable = validateAndCreatePageable(page, size, sortBy, sortDirection);
        Page<User> userPage;
        if (search != null && !search.isBlank()) {
            userPage = userRepository.findByNameContainingIgnoreCaseOrEmailContainingIgnoreCase(search, search, pageable);
        } else {
            userPage = userRepository.findAll(pageable);
        }
        List<AdminUserResponse> responses = userPage.getContent().stream().map(user -> {
            long bookingCount = bookingRepository.countByUserId(user.getId());
            return new AdminUserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getCountryCode(),
                user.getPhone(),
                user.getCountry(),
                user.getState(),
                user.getDistrict(),
                user.getRoll() != null ? user.getRoll() : "USER",
                user.isEmailVerified(),
                user.isMobileVerified(),
                user.getCreatedAt(),
                user.getUpdatedAt(),
                bookingCount,
                user.isActive()
            );
        }).collect(Collectors.toList());
        return PaginatedResponse.of(responses, userPage.getNumber(), userPage.getSize(), userPage.getTotalElements());
    }

    public List<AdminUserResponse> getAllUsers() {
        List<User> users = userRepository.findAll();
        return users.stream().map(user -> {
            long bookingCount = bookingRepository.countByUserId(user.getId());
            return new AdminUserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getCountryCode(),
                user.getPhone(),
                user.getCountry(),
                user.getState(),
                user.getDistrict(),
                user.getRoll() != null ? user.getRoll() : "USER",
                user.isEmailVerified(),
                user.isMobileVerified(),
                user.getCreatedAt(),
                user.getUpdatedAt(),
                bookingCount,
                user.isActive()
            );
        }).collect(Collectors.toList());
    }

    public PaginatedResponse<AdminBookingResponse> getBookingsPaginated(int page, int size, String status, String type, String sortBy, String sortDirection) {
        Pageable pageable = validateAndCreatePageable(page, size, sortBy, sortDirection);
        Page<Booking> bookingPage;
        if (status != null && !status.isBlank() && type != null && !type.isBlank()) {
            bookingPage = bookingRepository.findByStatusAndBookingType(status, type, pageable);
        } else if (status != null && !status.isBlank()) {
            bookingPage = bookingRepository.findByStatus(status, pageable);
        } else if (type != null && !type.isBlank()) {
            bookingPage = bookingRepository.findByBookingType(type, pageable);
        } else {
            bookingPage = bookingRepository.findAll(pageable);
        }
        List<AdminBookingResponse> responses = bookingPage.getContent().stream().map(b -> new AdminBookingResponse(
            b.getId(),
            b.getBookingReference(),
            b.getUserId(),
            b.getBookingType(),
            b.getOrigin(),
            b.getDestination(),
            b.getTravelDate(),
            b.getCheckOutDate(),
            b.getPassengers(),
            b.getPrice(),
            b.getStatus(),
            b.getPaymentStatus(),
            b.getLeadPassengerName(),
            b.getTravelClass(),
            b.getCreatedAt(),
            b.getUpdatedAt(),
            b.getDataSource()
        )).collect(Collectors.toList());
        return PaginatedResponse.of(responses, bookingPage.getNumber(), bookingPage.getSize(), bookingPage.getTotalElements());
    }

    public List<AdminBookingResponse> getAllBookings() {
        List<Booking> bookings = bookingRepository.findAll();
        return bookings.stream().map(b -> new AdminBookingResponse(
            b.getId(),
            b.getBookingReference(),
            b.getUserId(),
            b.getBookingType(),
            b.getOrigin(),
            b.getDestination(),
            b.getTravelDate(),
            b.getCheckOutDate(),
            b.getPassengers(),
            b.getPrice(),
            b.getStatus(),
            b.getPaymentStatus(),
            b.getLeadPassengerName(),
            b.getTravelClass(),
            b.getCreatedAt(),
            b.getUpdatedAt(),
            b.getDataSource()
        )).collect(Collectors.toList());
    }

    public Booking updateBookingStatus(String bookingId, String newStatus, HttpServletRequest request) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found"));

        String oldStatus = booking.getStatus();
        booking.setStatus(newStatus);
        booking.setUpdatedAt(java.time.LocalDateTime.now());
        Booking saved = bookingRepository.save(booking);

        logAudit("BOOKING_STATUS_UPDATE", "BOOKING", bookingId,
                booking.getBookingReference() != null ? booking.getBookingReference() : bookingId,
                String.format("Status changed from %s to %s", oldStatus, newStatus),
                "SUCCESS", request);

        return saved;
    }

    public User updateUserRole(String userId, String newRole, HttpServletRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        if (newRole == null || !("USER".equalsIgnoreCase(newRole) || "ADMIN".equalsIgnoreCase(newRole))) {
            throw new IllegalArgumentException("Role must be USER or ADMIN.");
        }

        String normalizedRole = newRole.trim().toUpperCase(Locale.ROOT);
        String oldRole = user.getRoll() != null ? user.getRoll() : "USER";
        if (user.isActive() && "ADMIN".equalsIgnoreCase(oldRole) && !"ADMIN".equals(normalizedRole)) {
            ensureAnotherActiveAdminExists(userId);
        }
        user.setRoll(normalizedRole);
        user.setUpdatedAt(Instant.now());
        User saved = userRepository.save(user);

        logAudit("USER_ROLE_UPDATE", "USER", userId, user.getEmail(),
                String.format("Role changed from %s to %s", oldRole, normalizedRole),
                "SUCCESS", request);

        return saved;
    }

    public User deactivateUser(String userId, HttpServletRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        if (user.isActive() && "ADMIN".equalsIgnoreCase(user.getRoll())) {
            ensureAnotherActiveAdminExists(userId);
        }
        user.setActive(false);
        user.setUpdatedAt(Instant.now());
        User saved = userRepository.save(user);
        logAudit("USER_DEACTIVATE", "USER", userId, user.getEmail(),
                "User account deactivated; bookings and account history retained.",
                "SUCCESS", request);
        return saved;
    }

    public User reactivateUser(String userId, HttpServletRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        user.setActive(true);
        user.setUpdatedAt(Instant.now());
        User saved = userRepository.save(user);
        logAudit("USER_REACTIVATE", "USER", userId, user.getEmail(),
                "User account reactivated.", "SUCCESS", request);
        return saved;
    }

    private void ensureAnotherActiveAdminExists(String excludedUserId) {
        boolean anotherAdminExists = userRepository.findAll().stream()
                .anyMatch(candidate -> !excludedUserId.equals(candidate.getId())
                        && candidate.isActive()
                        && "ADMIN".equalsIgnoreCase(candidate.getRoll()));
        if (!anotherAdminExists) {
            throw new IllegalStateException("The last active admin account cannot be demoted or deactivated.");
        }
    }

    public List<AdminAuditLogResponse> getAuditLogs() {
        List<AdminAuditLog> logs = auditLogRepository.findTop100ByOrderByTimestampDesc();
        return logs.stream().map(log -> new AdminAuditLogResponse(
            log.getId(),
            log.getAdminUserId(),
            log.getAdminUserEmail(),
            log.getActionType(),
            log.getEntityType(),
            log.getEntityId(),
            log.getEntityName(),
            log.getChangeSummary(),
            log.getActionResult(),
            log.getTimestamp()
        )).collect(Collectors.toList());
    }

    public PaginatedResponse<AdminAuditLogResponse> getAuditLogsPaginated(int page, int size, String sortBy, String sortDirection) {
        Pageable pageable = validateAndCreatePageable(page, size, sortBy, sortDirection);
        Page<AdminAuditLog> logPage = auditLogRepository.findAll(pageable);
        List<AdminAuditLogResponse> responses = logPage.getContent().stream().map(log -> new AdminAuditLogResponse(
            log.getId(),
            log.getAdminUserId(),
            log.getAdminUserEmail(),
            log.getActionType(),
            log.getEntityType(),
            log.getEntityId(),
            log.getEntityName(),
            log.getChangeSummary(),
            log.getActionResult(),
            log.getTimestamp()
        )).collect(Collectors.toList());
        return PaginatedResponse.of(responses, logPage.getNumber(), logPage.getSize(), logPage.getTotalElements());
    }

    public List<AdminAuditLogResponse> getAuditLogsByUser(String adminUserId) {
        List<AdminAuditLog> logs = auditLogRepository.findByAdminUserIdOrderByTimestampDesc(adminUserId);
        return logs.stream().map(log -> new AdminAuditLogResponse(
            log.getId(),
            log.getAdminUserId(),
            log.getAdminUserEmail(),
            log.getActionType(),
            log.getEntityType(),
            log.getEntityId(),
            log.getEntityName(),
            log.getChangeSummary(),
            log.getActionResult(),
            log.getTimestamp()
        )).collect(Collectors.toList());
    }

    // Soft delete methods
    public Flight softDeleteFlight(String id, HttpServletRequest request) {
        Flight flight = flightRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Flight not found"));
        flight.setActive(false);
        Flight saved = flightRepository.save(flight);
        logAudit("FLIGHT_SOFT_DELETE", "FLIGHT", id, flight.getFlightNo(),
                "Flight deactivated (soft delete)",
                "SUCCESS", request);
        return saved;
    }

    public Flight reactivateFlight(String id, HttpServletRequest request) {
        Flight flight = flightRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Flight not found"));
        flight.setActive(true);
        Flight saved = flightRepository.save(flight);
        logAudit("FLIGHT_REACTIVATE", "FLIGHT", id, flight.getFlightNo(),
                "Flight reactivated",
                "SUCCESS", request);
        return saved;
    }

    public Train softDeleteTrain(String id, HttpServletRequest request) {
        Train train = trainRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Train not found"));
        train.setActive(false);
        Train saved = trainRepository.save(train);
        logAudit("TRAIN_SOFT_DELETE", "TRAIN", id, train.getTrainNumber(),
                "Train deactivated (soft delete)",
                "SUCCESS", request);
        return saved;
    }

    public Train reactivateTrain(String id, HttpServletRequest request) {
        Train train = trainRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Train not found"));
        train.setActive(true);
        Train saved = trainRepository.save(train);
        logAudit("TRAIN_REACTIVATE", "TRAIN", id, train.getTrainNumber(),
                "Train reactivated",
                "SUCCESS", request);
        return saved;
    }

    public Bus softDeleteBus(String id, HttpServletRequest request) {
        Bus bus = busRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Bus not found"));
        bus.setActive(false);
        Bus saved = busRepository.save(bus);
        logAudit("BUS_SOFT_DELETE", "BUS", id, bus.getOperatorName(),
                "Bus deactivated (soft delete)",
                "SUCCESS", request);
        return saved;
    }

    public Bus reactivateBus(String id, HttpServletRequest request) {
        Bus bus = busRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Bus not found"));
        bus.setActive(true);
        Bus saved = busRepository.save(bus);
        logAudit("BUS_REACTIVATE", "BUS", id, bus.getOperatorName(),
                "Bus reactivated",
                "SUCCESS", request);
        return saved;
    }

    public Cab softDeleteCab(String id, HttpServletRequest request) {
        Cab cab = cabRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Cab not found"));
        cab.setActive(false);
        Cab saved = cabRepository.save(cab);
        logAudit("CAB_SOFT_DELETE", "CAB", id, cab.getProviderName(),
                "Cab deactivated",
                "SUCCESS", request);
        return saved;
    }

    public Cab reactivateCab(String id, HttpServletRequest request) {
        Cab cab = cabRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Cab not found"));
        cab.setActive(true);
        Cab saved = cabRepository.save(cab);
        logAudit("CAB_REACTIVATE", "CAB", id, cab.getProviderName(),
                "Cab reactivated",
                "SUCCESS", request);
        return saved;
    }

    public Hotel softDeleteHotel(String id, HttpServletRequest request) {
        Hotel hotel = hotelRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Hotel not found"));
        hotel.setActive(false);
        Hotel saved = hotelRepository.save(hotel);
        logAudit("HOTEL_SOFT_DELETE", "HOTEL", id, hotel.getHotelName(),
                "Hotel deactivated (soft delete)",
                "SUCCESS", request);
        return saved;
    }

    public Hotel reactivateHotel(String id, HttpServletRequest request) {
        Hotel hotel = hotelRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Hotel not found"));
        hotel.setActive(true);
        Hotel saved = hotelRepository.save(hotel);
        logAudit("HOTEL_REACTIVATE", "HOTEL", id, hotel.getHotelName(),
                "Hotel reactivated",
                "SUCCESS", request);
        return saved;
    }

    public Restaurant softDeleteRestaurant(String id, HttpServletRequest request) {
        Restaurant restaurant = restaurantRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Restaurant not found"));
        restaurant.setActive(false);
        Restaurant saved = restaurantRepository.save(restaurant);
        logAudit("RESTAURANT_SOFT_DELETE", "RESTAURANT", id, restaurant.getRestaurantName(),
                "Restaurant deactivated",
                "SUCCESS", request);
        return saved;
    }

    public Restaurant reactivateRestaurant(String id, HttpServletRequest request) {
        Restaurant restaurant = restaurantRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Restaurant not found"));
        restaurant.setActive(true);
        Restaurant saved = restaurantRepository.save(restaurant);
        logAudit("RESTAURANT_REACTIVATE", "RESTAURANT", id, restaurant.getRestaurantName(),
                "Restaurant reactivated",
                "SUCCESS", request);
        return saved;
    }

    public TourismDestination softDeleteDestination(String id, HttpServletRequest request) {
        TourismDestination destination = destinationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Destination not found"));
        destination.setActive(false);
        TourismDestination saved = destinationRepository.save(destination);
        logAudit("DESTINATION_SOFT_DELETE", "DESTINATION", id, destination.getName(),
                "Destination deactivated",
                "SUCCESS", request);
        return saved;
    }

    public TourismDestination reactivateDestination(String id, HttpServletRequest request) {
        TourismDestination destination = destinationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Destination not found"));
        destination.setActive(true);
        TourismDestination saved = destinationRepository.save(destination);
        logAudit("DESTINATION_REACTIVATE", "DESTINATION", id, destination.getName(),
                "Destination reactivated",
                "SUCCESS", request);
        return saved;
    }

    // Pricing configuration management
    public List<PricingConfiguration> getAllPricingConfigurations() {
        return pricingConfigurationRepository.findAll();
    }

    public List<PricingConfiguration> getActivePricingConfigurations() {
        return pricingConfigurationRepository.findByActiveTrue();
    }

    public PricingConfiguration getPricingConfiguration(String serviceType) {
        return pricingConfigurationRepository.findByServiceTypeIgnoreCaseAndActiveTrueOrderByEffectiveFromDesc(serviceType)
                .stream()
                .findFirst()
                .orElse(null);
    }

    public PricingConfiguration getPricingConfigurationById(String id) {
        return pricingConfigurationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Pricing configuration not found"));
    }

    public PricingConfiguration createPricingConfiguration(PricingConfiguration config, HttpServletRequest request) {
        config.setId(null);
        config.setServiceType(config.getServiceType().trim().toLowerCase(Locale.ROOT));
        if (config.isActive()) {
            deactivateOtherActivePricingConfigurations(config.getServiceType(), null, request);
        }
        config.setCreatedAt(Instant.now());
        config.setUpdatedAt(config.getCreatedAt());
        PricingConfiguration saved = pricingConfigurationRepository.save(config);
        logAudit("PRICING_CONFIG_CREATE", "PRICING_CONFIG", saved.getId(), config.getServiceType(),
                "Created pricing configuration for " + config.getServiceType(),
                "SUCCESS", request);
        return saved;
    }

    public PricingConfiguration updatePricingConfiguration(String id, PricingConfiguration updates, HttpServletRequest request) {
        PricingConfiguration existing = pricingConfigurationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Pricing configuration not found"));
        
        String summary = "Updated pricing configuration for " + existing.getServiceType();
        
        if (updates.getTaxPercentage() != null) {
            existing.setTaxPercentage(updates.getTaxPercentage());
            summary += " (tax: " + updates.getTaxPercentage() + "%)";
        }
        if (updates.getFixedCharge() != null) {
            existing.setFixedCharge(updates.getFixedCharge());
            summary += " (fixed: ₹" + updates.getFixedCharge() + ")";
        }
        if (updates.getCancellationPercentage() != null) {
            existing.setCancellationPercentage(updates.getCancellationPercentage());
            summary += " (cancellation: " + updates.getCancellationPercentage() + "%)";
        }
        if (updates.isActive() != existing.isActive()) {
            if (updates.isActive()) {
                deactivateOtherActivePricingConfigurations(existing.getServiceType(), id, request);
            }
            existing.setActive(updates.isActive());
            summary += " (active: " + updates.isActive() + ")";
        }
        
        existing.setUpdatedAt(Instant.now());
        PricingConfiguration saved = pricingConfigurationRepository.save(existing);
        
        logAudit("PRICING_CONFIG_UPDATE", "PRICING_CONFIG", id, existing.getServiceType(),
                summary,
                "SUCCESS", request);
        
        return saved;
    }

    private void deactivateOtherActivePricingConfigurations(String serviceType, String excludedId, HttpServletRequest request) {
        for (PricingConfiguration other : pricingConfigurationRepository.findByServiceTypeIgnoreCaseAndActiveTrue(serviceType)) {
            if (java.util.Objects.equals(other.getId(), excludedId)) {
                continue;
            }
            other.setActive(false);
            other.setUpdatedAt(Instant.now());
            pricingConfigurationRepository.save(other);
            logAudit("PRICING_CONFIG_DEACTIVATE", "PRICING_CONFIG", other.getId(), other.getServiceType(),
                    "Pricing configuration deactivated because a replacement was activated.",
                    "SUCCESS", request);
        }
    }

    public void deletePricingConfiguration(String id, HttpServletRequest request) {
        PricingConfiguration config = pricingConfigurationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Pricing configuration not found"));
        config.setActive(false);
        config.setUpdatedAt(Instant.now());
        pricingConfigurationRepository.save(config);
        logAudit("PRICING_CONFIG_DEACTIVATE", "PRICING_CONFIG", id, config.getServiceType(),
                "Pricing configuration deactivated; configuration history retained.",
                "SUCCESS", request);
    }

    // Server-side pagination methods for all entities
    public PaginatedResponse<Flight> getFlightsPaginated(int page, int size, String search, String sortBy, String sortDirection) {
        Pageable pageable = validateAndCreatePageable(page, size, sortBy, sortDirection);
        Page<Flight> flightPage;
        if (search != null && !search.isBlank()) {
            flightPage = flightRepository.findByFlightNoContainingIgnoreCaseOrAirlineContainingIgnoreCaseOrFromContainingIgnoreCaseOrToContainingIgnoreCase(
                    search, search, search, search, pageable);
        } else {
            flightPage = flightRepository.findAll(pageable);
        }
        return PaginatedResponse.of(flightPage.getContent(), flightPage.getNumber(), flightPage.getSize(), flightPage.getTotalElements());
    }

    public PaginatedResponse<Train> getTrainsPaginated(int page, int size, String search, String sortBy, String sortDirection) {
        Pageable pageable = validateAndCreatePageable(page, size, sortBy, sortDirection);
        Page<Train> trainPage;
        if (search != null && !search.isBlank()) {
            trainPage = trainRepository.findByTrainNumberContainingIgnoreCaseOrTrainNameContainingIgnoreCaseOrSourceContainingIgnoreCaseOrDestinationContainingIgnoreCase(
                    search, search, search, search, pageable);
        } else {
            trainPage = trainRepository.findAll(pageable);
        }
        return PaginatedResponse.of(trainPage.getContent(), trainPage.getNumber(), trainPage.getSize(), trainPage.getTotalElements());
    }

    public PaginatedResponse<Bus> getBusesPaginated(int page, int size, String search, String sortBy, String sortDirection) {
        Pageable pageable = validateAndCreatePageable(page, size, sortBy, sortDirection);
        Page<Bus> busPage;
        if (search != null && !search.isBlank()) {
            busPage = busRepository.findByOperatorNameContainingIgnoreCaseOrBusNumberContainingIgnoreCaseOrSourceContainingIgnoreCaseOrDestinationContainingIgnoreCase(
                    search, search, search, search, pageable);
        } else {
            busPage = busRepository.findAll(pageable);
        }
        return PaginatedResponse.of(busPage.getContent(), busPage.getNumber(), busPage.getSize(), busPage.getTotalElements());
    }

    public PaginatedResponse<Cab> getCabsPaginated(int page, int size, String search, String sortBy, String sortDirection) {
        Pageable pageable = validateAndCreatePageable(page, size, sortBy, sortDirection);
        Page<Cab> cabPage;
        if (search != null && !search.isBlank()) {
            cabPage = cabRepository.findByProviderNameContainingIgnoreCaseOrVehicleTypeContainingIgnoreCaseOrSourceContainingIgnoreCaseOrDestinationContainingIgnoreCase(
                    search, search, search, search, pageable);
        } else {
            cabPage = cabRepository.findAll(pageable);
        }
        return PaginatedResponse.of(cabPage.getContent(), cabPage.getNumber(), cabPage.getSize(), cabPage.getTotalElements());
    }

    public PaginatedResponse<Hotel> getHotelsPaginated(int page, int size, String search, String sortBy, String sortDirection) {
        Pageable pageable = validateAndCreatePageable(page, size, sortBy, sortDirection);
        Page<Hotel> hotelPage;
        if (search != null && !search.isBlank()) {
            hotelPage = hotelRepository.findByHotelNameContainingIgnoreCaseOrLocationContainingIgnoreCase(
                    search, search, pageable);
        } else {
            hotelPage = hotelRepository.findAll(pageable);
        }
        return PaginatedResponse.of(hotelPage.getContent(), hotelPage.getNumber(), hotelPage.getSize(), hotelPage.getTotalElements());
    }

    public PaginatedResponse<Restaurant> getRestaurantsPaginated(int page, int size, String search, String sortBy, String sortDirection) {
        Pageable pageable = validateAndCreatePageable(page, size, sortBy, sortDirection);
        Page<Restaurant> restaurantPage;
        if (search != null && !search.isBlank()) {
            restaurantPage = restaurantRepository.findByRestaurantNameContainingIgnoreCaseOrCityContainingIgnoreCaseOrCuisineContainingIgnoreCase(
                    search, search, search, pageable);
        } else {
            restaurantPage = restaurantRepository.findAll(pageable);
        }
        return PaginatedResponse.of(restaurantPage.getContent(), restaurantPage.getNumber(), restaurantPage.getSize(), restaurantPage.getTotalElements());
    }

    public PaginatedResponse<TourismDestination> getDestinationsPaginated(int page, int size, String search, String state, String category, String sortBy, String sortDirection) {
        return getDestinationsPaginated(page, size, search, state, null, category, sortBy, sortDirection);
    }

    public PaginatedResponse<TourismDestination> getDestinationsPaginated(int page, int size, String search, String state, String district, String category, String sortBy, String sortDirection) {
        Pageable pageable = validateAndCreatePageable(page, size, sortBy, sortDirection);
        List<Criteria> filters = new ArrayList<>();
        if (search != null && !search.isBlank()) filters.add(Criteria.where("name").regex(Pattern.quote(search.trim()), "i"));
        if (state != null && !state.isBlank()) filters.add(Criteria.where("state").regex("^" + Pattern.quote(state.trim()) + "$", "i"));
        if (district != null && !district.isBlank()) filters.add(Criteria.where("district").regex("^" + Pattern.quote(district.trim()) + "$", "i"));
        if (category != null && !category.isBlank()) filters.add(Criteria.where("category").regex("^" + Pattern.quote(category.trim()) + "$", "i"));

        Query countQuery = new Query();
        Query pageQuery = new Query();
        if (!filters.isEmpty()) {
            Criteria combined = new Criteria().andOperator(filters.toArray(Criteria[]::new));
            countQuery.addCriteria(combined);
            pageQuery.addCriteria(combined);
        }
        long totalRecords = mongoTemplate.count(countQuery, TourismDestination.class);
        List<TourismDestination> items = mongoTemplate.find(pageQuery.with(pageable), TourismDestination.class);
        return PaginatedResponse.of(items, pageable.getPageNumber(), pageable.getPageSize(), totalRecords);
    }
}
