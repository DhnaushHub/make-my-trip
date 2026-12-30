package com.makemytrip.makemytrip.controllers;

import com.makemytrip.makemytrip.controllers.dto.AdminAuditLogResponse;
import com.makemytrip.makemytrip.controllers.dto.AdminBookingResponse;
import com.makemytrip.makemytrip.controllers.dto.AdminUserResponse;
import com.makemytrip.makemytrip.controllers.dto.PaginatedResponse;
import com.makemytrip.makemytrip.controllers.dto.PricingConfigUpdateRequest;
import com.makemytrip.makemytrip.models.*;
import com.makemytrip.makemytrip.repositories.*;
import com.makemytrip.makemytrip.services.AdminService;
import com.makemytrip.makemytrip.services.DatasetImportService;
import com.makemytrip.makemytrip.services.NotificationService;
import com.makemytrip.makemytrip.services.ProviderConnectionService;
import com.makemytrip.makemytrip.services.UserServices;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.util.*;

@RestController
@RequestMapping({"/admin", "/api/admin"})
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final FlightRepository flightRepository;
    private final HotelRepository hotelRepository;
    private final TrainRepository trainRepository;
    private final BusRepository busRepository;
    private final CabRepository cabRepository;
    private final RestaurantRepository restaurantRepository;
    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;
    private final TourismDestinationRepository destinationRepository;
    private final ApiErrorLogRepository errorLogRepository;
    private final AdminRequestRepository adminRequestRepository;
    private final DatasetImportService datasetImportService;
    private final NotificationService notificationService;
    private final ProviderConnectionService providerConnectionService;
    private final UserServices userServices;
    private final AdminService adminService;

    public AdminController(
            FlightRepository flightRepository,
            HotelRepository hotelRepository,
            TrainRepository trainRepository,
            BusRepository busRepository,
            CabRepository cabRepository,
            RestaurantRepository restaurantRepository,
            UserRepository userRepository,
            BookingRepository bookingRepository,
            TourismDestinationRepository destinationRepository,
            ApiErrorLogRepository errorLogRepository,
            AdminRequestRepository adminRequestRepository,
            DatasetImportService datasetImportService,
            NotificationService notificationService,
            ProviderConnectionService providerConnectionService,
            UserServices userServices,
            AdminService adminService
    ) {
        this.flightRepository = flightRepository;
        this.hotelRepository = hotelRepository;
        this.trainRepository = trainRepository;
        this.busRepository = busRepository;
        this.cabRepository = cabRepository;
        this.restaurantRepository = restaurantRepository;
        this.userRepository = userRepository;
        this.bookingRepository = bookingRepository;
        this.destinationRepository = destinationRepository;
        this.errorLogRepository = errorLogRepository;
        this.adminRequestRepository = adminRequestRepository;
        this.datasetImportService = datasetImportService;
        this.notificationService = notificationService;
        this.providerConnectionService = providerConnectionService;
        this.userServices = userServices;
        this.adminService = adminService;
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> stats() {
        Map<String, Object> body = adminService.getDashboardStats();
        body.put("importStats", datasetImportService.getLastImportStats());
        return ResponseEntity.ok(body);
    }

    @GetMapping("/users")
    public ResponseEntity<PaginatedResponse<AdminUserResponse>> getAllUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDirection
    ) {
        return ResponseEntity.ok(adminService.getUsersPaginated(page, size, search, sortBy, sortDirection));
    }

    @PutMapping("/users/{id}/role")
    public ResponseEntity<User> updateUserRole(@PathVariable String id, @RequestBody Map<String, String> body, HttpServletRequest request) {
        return ResponseEntity.ok(adminService.updateUserRole(id, body.get("role"), request));
    }

    @PutMapping("/users/{id}/deactivate")
    public ResponseEntity<User> deactivateUser(@PathVariable String id, HttpServletRequest request) {
        return ResponseEntity.ok(adminService.deactivateUser(id, request));
    }

    @PutMapping("/users/{id}/reactivate")
    public ResponseEntity<User> reactivateUser(@PathVariable String id, HttpServletRequest request) {
        return ResponseEntity.ok(adminService.reactivateUser(id, request));
    }

    @GetMapping("/bookings")
    public ResponseEntity<PaginatedResponse<AdminBookingResponse>> getAllBookings(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String type,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDirection
    ) {
        return ResponseEntity.ok(adminService.getBookingsPaginated(page, size, status, type, sortBy, sortDirection));
    }

    @PutMapping("/bookings/{id}/status")
    public ResponseEntity<Booking> updateBookingStatus(@PathVariable String id, @RequestBody Map<String, String> body, HttpServletRequest request) {
        String nextStatus = body.getOrDefault("status", "CONFIRMED").trim().toUpperCase(Locale.ROOT);
        Booking saved = adminService.updateBookingStatus(id, nextStatus, request);
        notificationService.createNotification(
                saved.getUserId(),
                "Booking status updated",
                "Your booking " + saved.getBookingReference() + " status is now " + nextStatus + ".",
                "INFO"
        );
        return ResponseEntity.ok(saved);
    }

    // Admin Request Management - Centralized request center
    @GetMapping("/requests")
    public ResponseEntity<List<AdminRequest>> getAdminRequests(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String requestType
    ) {
        List<AdminRequest> requests;
        if (status != null && !status.isBlank()) {
            requests = adminRequestRepository.findByStatusOrderByCreatedAtDesc(status.toUpperCase(Locale.ROOT));
        } else if (requestType != null && !requestType.isBlank()) {
            requests = adminRequestRepository.findByRequestTypeOrderByCreatedAtDesc(requestType.toUpperCase(Locale.ROOT));
        } else {
            requests = adminRequestRepository.findAll();
        }
        return ResponseEntity.ok(requests);
    }

    @PostMapping("/requests/{id}/confirm")
    public ResponseEntity<AdminRequest> confirmRequest(
            @PathVariable String id,
            @RequestBody(required = false) Map<String, String> body,
            HttpServletRequest request
    ) {
        AdminRequest adminRequest = adminRequestRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Request not found."));
        
        if ("CONFIRMED".equals(adminRequest.getStatus()) || "RESOLVED".equals(adminRequest.getStatus())) {
            throw new IllegalArgumentException("Request already processed.");
        }

        adminRequest.setStatus("CONFIRMED");
        adminRequest.setProcessedAt(LocalDateTime.now());
        adminRequest.setProcessedBy(request.getUserPrincipal().getName());
        adminRequest.setUpdatedAt(LocalDateTime.now());
        
        AdminRequest saved = adminRequestRepository.save(adminRequest);
        
        // Create notification for customer
        if (adminRequest.getUserId() != null) {
            notificationService.createNotification(
                    adminRequest.getUserId(),
                    "Request Confirmed",
                    "Your request " + adminRequest.getRequestType() + " has been confirmed.",
                    "SUCCESS"
            );
        }
        
        // Log audit
        adminService.logAudit("REQUEST_CONFIRM", "ADMIN_REQUEST", id, adminRequest.getRequestType(),
                "Confirmed request: " + adminRequest.getRequestType(),
                "SUCCESS", request);
        
        return ResponseEntity.ok(saved);
    }

    @PostMapping("/requests/{id}/reject")
    public ResponseEntity<AdminRequest> rejectRequest(
            @PathVariable String id,
            @RequestBody Map<String, String> body,
            HttpServletRequest request
    ) {
        AdminRequest adminRequest = adminRequestRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Request not found."));
        
        if ("CONFIRMED".equals(adminRequest.getStatus()) || "REJECTED".equals(adminRequest.getStatus()) || "RESOLVED".equals(adminRequest.getStatus())) {
            throw new IllegalArgumentException("Request already processed.");
        }

        String reason = body.getOrDefault("reason", "Request rejected by administrator").trim();
        adminRequest.setStatus("REJECTED");
        adminRequest.setReason(reason);
        adminRequest.setProcessedAt(LocalDateTime.now());
        adminRequest.setProcessedBy(request.getUserPrincipal().getName());
        adminRequest.setUpdatedAt(LocalDateTime.now());
        
        AdminRequest saved = adminRequestRepository.save(adminRequest);
        
        // Create notification for customer
        if (adminRequest.getUserId() != null) {
            notificationService.createNotification(
                    adminRequest.getUserId(),
                    "Request Rejected",
                    "Your request " + adminRequest.getRequestType() + " was rejected. Reason: " + reason,
                    "INFO"
            );
        }
        
        // Log audit
        adminService.logAudit("REQUEST_REJECT", "ADMIN_REQUEST", id, adminRequest.getRequestType(),
                "Rejected request: " + adminRequest.getRequestType() + " - " + reason,
                "SUCCESS", request);
        
        return ResponseEntity.ok(saved);
    }

    @PostMapping("/requests/{id}/resolve")
    public ResponseEntity<AdminRequest> resolveRequest(
            @PathVariable String id,
            @RequestBody(required = false) Map<String, String> body,
            HttpServletRequest request
    ) {
        AdminRequest adminRequest = adminRequestRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Request not found."));
        
        String notes = body.getOrDefault("notes", "").trim();
        adminRequest.setStatus("RESOLVED");
        adminRequest.setNotes(notes);
        adminRequest.setProcessedAt(LocalDateTime.now());
        adminRequest.setProcessedBy(request.getUserPrincipal().getName());
        adminRequest.setUpdatedAt(LocalDateTime.now());
        
        AdminRequest saved = adminRequestRepository.save(adminRequest);
        
        // Create notification for customer
        if (adminRequest.getUserId() != null) {
            notificationService.createNotification(
                    adminRequest.getUserId(),
                    "Request Resolved",
                    "Your request " + adminRequest.getRequestType() + " has been resolved.",
                    "SUCCESS"
            );
        }
        
        // Log audit
        adminService.logAudit("REQUEST_RESOLVE", "ADMIN_REQUEST", id, adminRequest.getRequestType(),
                "Resolved request: " + adminRequest.getRequestType(),
                "SUCCESS", request);
        
        return ResponseEntity.ok(saved);
    }

    @PostMapping("/destinations")
    public ResponseEntity<TourismDestination> createDestination(@Valid @RequestBody TourismDestination dest, HttpServletRequest request) {
        dest.setId(null);
        dest.setActive(true);
        validateDestination(dest, null);
        TourismDestination saved = destinationRepository.save(dest);
        adminService.logAudit("DESTINATION_CREATE", "DESTINATION", saved.getId(), dest.getName(),
                "Created destination: " + dest.getName(),
                "SUCCESS", request);
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/destinations/{id}")
    public ResponseEntity<TourismDestination> updateDestination(@PathVariable String id, @Valid @RequestBody TourismDestination updated, HttpServletRequest request) {
        TourismDestination existing = destinationRepository.findById(Objects.requireNonNull(id))
                .orElseThrow(() -> new IllegalArgumentException("Destination not found."));
        validateDestination(updated, id);
        if (destinationRepository.existsByNameIgnoreCaseAndStateIgnoreCaseAndDistrictIgnoreCase(updated.getName(), updated.getState(), updated.getDistrict())
                && !(Objects.equals(existing.getName(), updated.getName()) && Objects.equals(existing.getState(), updated.getState()) && Objects.equals(existing.getDistrict(), updated.getDistrict()))) {
            throw new IllegalArgumentException("A destination with the same name, state, and district already exists.");
        }
        String oldName = existing.getName();
        if (updated.getDestinationCode() != null) existing.setDestinationCode(updated.getDestinationCode());
        if (updated.getName() != null) existing.setName(updated.getName());
        if (updated.getCountry() != null) existing.setCountry(updated.getCountry());
        if (updated.getDescription() != null) existing.setDescription(updated.getDescription());
        if (updated.getImageUrl() != null) existing.setImageUrl(updated.getImageUrl());
        if (updated.getImageSource() != null) existing.setImageSource(updated.getImageSource());
        if (updated.getCategory() != null) existing.setCategory(updated.getCategory().trim().toUpperCase(Locale.ROOT));
        if (updated.getState() != null) existing.setState(updated.getState());
        if (updated.getDistrict() != null) existing.setDistrict(updated.getDistrict());
        if (updated.getTownOrVillage() != null) existing.setTownOrVillage(updated.getTownOrVillage());
        if (updated.getLatitude() != null) existing.setLatitude(updated.getLatitude());
        if (updated.getLongitude() != null) existing.setLongitude(updated.getLongitude());
        if (updated.getLatitude() != null && updated.getLongitude() != null) {
            existing.setLocation(new org.springframework.data.mongodb.core.geo.GeoJsonPoint(updated.getLongitude(), updated.getLatitude()));
        }
        if (updated.getBestSeason() != null) existing.setBestSeason(updated.getBestSeason());
        if (updated.getPopularAttractions() != null) existing.setPopularAttractions(updated.getPopularAttractions());
        if (updated.getTags() != null) existing.setTags(updated.getTags());
        if (updated.getNearbyHub() != null) existing.setNearbyHub(updated.getNearbyHub());
        existing.setVerified(updated.isVerified());
        existing.setPopular(updated.isPopular());
        TourismDestination saved = destinationRepository.save(existing);
        adminService.logAudit("DESTINATION_UPDATE", "DESTINATION", id, existing.getName(),
                "Updated destination from " + oldName + " to " + existing.getName(),
                "SUCCESS", request);
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/destinations")
    public ResponseEntity<PaginatedResponse<TourismDestination>> getDestinations(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String district,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDirection
    ) {
        return ResponseEntity.ok(adminService.getDestinationsPaginated(page, size, search, state, district, category, sortBy, sortDirection));
    }

    @DeleteMapping("/destinations/{id}")
    public ResponseEntity<TourismDestination> softDeleteDestination(@PathVariable String id, HttpServletRequest request) {
        TourismDestination destination = adminService.softDeleteDestination(id, request);
        return ResponseEntity.ok(destination);
    }

    @PostMapping("/destinations/{id}/reactivate")
    public ResponseEntity<TourismDestination> reactivateDestination(@PathVariable String id, HttpServletRequest request) {
        TourismDestination destination = adminService.reactivateDestination(id, request);
        return ResponseEntity.ok(destination);
    }

    @PostMapping("/tourism/import")
    public ResponseEntity<Map<String, Object>> importTourismAndDatasets(@RequestBody(required = false) List<TourismDestination> extraDestinations) {
        int extraAdded = 0;
        if (extraDestinations != null) {
            for (TourismDestination d : extraDestinations) {
                if (d.getName() != null && d.getDistrict() != null
                        && !destinationRepository.existsByNameIgnoreCaseAndDistrictIgnoreCase(d.getName(), d.getDistrict())) {
                    destinationRepository.save(d);
                    extraAdded++;
                }
            }
        }
        Map<String, Integer> stats = datasetImportService.importAllDatasets();
        return ResponseEntity.ok(Map.of("extraAdded", extraAdded, "datasetImportStats", stats));
    }

    @PostMapping("/notifications/broadcast")
    public ResponseEntity<Map<String, Object>> broadcastNotification(@RequestBody Map<String, String> req) {
        String title = req.getOrDefault("title", "Travel Advisory");
        String message = req.getOrDefault("message", "");
        String type = req.getOrDefault("type", "INFO");
        if (message.isBlank()) throw new IllegalArgumentException("Notification message is required.");
        List<User> users = userRepository.findAll();
        for (User u : users) {
            notificationService.createNotification(u.getId(), title, message, type);
        }
        return ResponseEntity.ok(Map.of("sentCount", users.size()));
    }

    @GetMapping("/error-logs")
    public ResponseEntity<List<ApiErrorLog>> errorLogs() {
        return ResponseEntity.ok(errorLogRepository.findTop50ByOrderByCreatedAtDesc());
    }

    @GetMapping("/providers")
    public ResponseEntity<Map<String, Object>> providers() {
        return ResponseEntity.ok(Map.of(
                "FLIGHT", providerConnectionService.statusFor("FLIGHT"),
                "TRAIN", providerConnectionService.statusFor("TRAIN"),
                "BUS", providerConnectionService.statusFor("BUS"),
                "CAB", providerConnectionService.statusFor("CAB"),
                "HOTEL", providerConnectionService.statusFor("HOTEL"),
                "RESTAURANT", providerConnectionService.statusFor("RESTAURANT")
        ));
    }

    // Flight management
    @PostMapping("/flights")
    public ResponseEntity<Flight> createFlight(@Valid @RequestBody Flight flight, HttpServletRequest request) {
        flight.setId(null);
        flight.setActive(true);
        validateOptionalDestinationReference(flight.getDestinationId());
        Flight savedFlight = flightRepository.save(Objects.requireNonNull(flight));
        adminService.logAudit("FLIGHT_CREATE", "FLIGHT", savedFlight.getId(), flight.getFlightNo(),
                "Created flight: " + flight.getFlightNo(),
                "SUCCESS", request);
        return ResponseEntity.ok(savedFlight);
    }

    @GetMapping("/flights")
    public ResponseEntity<PaginatedResponse<Flight>> getFlights(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDirection
    ) {
        return ResponseEntity.ok(adminService.getFlightsPaginated(page, size, search, sortBy, sortDirection));
    }

    @PutMapping("/flights/{id}")
    public ResponseEntity<Flight> editFlight(@PathVariable String id, @Valid @RequestBody Flight updatedFlight, HttpServletRequest request) {
        Optional<Flight> optionalFlight = flightRepository.findById(Objects.requireNonNull(id));
        if (optionalFlight.isPresent()) {
            Flight existingFlight = optionalFlight.get();
            validateOptionalDestinationReference(updatedFlight.getDestinationId());
            String oldFlightNo = existingFlight.getFlightNo();
            existingFlight.setFlightNo(updatedFlight.getFlightNo());
            existingFlight.setFrom(updatedFlight.getFrom());
            existingFlight.setTo(updatedFlight.getTo());
            existingFlight.setDepartureTime(updatedFlight.getDepartureTime());
            existingFlight.setArrivalTime(updatedFlight.getArrivalTime());
            existingFlight.setDuration(updatedFlight.getDuration());
            existingFlight.setAirline(updatedFlight.getAirline());
            existingFlight.setScheduledDate(updatedFlight.getScheduledDate());
            existingFlight.setPrice(updatedFlight.getPrice());
            existingFlight.setAvailableSeats(updatedFlight.getAvailableSeats());
            existingFlight.setCabinClass(updatedFlight.getCabinClass());
            existingFlight.setStops(updatedFlight.getStops());
            existingFlight.setBaggageInfo(updatedFlight.getBaggageInfo());
            existingFlight.setBaggageAllowanceKg(updatedFlight.getBaggageAllowanceKg());
            existingFlight.setDestinationId(updatedFlight.getDestinationId());
            Flight saved = flightRepository.save(existingFlight);
            adminService.logAudit("FLIGHT_UPDATE", "FLIGHT", id, existingFlight.getFlightNo(),
                "Updated flight from " + oldFlightNo + " to " + existingFlight.getFlightNo(),
                "SUCCESS", request);
            return ResponseEntity.ok(saved);
        }
        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/flights/{id}")
    public ResponseEntity<Flight> softDeleteFlight(@PathVariable String id, HttpServletRequest request) {
        Flight flight = adminService.softDeleteFlight(id, request);
        return ResponseEntity.ok(flight);
    }

    @PostMapping("/flights/{id}/reactivate")
    public ResponseEntity<Flight> reactivateFlight(@PathVariable String id, HttpServletRequest request) {
        Flight flight = adminService.reactivateFlight(id, request);
        return ResponseEntity.ok(flight);
    }

    // Hotel management
    @PostMapping("/hotels")
    public ResponseEntity<Hotel> createHotel(@Valid @RequestBody Hotel hotel, HttpServletRequest request) {
        hotel.setId(null);
        hotel.setActive(true);
        validateRequiredDestinationReference(hotel.getDestinationId());
        validateHotel(hotel);
        Hotel savedHotel = hotelRepository.save(Objects.requireNonNull(hotel));
        adminService.logAudit("HOTEL_CREATE", "HOTEL", savedHotel.getId(), hotel.getHotelName(),
                "Created hotel: " + hotel.getHotelName(),
                "SUCCESS", request);
        return ResponseEntity.ok(savedHotel);
    }

    @GetMapping("/hotels")
    public ResponseEntity<PaginatedResponse<Hotel>> getHotels(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDirection
    ) {
        return ResponseEntity.ok(adminService.getHotelsPaginated(page, size, search, sortBy, sortDirection));
    }

    @PutMapping("/hotels/{id}")
    public ResponseEntity<Hotel> editHotel(@PathVariable String id, @Valid @RequestBody Hotel updatedHotel, HttpServletRequest request) {
        Optional<Hotel> optionalHotel = hotelRepository.findById(Objects.requireNonNull(id));
        if (optionalHotel.isPresent()) {
            Hotel existingHotel = optionalHotel.get();
            validateRequiredDestinationReference(updatedHotel.getDestinationId());
            validateHotel(updatedHotel);
            String oldName = existingHotel.getHotelName();
            existingHotel.setDestinationId(updatedHotel.getDestinationId());
            existingHotel.setHotelName(updatedHotel.getHotelName());
            existingHotel.setLocation(updatedHotel.getLocation());
            existingHotel.setAddress(updatedHotel.getAddress());
            existingHotel.setPropertyType(updatedHotel.getPropertyType());
            existingHotel.setDescription(updatedHotel.getDescription());
            existingHotel.setCheckInDate(updatedHotel.getCheckInDate());
            existingHotel.setCheckOutDate(updatedHotel.getCheckOutDate());
            existingHotel.setCheckInTime(updatedHotel.getCheckInTime());
            existingHotel.setCheckOutTime(updatedHotel.getCheckOutTime());
            existingHotel.setPricePerNight(updatedHotel.getPricePerNight());
            existingHotel.setAvailableRooms(updatedHotel.getAvailableRooms());
            existingHotel.setMaxGuests(updatedHotel.getMaxGuests());
            existingHotel.setAmenities(updatedHotel.getAmenities());
            existingHotel.setStarRating(updatedHotel.getStarRating());
            existingHotel.setRating(updatedHotel.getRating());
            existingHotel.setReviewCount(updatedHotel.getReviewCount());
            existingHotel.setDistrict(updatedHotel.getDistrict());
            existingHotel.setState(updatedHotel.getState());
            existingHotel.setLatitude(updatedHotel.getLatitude());
            existingHotel.setLongitude(updatedHotel.getLongitude());
            existingHotel.setImageUrl(updatedHotel.getImageUrl());
            existingHotel.setImageSource(updatedHotel.getImageSource());
            existingHotel.setRoomTypes(updatedHotel.getRoomTypes());
            existingHotel.setSupportedExtras(updatedHotel.getSupportedExtras());
            Hotel saved = hotelRepository.save(existingHotel);
            adminService.logAudit("HOTEL_UPDATE", "HOTEL", id, existingHotel.getHotelName(),
                "Updated hotel from " + oldName + " to " + existingHotel.getHotelName(),
                "SUCCESS", request);
            return ResponseEntity.ok(saved);
        }
        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/hotels/{id}")
    public ResponseEntity<Hotel> softDeleteHotel(@PathVariable String id, HttpServletRequest request) {
        Hotel hotel = adminService.softDeleteHotel(id, request);
        return ResponseEntity.ok(hotel);
    }

    @PostMapping("/hotels/{id}/reactivate")
    public ResponseEntity<Hotel> reactivateHotel(@PathVariable String id, HttpServletRequest request) {
        Hotel hotel = adminService.reactivateHotel(id, request);
        return ResponseEntity.ok(hotel);
    }

    // Train management
    @PostMapping("/trains")
    public ResponseEntity<Train> createTrain(@Valid @RequestBody Train train, HttpServletRequest request) {
        train.setId(null);
        train.setActive(true);
        validateOptionalDestinationReference(train.getDestinationId());
        validateTrainSchedule(train);
        Train saved = trainRepository.save(train);
        adminService.logAudit("TRAIN_CREATE", "TRAIN", saved.getId(), train.getTrainNumber(),
                "Created train: " + train.getTrainNumber(),
                "SUCCESS", request);
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/trains")
    public ResponseEntity<PaginatedResponse<Train>> getTrains(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDirection
    ) {
        return ResponseEntity.ok(adminService.getTrainsPaginated(page, size, search, sortBy, sortDirection));
    }

    @PutMapping("/trains/{id}")
    public ResponseEntity<Train> editTrain(@PathVariable String id, @Valid @RequestBody Train updatedTrain, HttpServletRequest request) {
        Optional<Train> optionalTrain = trainRepository.findById(Objects.requireNonNull(id));
        if (optionalTrain.isPresent()) {
            Train existingTrain = optionalTrain.get();
            validateOptionalDestinationReference(updatedTrain.getDestinationId());
            validateTrainSchedule(updatedTrain);
            String oldTrainNumber = existingTrain.getTrainNumber();
            existingTrain.setTrainNumber(updatedTrain.getTrainNumber());
            existingTrain.setDestinationId(updatedTrain.getDestinationId());
            existingTrain.setTrainName(updatedTrain.getTrainName());
            existingTrain.setSource(updatedTrain.getSource());
            existingTrain.setDestination(updatedTrain.getDestination());
            existingTrain.setDepartureTime(updatedTrain.getDepartureTime());
            existingTrain.setArrivalTime(updatedTrain.getArrivalTime());
            existingTrain.setTrainClass(updatedTrain.getTrainClass());
            existingTrain.setPrice(updatedTrain.getPrice());
            existingTrain.setAvailableSeats(updatedTrain.getAvailableSeats());
            existingTrain.setDuration(updatedTrain.getDuration());
            existingTrain.setRunningDays(updatedTrain.getRunningDays());
            existingTrain.setAvailableClasses(updatedTrain.getAvailableClasses());
            existingTrain.setDistanceKm(updatedTrain.getDistanceKm());
            existingTrain.setRunningStatus(updatedTrain.getRunningStatus());
            existingTrain.setCoach(updatedTrain.getCoach());
            existingTrain.setDepartureDateStr(updatedTrain.getDepartureDateStr());
            Train saved = trainRepository.save(existingTrain);
            adminService.logAudit("TRAIN_UPDATE", "TRAIN", id, existingTrain.getTrainNumber(),
                "Updated train from " + oldTrainNumber + " to " + existingTrain.getTrainNumber(),
                "SUCCESS", request);
            return ResponseEntity.ok(saved);
        }
        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/trains/{id}")
    public ResponseEntity<Train> softDeleteTrain(@PathVariable String id, HttpServletRequest request) {
        Train train = adminService.softDeleteTrain(id, request);
        return ResponseEntity.ok(train);
    }

    @PostMapping("/trains/{id}/reactivate")
    public ResponseEntity<Train> reactivateTrain(@PathVariable String id, HttpServletRequest request) {
        Train train = adminService.reactivateTrain(id, request);
        return ResponseEntity.ok(train);
    }

    // Bus management
    @PostMapping("/buses")
    public ResponseEntity<Bus> createBus(@Valid @RequestBody Bus bus, HttpServletRequest request) {
        bus.setId(null);
        bus.setActive(true);
        validateOptionalDestinationReference(bus.getDestinationId());
        validateBus(bus);
        Bus savedBus = busRepository.save(Objects.requireNonNull(bus));
        adminService.logAudit("BUS_CREATE", "BUS", savedBus.getId(), bus.getOperatorName(),
                "Created bus: " + bus.getOperatorName(),
                "SUCCESS", request);
        return ResponseEntity.ok(savedBus);
    }

    @GetMapping("/buses")
    public ResponseEntity<PaginatedResponse<Bus>> getBuses(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDirection
    ) {
        return ResponseEntity.ok(adminService.getBusesPaginated(page, size, search, sortBy, sortDirection));
    }

    @PutMapping("/buses/{id}")
    public ResponseEntity<Bus> editBus(@PathVariable String id, @Valid @RequestBody Bus updatedBus, HttpServletRequest request) {
        Optional<Bus> optionalBus = busRepository.findById(Objects.requireNonNull(id));
        if (optionalBus.isPresent()) {
            Bus existingBus = optionalBus.get();
            validateOptionalDestinationReference(updatedBus.getDestinationId());
            validateBus(updatedBus);
            String oldName = existingBus.getOperatorName();
            existingBus.setDestinationId(updatedBus.getDestinationId());
            existingBus.setOperatorName(updatedBus.getOperatorName());
            existingBus.setBusNumber(updatedBus.getBusNumber());
            existingBus.setSource(updatedBus.getSource());
            existingBus.setDestination(updatedBus.getDestination());
            existingBus.setDepartureTime(updatedBus.getDepartureTime());
            existingBus.setArrivalTime(updatedBus.getArrivalTime());
            existingBus.setBusType(updatedBus.getBusType());
            existingBus.setPrice(updatedBus.getPrice());
            existingBus.setAvailableSeats(updatedBus.getAvailableSeats());
            existingBus.setTotalSeats(updatedBus.getTotalSeats());
            existingBus.setBookedSeats(updatedBus.getBookedSeats());
            existingBus.setBoardingLocation(updatedBus.getBoardingLocation());
            existingBus.setDroppingLocation(updatedBus.getDroppingLocation());
            existingBus.setDuration(updatedBus.getDuration());
            existingBus.setDepartureDateStr(updatedBus.getDepartureDateStr());
            Bus saved = busRepository.save(existingBus);
            adminService.logAudit("BUS_UPDATE", "BUS", id, existingBus.getOperatorName(),
                "Updated bus from " + oldName + " to " + existingBus.getOperatorName(),
                "SUCCESS", request);
            return ResponseEntity.ok(saved);
        }
        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/buses/{id}")
    public ResponseEntity<Bus> softDeleteBus(@PathVariable String id, HttpServletRequest request) {
        Bus bus = adminService.softDeleteBus(id, request);
        return ResponseEntity.ok(bus);
    }

    @PostMapping("/buses/{id}/reactivate")
    public ResponseEntity<Bus> reactivateBus(@PathVariable String id, HttpServletRequest request) {
        Bus bus = adminService.reactivateBus(id, request);
        return ResponseEntity.ok(bus);
    }

    // Cab management
    @PostMapping("/cabs")
    public ResponseEntity<Cab> createCab(@Valid @RequestBody Cab cab, HttpServletRequest request) {
        cab.setId(null);
        cab.setActive(true);
        validateOptionalDestinationReference(cab.getDestinationId());
        validateCab(cab);
        Cab savedCab = cabRepository.save(Objects.requireNonNull(cab));
        adminService.logAudit("CAB_CREATE", "CAB", savedCab.getId(), cab.getProviderName(),
                "Created cab: " + cab.getProviderName(),
                "SUCCESS", request);
        return ResponseEntity.ok(savedCab);
    }

    @GetMapping("/cabs")
    public ResponseEntity<PaginatedResponse<Cab>> getCabs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDirection
    ) {
        return ResponseEntity.ok(adminService.getCabsPaginated(page, size, search, sortBy, sortDirection));
    }

    @PutMapping("/cabs/{id}")
    public ResponseEntity<Cab> editCab(@PathVariable String id, @Valid @RequestBody Cab updatedCab, HttpServletRequest request) {
        Optional<Cab> optionalCab = cabRepository.findById(Objects.requireNonNull(id));
        if (optionalCab.isPresent()) {
            Cab existingCab = optionalCab.get();
            validateOptionalDestinationReference(updatedCab.getDestinationId());
            validateCab(updatedCab);
            String oldName = existingCab.getProviderName();
            existingCab.setDestinationId(updatedCab.getDestinationId());
            existingCab.setProviderName(updatedCab.getProviderName());
            existingCab.setSource(updatedCab.getSource());
            existingCab.setDestination(updatedCab.getDestination());
            existingCab.setVehicleType(updatedCab.getVehicleType());
            existingCab.setVehicleNumber(updatedCab.getVehicleNumber());
            existingCab.setDriverName(updatedCab.getDriverName());
            existingCab.setDriverPhone(updatedCab.getDriverPhone());
            existingCab.setAvailableDate(updatedCab.getAvailableDate());
            existingCab.setPickupTime(updatedCab.getPickupTime());
            existingCab.setPrice(updatedCab.getPrice());
            existingCab.setBaseFare(updatedCab.getBaseFare());
            existingCab.setPerKmRate(updatedCab.getPerKmRate());
            existingCab.setWaitingChargePerHour(updatedCab.getWaitingChargePerHour());
            existingCab.setAvailableSeats(updatedCab.getAvailableSeats());
            existingCab.setCategory(updatedCab.getCategory());
            existingCab.setEtaMinutes(updatedCab.getEtaMinutes());
            existingCab.setDistanceKm(updatedCab.getDistanceKm());
            existingCab.setEstimatedDurationMinutes(updatedCab.getEstimatedDurationMinutes());
            Cab saved = cabRepository.save(existingCab);
            adminService.logAudit("CAB_UPDATE", "CAB", id, existingCab.getProviderName(),
                "Updated cab from " + oldName + " to " + existingCab.getProviderName(),
                "SUCCESS", request);
            return ResponseEntity.ok(saved);
        }
        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/cabs/{id}")
    public ResponseEntity<Cab> softDeleteCab(@PathVariable String id, HttpServletRequest request) {
        Cab cab = adminService.softDeleteCab(id, request);
        return ResponseEntity.ok(cab);
    }

    @PostMapping("/cabs/{id}/reactivate")
    public ResponseEntity<Cab> reactivateCab(@PathVariable String id, HttpServletRequest request) {
        Cab cab = adminService.reactivateCab(id, request);
        return ResponseEntity.ok(cab);
    }

    // Restaurant management
    @PostMapping("/restaurants")
    public ResponseEntity<Restaurant> createRestaurant(@Valid @RequestBody Restaurant restaurant, HttpServletRequest request) {
        restaurant.setId(null);
        restaurant.setActive(true);
        validateRequiredDestinationReference(restaurant.getDestinationId());
        validateRestaurant(restaurant);
        Restaurant saved = restaurantRepository.save(Objects.requireNonNull(restaurant));
        adminService.logAudit("RESTAURANT_CREATE", "RESTAURANT", saved.getId(), restaurant.getRestaurantName(),
                "Created restaurant: " + restaurant.getRestaurantName(),
                "SUCCESS", request);
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/restaurants")
    public ResponseEntity<PaginatedResponse<Restaurant>> getRestaurants(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDirection
    ) {
        return ResponseEntity.ok(adminService.getRestaurantsPaginated(page, size, search, sortBy, sortDirection));
    }

    @PutMapping("/restaurants/{id}")
    public ResponseEntity<Restaurant> editRestaurant(@PathVariable String id, @Valid @RequestBody Restaurant updatedRestaurant, HttpServletRequest request) {
        Optional<Restaurant> optionalRestaurant = restaurantRepository.findById(Objects.requireNonNull(id));
        if (optionalRestaurant.isPresent()) {
            Restaurant existingRestaurant = optionalRestaurant.get();
            validateRequiredDestinationReference(updatedRestaurant.getDestinationId());
            validateRestaurant(updatedRestaurant);
            String oldName = existingRestaurant.getRestaurantName();
            existingRestaurant.setDestinationId(updatedRestaurant.getDestinationId());
            existingRestaurant.setRestaurantName(updatedRestaurant.getRestaurantName());
            existingRestaurant.setCity(updatedRestaurant.getCity());
            existingRestaurant.setAddress(updatedRestaurant.getAddress());
            existingRestaurant.setCuisine(updatedRestaurant.getCuisine());
            existingRestaurant.setOpeningHours(updatedRestaurant.getOpeningHours());
            existingRestaurant.setPriceCategory(updatedRestaurant.getPriceCategory());
            existingRestaurant.setSampleRating(updatedRestaurant.getSampleRating());
            existingRestaurant.setReservationDate(updatedRestaurant.getReservationDate());
            existingRestaurant.setReservationTime(updatedRestaurant.getReservationTime());
            existingRestaurant.setMaxGuests(updatedRestaurant.getMaxGuests());
            existingRestaurant.setReservationFee(updatedRestaurant.getReservationFee());
            existingRestaurant.setOccasion(updatedRestaurant.getOccasion());
            existingRestaurant.setImageUrl(updatedRestaurant.getImageUrl());
            existingRestaurant.setImageSource(updatedRestaurant.getImageSource());
            existingRestaurant.setAvailableTables(updatedRestaurant.getAvailableTables());
            existingRestaurant.setPriceRangeMin(updatedRestaurant.getPriceRangeMin());
            existingRestaurant.setPriceRangeMax(updatedRestaurant.getPriceRangeMax());
            Restaurant saved = restaurantRepository.save(existingRestaurant);
            adminService.logAudit("RESTAURANT_UPDATE", "RESTAURANT", id, existingRestaurant.getRestaurantName(),
                "Updated restaurant from " + oldName + " to " + existingRestaurant.getRestaurantName(),
                "SUCCESS", request);
            return ResponseEntity.ok(saved);
        }
        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/restaurants/{id}")
    public ResponseEntity<Restaurant> softDeleteRestaurant(@PathVariable String id, HttpServletRequest request) {
        Restaurant restaurant = adminService.softDeleteRestaurant(id, request);
        return ResponseEntity.ok(restaurant);
    }

    @PostMapping("/restaurants/{id}/reactivate")
    public ResponseEntity<Restaurant> reactivateRestaurant(@PathVariable String id, HttpServletRequest request) {
        Restaurant restaurant = adminService.reactivateRestaurant(id, request);
        return ResponseEntity.ok(restaurant);
    }

    // Audit logs
    @GetMapping("/audit-logs")
    public ResponseEntity<PaginatedResponse<AdminAuditLogResponse>> getAuditLogs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "timestamp") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDirection
    ) {
        return ResponseEntity.ok(adminService.getAuditLogsPaginated(page, size, sortBy, sortDirection));
    }

    @GetMapping("/audit-logs/my")
    public ResponseEntity<List<AdminAuditLogResponse>> getMyAuditLogs(HttpServletRequest request) {
        String adminId = adminService.getCurrentAdminId();
        return ResponseEntity.ok(adminService.getAuditLogsByUser(adminId));
    }

    // Pricing configuration management
    @GetMapping("/pricing/config")
    public ResponseEntity<List<PricingConfiguration>> getPricingConfigurations() {
        return ResponseEntity.ok(adminService.getAllPricingConfigurations());
    }

    @GetMapping("/pricing/config/active")
    public ResponseEntity<List<PricingConfiguration>> getActivePricingConfigurations() {
        return ResponseEntity.ok(adminService.getActivePricingConfigurations());
    }

    @GetMapping("/pricing/config/{serviceType}")
    public ResponseEntity<PricingConfiguration> getPricingConfiguration(@PathVariable String serviceType) {
        PricingConfiguration config = adminService.getPricingConfiguration(serviceType);
        if (config == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(config);
    }

    @PostMapping("/pricing/config")
    public ResponseEntity<PricingConfiguration> createPricingConfiguration(@Valid @RequestBody PricingConfigUpdateRequest config, HttpServletRequest request) {
        PricingConfiguration configEntity = new PricingConfiguration();
        configEntity.setServiceType(config.serviceType().trim().toLowerCase(Locale.ROOT));
        configEntity.setTaxPercentage(config.taxPercentage() != null ? java.math.BigDecimal.valueOf(config.taxPercentage()) : null);
        configEntity.setTaxCode(config.taxCode());
        configEntity.setTaxLabel(config.taxLabel());
        configEntity.setFixedCharge(config.fixedCharge() != null ? java.math.BigDecimal.valueOf(config.fixedCharge()) : null);
        configEntity.setFixedCode(config.fixedCode());
        configEntity.setFixedLabel(config.fixedLabel());
        configEntity.setCancellationPercentage(config.cancellationPercentage() != null ? java.math.BigDecimal.valueOf(config.cancellationPercentage()) : null);
        configEntity.setActive(true);
        return ResponseEntity.ok(adminService.createPricingConfiguration(configEntity, request));
    }

    @PutMapping("/pricing/config/{id}")
    public ResponseEntity<PricingConfiguration> updatePricingConfiguration(@PathVariable String id, @Valid @RequestBody PricingConfigUpdateRequest updates, HttpServletRequest request) {
        PricingConfiguration existing = adminService.getPricingConfigurationById(id);
        if (updates.taxPercentage() != null) existing.setTaxPercentage(java.math.BigDecimal.valueOf(updates.taxPercentage()));
        if (updates.taxCode() != null) existing.setTaxCode(updates.taxCode());
        if (updates.taxLabel() != null) existing.setTaxLabel(updates.taxLabel());
        if (updates.fixedCharge() != null) existing.setFixedCharge(java.math.BigDecimal.valueOf(updates.fixedCharge()));
        if (updates.fixedCode() != null) existing.setFixedCode(updates.fixedCode());
        if (updates.fixedLabel() != null) existing.setFixedLabel(updates.fixedLabel());
        if (updates.cancellationPercentage() != null) existing.setCancellationPercentage(java.math.BigDecimal.valueOf(updates.cancellationPercentage()));
        if (updates.active() != null) existing.setActive(updates.active());
        return ResponseEntity.ok(adminService.updatePricingConfiguration(id, existing, request));
    }

    @DeleteMapping("/pricing/config/{id}")
    public ResponseEntity<Void> deletePricingConfiguration(@PathVariable String id, HttpServletRequest request) {
        adminService.deletePricingConfiguration(id, request);
        return ResponseEntity.noContent().build();
    }

    private void validateOptionalDestinationReference(String destinationId) {
        if (destinationId != null && !destinationId.isBlank() && !destinationRepository.existsById(destinationId.trim())) {
            throw new IllegalArgumentException("Destination reference does not exist.");
        }
    }

    private void validateRequiredDestinationReference(String destinationId) {
        if (destinationId == null || destinationId.isBlank() || !destinationRepository.existsById(destinationId.trim())) {
            throw new IllegalArgumentException("A valid destination reference is required.");
        }
    }

    private void validateDestination(TourismDestination destination, String existingId) {
        if (destination.getName() == null || destination.getName().isBlank() || destination.getState() == null || destination.getState().isBlank()
                || destination.getDistrict() == null || destination.getDistrict().isBlank() || destination.getCategory() == null || destination.getCategory().isBlank()) {
            throw new IllegalArgumentException("Destination name, state, district, and category are required.");
        }
        Set<String> categories = Set.of("TEMPLE", "BEACH", "WATERFALL", "HILL_STATION", "HISTORICAL", "PARK", "MUSEUM", "CULTURAL", "FOOD", "SHOPPING", "HOTEL", "ATTRACTION");
        if (!categories.contains(destination.getCategory().trim().toUpperCase(Locale.ROOT))) {
            throw new IllegalArgumentException("Unsupported destination category.");
        }
        Double latitude = destination.getLatitude();
        Double longitude = destination.getLongitude();
        if ((latitude == null) != (longitude == null)) throw new IllegalArgumentException("Latitude and longitude must both be supplied or both omitted.");
        if (latitude != null && (!Double.isFinite(latitude) || latitude < -90 || latitude > 90)) throw new IllegalArgumentException("Latitude must be between -90 and 90.");
        if (longitude != null && (!Double.isFinite(longitude) || longitude < -180 || longitude > 180)) throw new IllegalArgumentException("Longitude must be between -180 and 180.");
        if (destination.getDestinationCode() != null && !destination.getDestinationCode().isBlank()
                && destinationRepository.existsByDestinationCode(destination.getDestinationCode())) {
            boolean sameCodeBelongsToExisting = existingId != null && destinationRepository.findById(existingId)
                    .map(existing -> destination.getDestinationCode().equals(existing.getDestinationCode())).orElse(false);
            if (!sameCodeBelongsToExisting) throw new IllegalArgumentException("Destination code is already in use.");
        }
        if (latitude != null && longitude != null) destination.setLocation(new org.springframework.data.mongodb.core.geo.GeoJsonPoint(longitude, latitude));
    }

    private void validateHotel(Hotel hotel) {
        validateCoordinatePair(hotel.getLatitude(), hotel.getLongitude());
        try {
            if (!LocalDate.parse(hotel.getCheckOutDate()).isAfter(LocalDate.parse(hotel.getCheckInDate()))) {
                throw new IllegalArgumentException("Hotel check-out availability must be later than check-in availability.");
            }
        } catch (DateTimeParseException | NullPointerException exception) {
            throw new IllegalArgumentException("Hotel availability dates must use YYYY-MM-DD format.");
        }
        if (hotel.getRoomTypes() != null && hotel.getRoomTypes().stream().anyMatch(room -> room.getPricePerNight() < 0 || room.getAvailableRooms() < 0 || room.getTotalRooms() < 0)) {
            throw new IllegalArgumentException("Room rates and inventory cannot be negative.");
        }
    }

    private void validateCoordinatePair(Double latitude, Double longitude) {
        if ((latitude == null) != (longitude == null)) throw new IllegalArgumentException("Latitude and longitude must both be supplied or both be omitted.");
        if (latitude != null && (!Double.isFinite(latitude) || latitude < -90 || latitude > 90)) throw new IllegalArgumentException("Latitude must be between -90 and 90.");
        if (longitude != null && (!Double.isFinite(longitude) || longitude < -180 || longitude > 180)) throw new IllegalArgumentException("Longitude must be between -180 and 180.");
    }

    private void validateTrainSchedule(Train train) {
        if (train.getDepartureTime() == null || train.getArrivalTime() == null || !train.getArrivalTime().isAfter(train.getDepartureTime())) {
            throw new IllegalArgumentException("Train arrival must be after departure.");
        }
        if (train.getSource().equalsIgnoreCase(train.getDestination())) throw new IllegalArgumentException("Train source and destination must differ.");
    }

    private void validateBus(Bus bus) {
        if (bus.getAvailableSeats() > bus.getTotalSeats()) throw new IllegalArgumentException("Available bus seats cannot exceed total seats.");
        if (bus.getBookedSeats() != null && bus.getBookedSeats().size() > bus.getTotalSeats()) throw new IllegalArgumentException("Booked seats cannot exceed total bus seats.");
        if (bus.getArrivalTime() != null && !bus.getArrivalTime().isAfter(bus.getDepartureTime())) throw new IllegalArgumentException("Bus arrival must be after departure.");
        if (bus.getSource().equalsIgnoreCase(bus.getDestination())) throw new IllegalArgumentException("Bus source and destination must differ.");
    }

    private void validateCab(Cab cab) {
        if (cab.getBaseFare() != null && cab.getBaseFare() < 0 || cab.getPerKmRate() != null && cab.getPerKmRate() < 0
                || cab.getWaitingChargePerHour() != null && cab.getWaitingChargePerHour() < 0) {
            throw new IllegalArgumentException("Cab DEMO rates cannot be negative.");
        }
        if (cab.getSource().equalsIgnoreCase(cab.getDestination())) throw new IllegalArgumentException("Cab source and destination must differ.");
    }

    private void validateRestaurant(Restaurant restaurant) {
        if (restaurant.getPriceRangeMin() != null && restaurant.getPriceRangeMin() < 0
                || restaurant.getPriceRangeMax() != null && restaurant.getPriceRangeMax() < 0) {
            throw new IllegalArgumentException("Restaurant price-range metadata cannot be negative.");
        }
        if (restaurant.getPriceRangeMin() != null && restaurant.getPriceRangeMax() != null
                && restaurant.getPriceRangeMin() > restaurant.getPriceRangeMax()) {
            throw new IllegalArgumentException("Restaurant price-range minimum cannot exceed its maximum.");
        }
    }
}
