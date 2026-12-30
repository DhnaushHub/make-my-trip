package com.makemytrip.makemytrip.pricing.service;

import com.makemytrip.makemytrip.config.DemoPricingProperties;
import com.makemytrip.makemytrip.config.DemoPricingProperties.ServiceChargeRule;
import com.makemytrip.makemytrip.exception.ResourceNotFoundException;
import com.makemytrip.makemytrip.models.Bus;
import com.makemytrip.makemytrip.models.Cab;
import com.makemytrip.makemytrip.models.Flight;
import com.makemytrip.makemytrip.models.Hotel;
import com.makemytrip.makemytrip.models.Restaurant;
import com.makemytrip.makemytrip.models.Train;
import com.makemytrip.makemytrip.pricing.dto.BusQuoteRequest;
import com.makemytrip.makemytrip.pricing.dto.CabQuoteRequest;
import com.makemytrip.makemytrip.pricing.dto.DemoPricingConfigResponse;
import com.makemytrip.makemytrip.pricing.dto.FlightQuoteRequest;
import com.makemytrip.makemytrip.pricing.dto.HotelQuoteRequest;
import com.makemytrip.makemytrip.pricing.dto.PassengerFareLine;
import com.makemytrip.makemytrip.pricing.dto.PricingLineItem;
import com.makemytrip.makemytrip.pricing.dto.PricingQuoteResponse;
import com.makemytrip.makemytrip.pricing.dto.RestaurantQuoteRequest;
import com.makemytrip.makemytrip.pricing.dto.TrainQuoteRequest;
import com.makemytrip.makemytrip.repositories.BusRepository;
import com.makemytrip.makemytrip.repositories.CabRepository;
import com.makemytrip.makemytrip.repositories.FlightRepository;
import com.makemytrip.makemytrip.repositories.HotelRepository;
import com.makemytrip.makemytrip.repositories.PricingConfigurationRepository;
import com.makemytrip.makemytrip.repositories.RestaurantRepository;
import com.makemytrip.makemytrip.repositories.TrainRepository;
import org.springframework.data.repository.CrudRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.MathContext;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Centralized, database-backed SAMPLE/DEMO pricing and fare calculation engine.
 * All currency math uses BigDecimal with HALF_UP rounding in INR.
 * Client-submitted prices or totals are never trusted.
 */
@Service
public class PricingEngineService {

    private static final BigDecimal ONE_HUNDRED = new BigDecimal("100");
    private static final BigDecimal MINUTES_PER_HOUR = new BigDecimal("60");
    private static final String DEMO_BADGE = "SAMPLE / DEMO";

    private final FlightRepository flightRepository;
    private final TrainRepository trainRepository;
    private final BusRepository busRepository;
    private final CabRepository cabRepository;
    private final HotelRepository hotelRepository;
    private final RestaurantRepository restaurantRepository;
    private final DemoPricingProperties properties;
    private final PricingConfigurationRepository pricingConfigurationRepository;

    public PricingEngineService(
            FlightRepository flightRepository,
            TrainRepository trainRepository,
            BusRepository busRepository,
            CabRepository cabRepository,
            HotelRepository hotelRepository,
            RestaurantRepository restaurantRepository,
            PricingConfigurationRepository pricingConfigurationRepository,
            DemoPricingProperties properties
    ) {
        this.flightRepository = flightRepository;
        this.trainRepository = trainRepository;
        this.busRepository = busRepository;
        this.cabRepository = cabRepository;
        this.hotelRepository = hotelRepository;
        this.restaurantRepository = restaurantRepository;
        this.pricingConfigurationRepository = pricingConfigurationRepository;
        this.properties = properties;
    }

    public DemoPricingConfigResponse getConfigSummary() {
        return new DemoPricingConfigResponse(
                properties.getCurrency(),
                properties.getScale(),
                RoundingMode.HALF_UP.name(),
                properties.getDisclaimer(),
                properties.getServices(),
                properties.getCabPerKmRates(),
                properties.getCabDefaultPerKmRate()
        );
    }

    public PricingQuoteResponse quoteFlight(FlightQuoteRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Flight quote request is required.");
        }
        Flight flight = findEntity(flightRepository, request.flightId(), "Flight");
        BigDecimal farePerPassenger = requirePositivePrice(flight.getPrice(), "Flight fare");

        int adults = request.adults() != null
                ? request.adults()
                : (request.passengers() != null ? request.passengers() : 1);
        int children = request.children() != null ? request.children() : 0;
        int infants = request.infants() != null ? request.infants() : 0;

        if (adults < 1) {
            throw new IllegalArgumentException("At least 1 adult passenger is required.");
        }
        if (children < 0 || infants < 0) {
            throw new IllegalArgumentException("Passenger counts cannot be negative.");
        }
        if (infants > adults) {
            throw new IllegalArgumentException("Infant count cannot exceed adult passenger count.");
        }
        int totalPassengers = adults + children + infants;
        if (totalPassengers > 9) {
            throw new IllegalArgumentException("Total passengers cannot exceed 9 per flight request.");
        }
        if (totalPassengers > flight.getAvailableSeats()) {
            throw new IllegalArgumentException(
                    "Requested passenger count (" + totalPassengers + ") exceeds available sample seats (" + flight.getAvailableSeats() + ")."
            );
        }

        String storedClass = defaultIfBlank(flight.getCabinClass(), "Economy");
        if (hasText(request.travelClass()) && !storedClass.equalsIgnoreCase(request.travelClass().trim())) {
            throw new IllegalArgumentException(
                    "Selected travel class '" + request.travelClass().trim() + "' is not available on this flight (available: " + storedClass + ")."
            );
        }

        List<PassengerFareLine> passengerLines = new ArrayList<>();
        passengerLines.add(new PassengerFareLine(
                "Adult",
                adults,
                farePerPassenger,
                round(farePerPassenger.multiply(BigDecimal.valueOf(adults))),
                "Sample flight listing uses uniform per-passenger fare"
        ));
        if (children > 0) {
            passengerLines.add(new PassengerFareLine(
                    "Child",
                    children,
                    farePerPassenger,
                    round(farePerPassenger.multiply(BigDecimal.valueOf(children))),
                    "Sample flight listing uses uniform per-passenger fare"
            ));
        }
        if (infants > 0) {
            passengerLines.add(new PassengerFareLine(
                    "Infant",
                    infants,
                    farePerPassenger,
                    round(farePerPassenger.multiply(BigDecimal.valueOf(infants))),
                    "Sample flight listing uses uniform per-passenger fare"
            ));
        }

        BigDecimal baseFare = round(farePerPassenger.multiply(BigDecimal.valueOf(totalPassengers)));

        ChargeLedger ledger = new ChargeLedger();
        ledger.add("FLIGHT_BASE_FARE", "Flight base fare (" + totalPassengers + " passenger(s) × ₹" + baseUnitString(farePerPassenger) + ")",
                "BASE", "PER_UNIT", farePerPassenger, baseFare, "Stored DEMO catalog fare");

        if (request.selectedAddOns() != null) {
            Set<String> seenAddOns = new LinkedHashSet<>();
            for (String rawAddOn : request.selectedAddOns()) {
                if (!hasText(rawAddOn)) {
                    continue;
                }
                String normalized = rawAddOn.trim().toUpperCase(Locale.ROOT);
                if (!seenAddOns.add(normalized)) {
                    throw new IllegalArgumentException("Duplicate add-on selected: " + rawAddOn);
                }
                if ("INCLUDED_BAGGAGE".equals(normalized)) {
                    ledger.add(
                            "FLIGHT_ADDON_INCLUDED_BAGGAGE",
                            "Included baggage (" + defaultIfBlank(flight.getBaggageInfo(), "Standard sample baggage") + ")",
                            "EXTRA",
                            "FIXED",
                            BigDecimal.ZERO,
                            round(BigDecimal.ZERO),
                            "Included in sample listing"
                    );
                } else {
                    throw new IllegalArgumentException("Unsupported flight add-on: " + rawAddOn.trim());
                }
            }
        }

        ServiceChargeRule rule = loadServiceChargeRule("flight");
        applyConfiguredServiceCharges(ledger, rule, baseFare);

        BigDecimal finalAmount = round(baseFare.add(ledger.taxesTotal).add(ledger.chargesTotal).add(ledger.extrasTotal));

        Map<String, Object> details = new LinkedHashMap<>();
        details.put("flightNo", flight.getFlightNo());
        details.put("airline", flight.getAirline());
        details.put("from", flight.getFrom());
        details.put("to", flight.getTo());
        details.put("scheduledDate", flight.getScheduledDate());
        details.put("travelClass", storedClass);
        details.put("adults", adults);
        details.put("children", children);
        details.put("infants", infants);
        details.put("passengerCount", totalPassengers);
        details.put("farePerPassenger", farePerPassenger);
        details.put("baggageInfo", flight.getBaggageInfo());
        details.put("availableSeats", flight.getAvailableSeats());

        String formula = "Base Fare (₹" + farePerPassenger + " × " + totalPassengers + " = ₹" + baseFare
                + ") + DEMO Taxes & Charges (₹" + ledger.taxesTotal.add(ledger.chargesTotal)
                + ") + Add-ons (₹" + ledger.extrasTotal + ") = ₹" + finalAmount;

        List<String> steps = List.of(
                "Loaded flight " + flight.getFlightNo() + " (" + storedClass + ") fare ₹" + farePerPassenger + " from database.",
                "Computed Base Fare = ₹" + farePerPassenger + " × " + totalPassengers + " passenger(s) = ₹" + baseFare + ".",
                "Applied centralized DEMO flight charges (non-live): taxes ₹" + ledger.taxesTotal + ", service fee ₹" + ledger.chargesTotal + ", add-ons ₹" + ledger.extrasTotal + ".",
                "Rounded final DEMO total in INR (" + RoundingMode.HALF_UP.name() + "): ₹" + finalAmount + "."
        );

        return new PricingQuoteResponse(
                "FLIGHT",
                flight.getId(),
                flight.getAirline() + " · " + flight.getFlightNo(),
                properties.getCurrency(),
                baseFare,
                round(BigDecimal.ZERO),
                ledger.taxesTotal,
                ledger.chargesTotal,
                ledger.extrasTotal,
                finalAmount,
                true,
                true,
                "SAMPLE_DEMO_QUOTE",
                DEMO_BADGE,
                properties.getDisclaimer(),
                formula,
                steps,
                details,
                passengerLines,
                ledger.items,
                Instant.now()
        );
    }

    public PricingQuoteResponse quoteTrain(TrainQuoteRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Train quote request is required.");
        }
        Train train = findEntity(trainRepository, request.trainId(), "Train");
        BigDecimal classFare = requirePositivePrice(train.getPrice(), "Train class fare");

        int passengers = request.passengerCount() == null ? 0 : request.passengerCount();
        if (passengers < 1 || passengers > 9) {
            throw new IllegalArgumentException("Passenger count must be between 1 and 9.");
        }
        if (passengers > train.getAvailableSeats()) {
            throw new IllegalArgumentException(
                    "Requested passenger count (" + passengers + ") exceeds available sample berths (" + train.getAvailableSeats() + ")."
            );
        }

        String storedClass = defaultIfBlank(train.getTrainClass(), "");
        if (!hasText(storedClass)) {
            throw new IllegalArgumentException("Train record has no valid travel class configured.");
        }
        String selectedClass = hasText(request.travelClass()) ? request.travelClass().trim() : storedClass;
        if (!storedClass.equalsIgnoreCase(selectedClass)) {
            throw new IllegalArgumentException(
                    "Selected class '" + selectedClass + "' does not match the priced database record class '" + storedClass + "'."
            );
        }

        BigDecimal baseFare = round(classFare.multiply(BigDecimal.valueOf(passengers)));

        ChargeLedger ledger = new ChargeLedger();
        ledger.add("TRAIN_BASE_FARE", "Class " + storedClass + " fare (" + passengers + " passenger(s) × ₹" + classFare + ")",
                "BASE", "PER_UNIT", classFare, baseFare, "Stored DEMO catalog fare");

        ServiceChargeRule rule = loadServiceChargeRule("train");
        applyConfiguredServiceCharges(ledger, rule, baseFare);

        BigDecimal finalAmount = round(baseFare.add(ledger.taxesTotal).add(ledger.chargesTotal));

        Map<String, Object> details = new LinkedHashMap<>();
        details.put("trainNumber", train.getTrainNumber());
        details.put("trainName", train.getTrainName());
        details.put("source", train.getSource());
        details.put("destination", train.getDestination());
        details.put("travelClass", storedClass);
        details.put("passengerCount", passengers);
        details.put("classFare", classFare);
        details.put("availableSeats", train.getAvailableSeats());
        if (train.getDistanceKm() != null) {
            details.put("distanceKm", train.getDistanceKm());
        }

        String formula = "Base Fare (₹" + classFare + " × " + passengers + " = ₹" + baseFare
                + ") + DEMO Sample Charges (₹" + ledger.taxesTotal.add(ledger.chargesTotal) + ") = ₹" + finalAmount;

        List<String> steps = List.of(
                "Verified train #" + train.getTrainNumber() + " class " + storedClass + " fare ₹" + classFare + " from database.",
                "Validated berth availability (" + passengers + " requested of " + train.getAvailableSeats() + " sample berths).",
                "Computed Base Fare = ₹" + classFare + " × " + passengers + " = ₹" + baseFare + ".",
                "Applied centralized DEMO rail charges: ₹" + ledger.taxesTotal.add(ledger.chargesTotal) + " -> Final DEMO total ₹" + finalAmount + "."
        );

        return new PricingQuoteResponse(
                "TRAIN",
                train.getId(),
                train.getTrainName() + " (" + train.getTrainNumber() + ")",
                properties.getCurrency(),
                baseFare,
                round(BigDecimal.ZERO),
                ledger.taxesTotal,
                ledger.chargesTotal,
                round(BigDecimal.ZERO),
                finalAmount,
                true,
                true,
                "SAMPLE_DEMO_QUOTE",
                DEMO_BADGE,
                properties.getDisclaimer(),
                formula,
                steps,
                details,
                List.of(new PassengerFareLine("Passenger (" + storedClass + ")", passengers, classFare, baseFare, "Class " + storedClass + " sample fare")),
                ledger.items,
                Instant.now()
        );
    }

    public PricingQuoteResponse quoteBus(BusQuoteRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Bus quote request is required.");
        }
        Bus bus = findEntity(busRepository, request.busId(), "Bus");
        BigDecimal farePerSeat = requirePositivePrice(bus.getPrice(), "Bus fare per seat");

        List<String> normalizedSeats = new ArrayList<>();
        if (request.selectedSeats() != null) {
            Set<String> seenSeats = new LinkedHashSet<>();
            for (String seat : request.selectedSeats()) {
                if (!hasText(seat)) {
                    throw new IllegalArgumentException("Selected seat codes cannot be blank.");
                }
                String cleanSeat = seat.trim().toUpperCase(Locale.ROOT);
                if (!seenSeats.add(cleanSeat)) {
                    throw new IllegalArgumentException("Duplicate seat selected: " + cleanSeat);
                }
                normalizedSeats.add(cleanSeat);
            }
        }

        int seatCount;
        if (!normalizedSeats.isEmpty()) {
            if (request.seatCount() != null && request.seatCount() != normalizedSeats.size()) {
                throw new IllegalArgumentException(
                        "Requested seat count (" + request.seatCount() + ") must match selected seats count (" + normalizedSeats.size() + ")."
                );
            }
            seatCount = normalizedSeats.size();
        } else if (request.seatCount() != null) {
            seatCount = request.seatCount();
        } else {
            throw new IllegalArgumentException("Either seatCount or selectedSeats must be provided.");
        }

        if (seatCount < 1) {
            throw new IllegalArgumentException("Seat count must be at least 1.");
        }
        if (seatCount > bus.getAvailableSeats()) {
            throw new IllegalArgumentException(
                    "Requested seats (" + seatCount + ") exceed available sample bus inventory (" + bus.getAvailableSeats() + ")."
            );
        }

        String storedBusType = defaultIfBlank(bus.getBusType(), "Standard Coach");
        if (hasText(request.busType()) && !storedBusType.equalsIgnoreCase(request.busType().trim())) {
            throw new IllegalArgumentException(
                    "Selected bus type '" + request.busType().trim() + "' does not match this listing (" + storedBusType + ")."
            );
        }

        BigDecimal baseFare = round(farePerSeat.multiply(BigDecimal.valueOf(seatCount)));

        ChargeLedger ledger = new ChargeLedger();
        ledger.add("BUS_BASE_FARE", "Bus seat fare (" + seatCount + " seat(s) × ₹" + farePerSeat + ")",
                "BASE", "PER_UNIT", farePerSeat, baseFare, "Stored DEMO catalog fare");

        ServiceChargeRule rule = loadServiceChargeRule("bus");
        applyConfiguredServiceCharges(ledger, rule, baseFare);

        BigDecimal finalAmount = round(baseFare.add(ledger.taxesTotal).add(ledger.chargesTotal));

        Map<String, Object> details = new LinkedHashMap<>();
        details.put("operatorName", bus.getOperatorName());
        details.put("busType", storedBusType);
        details.put("source", bus.getSource());
        details.put("destination", bus.getDestination());
        details.put("seatCount", seatCount);
        details.put("selectedSeats", normalizedSeats);
        details.put("farePerSeat", farePerSeat);
        details.put("availableSeats", bus.getAvailableSeats());

        String formula = "Base Fare (₹" + farePerSeat + " × " + seatCount + " seat(s) = ₹" + baseFare
                + ") + DEMO Sample Charges (₹" + ledger.taxesTotal.add(ledger.chargesTotal) + ") = ₹" + finalAmount;

        List<String> steps = List.of(
                "Loaded bus " + bus.getOperatorName() + " (" + storedBusType + ") fare ₹" + farePerSeat + " per seat.",
                "Validated " + seatCount + " seat(s) against " + bus.getAvailableSeats() + " available sample seats.",
                "Computed Base Fare = ₹" + farePerSeat + " × " + seatCount + " = ₹" + baseFare + ".",
                "Applied centralized DEMO bus charges: tax ₹" + ledger.taxesTotal + ", booking fee ₹" + ledger.chargesTotal + " -> Final DEMO total ₹" + finalAmount + "."
        );

        return new PricingQuoteResponse(
                "BUS",
                bus.getId(),
                bus.getOperatorName(),
                properties.getCurrency(),
                baseFare,
                round(BigDecimal.ZERO),
                ledger.taxesTotal,
                ledger.chargesTotal,
                round(BigDecimal.ZERO),
                finalAmount,
                true,
                true,
                "SAMPLE_DEMO_QUOTE",
                DEMO_BADGE,
                properties.getDisclaimer(),
                formula,
                steps,
                details,
                List.of(new PassengerFareLine("Seat", seatCount, farePerSeat, baseFare,
                        normalizedSeats.isEmpty() ? storedBusType : "Seats: " + String.join(", ", normalizedSeats))),
                ledger.items,
                Instant.now()
        );
    }

    public PricingQuoteResponse quoteCab(CabQuoteRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Cab quote request is required.");
        }
        Cab cab = findEntity(cabRepository, request.cabId(), "Cab");
        if (!cab.isActive()) {
            throw new IllegalArgumentException("Selected cab listing is currently inactive.");
        }
        BigDecimal baseFare = requirePositivePrice(cab.getPrice(), "Cab base fare");

        int passengers = request.passengers() != null ? request.passengers() : 1;
        if (passengers < 1) {
            throw new IllegalArgumentException("Passenger count must be at least 1.");
        }
        if (passengers > cab.getAvailableSeats()) {
            throw new IllegalArgumentException(
                    "Requested passengers (" + passengers + ") exceed vehicle seat capacity (" + cab.getAvailableSeats() + ")."
            );
        }

        String pickup = hasText(request.pickupLocation()) ? request.pickupLocation().trim() : cab.getSource();
        String drop = hasText(request.dropLocation()) ? request.dropLocation().trim() : cab.getDestination();
        if (pickup.equalsIgnoreCase(drop)) {
            throw new IllegalArgumentException("Pickup location and drop location must be different.");
        }

        String storedCategory = defaultIfBlank(cab.getCategory(), cab.getVehicleType());
        if (hasText(request.vehicleCategory())) {
            String requestedCat = request.vehicleCategory().trim();
            boolean matchesCategory = storedCategory.equalsIgnoreCase(requestedCat)
                    || (hasText(cab.getVehicleType()) && cab.getVehicleType().equalsIgnoreCase(requestedCat));
            if (!matchesCategory) {
                throw new IllegalArgumentException(
                        "Requested vehicle category '" + requestedCat + "' does not match this cab (" + storedCategory + ")."
                );
            }
        }

        ChargeLedger ledger = new ChargeLedger();
        ledger.add("CAB_BASE_FARE", "Cab base fare (" + storedCategory + ", per vehicle — not multiplied by passengers)",
                "BASE", "FIXED", baseFare, baseFare, "Stored DEMO vehicle base fare");

        // A route-provider measured distance (when supplied by the caller after a
        // successful /api/maps/distance call) takes precedence over the stored
        // sample distance. Both are labelled; neither is invented.
        boolean hasRouteDistance = request.routeDistanceKm() != null && request.routeDistanceKm().signum() > 0;
        boolean distanceKnown = hasRouteDistance
                || (cab.getDistanceKm() != null && cab.getDistanceKm() > 0);
        double effectiveDistanceKm = hasRouteDistance
                ? request.routeDistanceKm().doubleValue()
                : (cab.getDistanceKm() != null ? cab.getDistanceKm() : 0.0);
        String distanceSource = hasRouteDistance ? "ROUTE_PROVIDER" : "SAMPLE_LISTING";
        BigDecimal perKmCharge = round(BigDecimal.ZERO);
        BigDecimal distanceCharge = round(BigDecimal.ZERO);
        if (distanceKnown) {
            if (cab.getPerKmRate() != null && cab.getPerKmRate() < 0) {
                throw new IllegalArgumentException("Cab per-kilometer rate cannot be negative.");
            }
            perKmCharge = cab.getPerKmRate() != null
                    ? round(BigDecimal.valueOf(cab.getPerKmRate()))
                    : round(properties.cabPerKmRateFor(storedCategory));
            distanceCharge = round(BigDecimal.valueOf(effectiveDistanceKm).multiply(perKmCharge));
            ledger.add(
                    "CAB_DISTANCE_CHARGE",
                    "Distance charge (" + effectiveDistanceKm + " km × ₹" + perKmCharge + "/km)",
                    "DISTANCE",
                    "PER_KM",
                    perKmCharge,
                    distanceCharge,
                    (cab.getPerKmRate() != null ? "DB sample per-km rate" : "Configured DEMO category rate")
                            + (hasRouteDistance ? " · route-measured distance" : "")
            );
        }

        int waitingMinutes = request.waitingMinutes() != null ? request.waitingMinutes() : 0;
        if (waitingMinutes > 0) {
            if (cab.getWaitingChargePerHour() == null || cab.getWaitingChargePerHour() <= 0) {
                throw new IllegalArgumentException("Waiting charges are not supported for this cab listing.");
            }
            BigDecimal hourlyRate = round(BigDecimal.valueOf(cab.getWaitingChargePerHour()));
            BigDecimal waitingAmount = round(
                    BigDecimal.valueOf(waitingMinutes)
                            .divide(MINUTES_PER_HOUR, MathContext.DECIMAL128)
                            .multiply(hourlyRate)
            );
            ledger.add(
                    "CAB_WAITING_CHARGE",
                    "Waiting charge (" + waitingMinutes + " min @ ₹" + hourlyRate + "/hr)",
                    "EXTRA",
                    "PER_HOUR",
                    hourlyRate,
                    waitingAmount,
                    "DB sample waiting rate"
            );
        }

        BigDecimal fareBeforeTax = round(baseFare.add(distanceCharge).add(ledger.extrasTotal));
        ServiceChargeRule rule = loadServiceChargeRule("cab");
        applyConfiguredServiceCharges(ledger, rule, fareBeforeTax);

        BigDecimal finalAmount = round(fareBeforeTax.add(ledger.taxesTotal).add(ledger.chargesTotal));

        Map<String, Object> details = new LinkedHashMap<>();
        details.put("providerName", cab.getProviderName());
        details.put("vehicleType", cab.getVehicleType());
        details.put("vehicleCategory", storedCategory);
        details.put("pickupLocation", pickup);
        details.put("dropLocation", drop);
        details.put("passengers", passengers);
        details.put("seatCapacity", cab.getAvailableSeats());
        details.put("perVehiclePricing", true);
        details.put("distanceAvailable", distanceKnown);
        details.put("distanceSource", distanceKnown ? distanceSource : null);
        details.put("estimatedDistanceKm", distanceKnown ? effectiveDistanceKm : null);
        details.put("perKmCharge", distanceKnown ? perKmCharge : null);
        details.put("estimatedDurationMinutes", cab.getEtaMinutes());
        details.put("distanceNote", !distanceKnown
                ? "Estimated fare only: reliable route distance is unavailable in sample data."
                : hasRouteDistance
                ? "Route-measured distance supplied by the configured routing provider (" + effectiveDistanceKm + " km)."
                : "Sample route distance from database (" + effectiveDistanceKm + " km)");

        String formula = distanceKnown
                ? "Base Fare (₹" + baseFare + ") + Distance (" + effectiveDistanceKm + " km × ₹" + perKmCharge + " = ₹" + distanceCharge
                        + ") + Extras (₹" + ledger.extrasTotal + ") + DEMO Charges (₹" + ledger.taxesTotal.add(ledger.chargesTotal) + ") = ₹" + finalAmount
                : "Sample Base Fare (₹" + baseFare + ") + Distance (Unavailable — Estimate Only) + Extras (₹" + ledger.extrasTotal
                        + ") + DEMO Charges (₹" + ledger.taxesTotal.add(ledger.chargesTotal) + ") = ₹" + finalAmount;

        List<String> steps = new ArrayList<>();
        steps.add("Loaded cab " + cab.getProviderName() + " (" + storedCategory + ") base fare ₹" + baseFare + " per vehicle (not multiplied by " + passengers + " passenger(s)).");
        if (distanceKnown) {
            steps.add("Calculated distance charge = " + effectiveDistanceKm + " km ("
                    + (hasRouteDistance ? "route provider" : "sample listing") + ") × ₹" + perKmCharge + "/km = ₹" + distanceCharge + ".");
        } else {
            steps.add("Route distance is unavailable in this sample cab record; distance was not fabricated and fare is marked as an estimate.");
        }
        if (waitingMinutes > 0) {
            steps.add("Added waiting charge for " + waitingMinutes + " minutes = ₹" + ledger.extrasTotal + ".");
        }
        steps.add("Applied centralized DEMO cab charges: tax ₹" + ledger.taxesTotal + ", dispatch fee ₹" + ledger.chargesTotal + " -> Final estimated DEMO fare ₹" + finalAmount + ".");

        return new PricingQuoteResponse(
                "CAB",
                cab.getId(),
                cab.getProviderName() + " · " + storedCategory,
                properties.getCurrency(),
                baseFare,
                distanceCharge,
                ledger.taxesTotal,
                ledger.chargesTotal,
                ledger.extrasTotal,
                finalAmount,
                true,
                true,
                distanceKnown ? "SAMPLE_DEMO_ESTIMATE" : "SAMPLE_DEMO_ESTIMATE_NO_DISTANCE",
                DEMO_BADGE,
                properties.getDisclaimer(),
                formula,
                steps,
                details,
                List.of(),
                ledger.items,
                Instant.now()
        );
    }

    public PricingQuoteResponse quoteHotel(HotelQuoteRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Hotel quote request is required.");
        }
        Hotel hotel = findEntity(hotelRepository, request.hotelId(), "Hotel");

        LocalDate checkIn = parseDate(request.checkInDate(), "Check-in date");
        LocalDate checkOut = parseDate(request.checkOutDate(), "Check-out date");
        if (checkIn.isBefore(LocalDate.now())) {
            throw new IllegalArgumentException("Check-in date cannot be in the past.");
        }
        if (!checkOut.isAfter(checkIn)) {
            throw new IllegalArgumentException("Check-out date must be after check-in date.");
        }
        long nights = ChronoUnit.DAYS.between(checkIn, checkOut);

        int rooms = request.rooms() == null ? 0 : request.rooms();
        if (rooms <= 0) {
            throw new IllegalArgumentException("Room count must be greater than zero.");
        }
        int adults = request.adults() != null ? request.adults() : 1;
        int children = request.children() != null ? request.children() : 0;
        if (adults < 1 || children < 0) {
            throw new IllegalArgumentException("At least 1 adult is required and children count cannot be negative.");
        }
        int totalGuests = adults + children;

        String resolvedRoomType;
        BigDecimal ratePerNight;
        int availableRooms;
        int maxGuestsPerRoom;

        if (hotel.getRoomTypes() != null && !hotel.getRoomTypes().isEmpty()) {
            String target = hasText(request.roomType())
                    ? request.roomType().trim()
                    : hotel.getRoomTypes().get(0).getRoomType();
            Hotel.RoomTypeOption matched = hotel.getRoomTypes().stream()
                    .filter(opt -> opt.getRoomType() != null && opt.getRoomType().equalsIgnoreCase(target))
                    .findFirst()
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Selected room type '" + target + "' does not belong to hotel '" + hotel.getHotelName() + "'."
                    ));
            resolvedRoomType = matched.getRoomType();
            ratePerNight = requirePositivePrice(matched.getPricePerNight(), "Room rate per night");
            availableRooms = matched.getAvailableRooms();
            maxGuestsPerRoom = matched.getMaxGuests() != null ? matched.getMaxGuests() : hotel.getMaxGuests();
        } else {
            String requestedType = hasText(request.roomType()) ? request.roomType().trim() : "Standard Room";
            if (!"Standard Room".equalsIgnoreCase(requestedType) && !"Standard".equalsIgnoreCase(requestedType)) {
                throw new IllegalArgumentException(
                        "Selected room type '" + requestedType + "' is not offered by '" + hotel.getHotelName() + "' (available: Standard Room)."
                );
            }
            resolvedRoomType = "Standard Room";
            ratePerNight = requirePositivePrice(hotel.getPricePerNight(), "Hotel room rate per night");
            availableRooms = hotel.getAvailableRooms();
            maxGuestsPerRoom = hotel.getMaxGuests();
        }

        if (rooms > availableRooms) {
            throw new IllegalArgumentException(
                    "Requested rooms (" + rooms + ") exceed available sample room inventory (" + availableRooms + ")."
            );
        }
        if (maxGuestsPerRoom > 0 && totalGuests > maxGuestsPerRoom * rooms) {
            throw new IllegalArgumentException(
                    "Guest count (" + totalGuests + ") exceeds capacity for " + rooms + " room(s) (max " + (maxGuestsPerRoom * rooms) + ")."
            );
        }

        BigDecimal baseAmount = round(
                ratePerNight
                        .multiply(BigDecimal.valueOf(nights))
                        .multiply(BigDecimal.valueOf(rooms))
        );

        ChargeLedger ledger = new ChargeLedger();
        ledger.add(
                "HOTEL_BASE_STAY",
                resolvedRoomType + " (" + nights + " night(s) × " + rooms + " room(s) × ₹" + ratePerNight + "/night)",
                "BASE",
                "PER_NIGHT_ROOM",
                ratePerNight,
                baseAmount,
                "Stored DEMO nightly room rate"
        );

        if (request.selectedExtras() != null && !request.selectedExtras().isEmpty()) {
            List<Hotel.ExtraOption> supported = hotel.getSupportedExtras();
            if (supported == null || supported.isEmpty()) {
                throw new IllegalArgumentException("Selected extras are not supported for this hotel listing.");
            }
            Set<String> seenExtras = new LinkedHashSet<>();
            for (String extraCode : request.selectedExtras()) {
                if (!hasText(extraCode)) {
                    continue;
                }
                String cleanCode = extraCode.trim().toUpperCase(Locale.ROOT);
                if (!seenExtras.add(cleanCode)) {
                    throw new IllegalArgumentException("Duplicate hotel extra selected: " + cleanCode);
                }
                Hotel.ExtraOption matchedExtra = supported.stream()
                        .filter(opt -> opt.getCode() != null && opt.getCode().equalsIgnoreCase(cleanCode))
                        .findFirst()
                        .orElseThrow(() -> new IllegalArgumentException("Unsupported hotel extra: " + extraCode.trim()));
                BigDecimal extraUnit = requirePositivePrice(matchedExtra.getPrice(), "Hotel extra price");
                BigDecimal multiplier = matchedExtra.isPerNight()
                        ? BigDecimal.valueOf(nights).multiply(BigDecimal.valueOf(rooms))
                        : BigDecimal.valueOf(rooms);
                BigDecimal extraAmount = round(extraUnit.multiply(multiplier));
                ledger.add(
                        "HOTEL_EXTRA_" + cleanCode,
                        defaultIfBlank(matchedExtra.getLabel(), cleanCode),
                        "EXTRA",
                        matchedExtra.isPerNight() ? "PER_NIGHT_ROOM" : "PER_ROOM",
                        extraUnit,
                        extraAmount,
                        "Hotel sample extra"
                );
            }
        }

        BigDecimal taxableAmount = round(baseAmount.add(ledger.extrasTotal));
        ServiceChargeRule rule = loadServiceChargeRule("hotel");
        applyConfiguredServiceCharges(ledger, rule, taxableAmount);

        BigDecimal finalAmount = round(taxableAmount.add(ledger.taxesTotal).add(ledger.chargesTotal));

        Map<String, Object> details = new LinkedHashMap<>();
        details.put("hotelName", hotel.getHotelName());
        details.put("location", hotel.getLocation());
        details.put("roomType", resolvedRoomType);
        details.put("checkInDate", checkIn.toString());
        details.put("checkOutDate", checkOut.toString());
        details.put("nights", nights);
        details.put("rooms", rooms);
        details.put("adults", adults);
        details.put("children", children);
        details.put("totalGuests", totalGuests);
        details.put("pricePerNight", ratePerNight);
        details.put("availableRooms", availableRooms);

        String formula = "Base Amount (₹" + ratePerNight + " × " + nights + " night(s) × " + rooms + " room(s) = ₹" + baseAmount
                + ") + Extras (₹" + ledger.extrasTotal + ") + DEMO Taxes & Service Fee (₹" + ledger.taxesTotal.add(ledger.chargesTotal)
                + ") = ₹" + finalAmount;

        List<String> steps = List.of(
                "Computed stay length = " + checkOut + " − " + checkIn + " = " + nights + " night(s).",
                "Verified room type '" + resolvedRoomType + "' (₹" + ratePerNight + "/night) and inventory (" + rooms + " of " + availableRooms + " rooms).",
                "Computed Base Amount = ₹" + ratePerNight + " × " + nights + " × " + rooms + " = ₹" + baseAmount + ".",
                "Applied centralized DEMO hotel taxes & charges: tax ₹" + ledger.taxesTotal + ", service fee ₹" + ledger.chargesTotal + ", extras ₹" + ledger.extrasTotal + " -> Final DEMO total ₹" + finalAmount + "."
        );

        return new PricingQuoteResponse(
                "HOTEL",
                hotel.getId(),
                hotel.getHotelName(),
                properties.getCurrency(),
                baseAmount,
                round(BigDecimal.ZERO),
                ledger.taxesTotal,
                ledger.chargesTotal,
                ledger.extrasTotal,
                finalAmount,
                true,
                true,
                "SAMPLE_DEMO_QUOTE",
                DEMO_BADGE,
                properties.getDisclaimer(),
                formula,
                steps,
                details,
                List.of(),
                ledger.items,
                Instant.now()
        );
    }

    public PricingQuoteResponse quoteRestaurant(RestaurantQuoteRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Restaurant quote request is required.");
        }
        Restaurant restaurant = findEntity(restaurantRepository, request.restaurantId(), "Restaurant");
        if (!restaurant.isActive()) {
            throw new IllegalArgumentException("Selected restaurant is currently inactive.");
        }

        LocalDate reservationDate = parseDate(request.reservationDate(), "Reservation date");
        if (reservationDate.isBefore(LocalDate.now())) {
            throw new IllegalArgumentException("Reservation date cannot be in the past.");
        }
        String reservationTime = hasText(request.reservationTime()) ? request.reservationTime().trim() : null;
        if (reservationTime != null) {
            try {
                LocalTime.parse(reservationTime);
            } catch (DateTimeParseException exception) {
                throw new IllegalArgumentException("Reservation time must use HH:mm format.");
            }
        }

        int guests = request.guests() == null ? 0 : request.guests();
        if (guests < 1) {
            throw new IllegalArgumentException("Guest count must be at least 1.");
        }
        if (restaurant.getGuestCapacity() > 0 && guests > restaurant.getGuestCapacity()) {
            throw new IllegalArgumentException(
                    "Requested guest count (" + guests + ") exceeds sample seating capacity (" + restaurant.getGuestCapacity() + ")."
            );
        }

        boolean hasExplicitDbCharge = restaurant.getReservationCharge() != null
                && restaurant.getReservationCharge() > 0
                && hasText(restaurant.getReservationChargeRule());

        Map<String, Object> details = new LinkedHashMap<>();
        details.put("restaurantName", restaurant.getName());
        details.put("location", restaurant.getLocation());
        details.put("cuisine", restaurant.getCuisine());
        details.put("openingHours", restaurant.getOpeningHours());
        details.put("reservationDate", reservationDate.toString());
        details.put("reservationTime", reservationTime);
        details.put("guests", guests);
        details.put("guestCapacity", restaurant.getGuestCapacity());
        details.put("chargeApplicable", hasExplicitDbCharge);

        if (!hasExplicitDbCharge) {
            List<String> steps = List.of(
                    "Verified restaurant '" + restaurant.getName() + "' availability for " + guests + " guest(s) on " + reservationDate + (reservationTime != null ? " at " + reservationTime : "") + ".",
                    "No explicit reservation charge rule exists in the database for this restaurant.",
                    "No food bill, menu price, table fee, or advance payment is invented. Payable reservation amount is Not Applicable."
            );
            return new PricingQuoteResponse(
                    "RESTAURANT",
                    restaurant.getId(),
                    restaurant.getName(),
                    properties.getCurrency(),
                    null,
                    null,
                    round(BigDecimal.ZERO),
                    round(BigDecimal.ZERO),
                    round(BigDecimal.ZERO),
                    null,
                    false,
                    false,
                    "RESERVATION_ONLY_NO_CHARGE",
                    DEMO_BADGE,
                    "Reservation request only (SAMPLE/DEMO). No food bill, menu estimate, or advance table fee is generated.",
                    "Reservation only — no charge rule configured in database (amount not applicable).",
                    steps,
                    details,
                    List.of(),
                    List.of(),
                    Instant.now()
            );
        }

        BigDecimal reservationFee = round(BigDecimal.valueOf(restaurant.getReservationCharge()));
        ChargeLedger ledger = new ChargeLedger();
        ledger.add(
                "RESTAURANT_DB_RESERVATION_CHARGE",
                "Reservation charge (" + restaurant.getReservationChargeRule().trim() + ")",
                "FEE",
                "FIXED",
                reservationFee,
                reservationFee,
                "Explicit DB reservation charge rule"
        );
        ServiceChargeRule rule = loadServiceChargeRule("restaurant");
        applyConfiguredServiceCharges(ledger, rule, reservationFee);
        BigDecimal finalAmount = round(reservationFee.add(ledger.taxesTotal).add(ledger.chargesTotal));

        return new PricingQuoteResponse(
                "RESTAURANT",
                restaurant.getId(),
                restaurant.getName(),
                properties.getCurrency(),
                reservationFee,
                round(BigDecimal.ZERO),
                ledger.taxesTotal,
                ledger.chargesTotal,
                round(BigDecimal.ZERO),
                finalAmount,
                true,
                true,
                "SAMPLE_DEMO_RESERVATION_CHARGE",
                DEMO_BADGE,
                properties.getDisclaimer(),
                "DB Reservation Rule (" + restaurant.getReservationChargeRule().trim() + ") = ₹" + finalAmount,
                List.of(
                        "Loaded explicit reservation charge rule from database: " + restaurant.getReservationChargeRule().trim() + " (₹" + reservationFee + ").",
                        "No food bill or menu order is included."
                ),
                details,
                List.of(),
                ledger.items,
                Instant.now()
        );
    }

    /**
     * Loads service charge rule from MongoDB PricingConfiguration with fallback to DemoPricingProperties.
     * This allows admins to configure pricing via the admin interface while maintaining safe defaults.
     */
    private ServiceChargeRule loadServiceChargeRule(String serviceType) {
        // Try to load from MongoDB first
        try {
            Instant now = Instant.now();
            com.makemytrip.makemytrip.models.PricingConfiguration dbConfig =
                    pricingConfigurationRepository.findByServiceTypeIgnoreCaseAndActiveTrueOrderByEffectiveFromDesc(serviceType)
                            .stream()
                            .filter(config -> config.getEffectiveFrom() == null || !config.getEffectiveFrom().isAfter(now))
                            .filter(config -> config.getEffectiveUntil() == null || config.getEffectiveUntil().isAfter(now))
                            .findFirst()
                            .orElse(null);
            if (dbConfig != null) {
                DemoPricingProperties.ServiceChargeRule defaults = properties.ruleFor(serviceType);
                ServiceChargeRule rule = new ServiceChargeRule();
                rule.setPercentageRate(dbConfig.getTaxPercentage() != null ? dbConfig.getTaxPercentage() : defaults.getPercentageRate());
                rule.setPercentageCode(hasText(dbConfig.getTaxCode()) ? dbConfig.getTaxCode() : defaults.getPercentageCode());
                rule.setPercentageLabel(hasText(dbConfig.getTaxLabel()) ? dbConfig.getTaxLabel() : defaults.getPercentageLabel());
                rule.setFixedFee(dbConfig.getFixedCharge() != null ? dbConfig.getFixedCharge() : defaults.getFixedFee());
                rule.setFixedCode(hasText(dbConfig.getFixedCode()) ? dbConfig.getFixedCode() : defaults.getFixedCode());
                rule.setFixedLabel(hasText(dbConfig.getFixedLabel()) ? dbConfig.getFixedLabel() : defaults.getFixedLabel());
                rule.setCancellationPercent(dbConfig.getCancellationPercentage() != null
                        ? dbConfig.getCancellationPercentage()
                        : (defaults.getCancellationPercent() != null ? defaults.getCancellationPercent() : properties.cancellationPercentFor(serviceType)));
                return rule;
            }
        } catch (Exception e) {
            // Fall back to file-based configuration on any error
        }
        // Fallback to file-based configuration - convert DemoPricingProperties.ServiceChargeRule to internal type
        DemoPricingProperties.ServiceChargeRule demoRule = properties.ruleFor(serviceType);
        ServiceChargeRule rule = new ServiceChargeRule();
        rule.setPercentageRate(demoRule.getPercentageRate());
        rule.setPercentageCode(demoRule.getPercentageCode());
        rule.setPercentageLabel(demoRule.getPercentageLabel());
        rule.setFixedFee(demoRule.getFixedFee());
        rule.setFixedCode(demoRule.getFixedCode());
        rule.setFixedLabel(demoRule.getFixedLabel());
        rule.setCancellationPercent(demoRule.getCancellationPercent() != null ? demoRule.getCancellationPercent() : properties.cancellationPercentFor(serviceType));
        return rule;
    }

    /**
     * Internal service charge rule representation for pricing calculations.
     * Used to unify DB-based and file-based configuration.
     */
    private static class ServiceChargeRule {
        private BigDecimal percentageRate = BigDecimal.ZERO;
        private String percentageCode = "DEMO_PERCENT_TAX";
        private String percentageLabel = "DEMO sample tax";
        private BigDecimal fixedFee = BigDecimal.ZERO;
        private String fixedCode = "DEMO_FIXED_FEE";
        private String fixedLabel = "DEMO sample service charge";
        private BigDecimal cancellationPercent;

        public BigDecimal getPercentageRate() {
            return percentageRate;
        }

        public void setPercentageRate(BigDecimal percentageRate) {
            this.percentageRate = percentageRate == null ? BigDecimal.ZERO : percentageRate;
        }

        public String getPercentageCode() {
            return percentageCode;
        }

        public void setPercentageCode(String percentageCode) {
            this.percentageCode = percentageCode;
        }

        public String getPercentageLabel() {
            return percentageLabel;
        }

        public void setPercentageLabel(String percentageLabel) {
            this.percentageLabel = percentageLabel;
        }

        public BigDecimal getFixedFee() {
            return fixedFee;
        }

        public void setFixedFee(BigDecimal fixedFee) {
            this.fixedFee = fixedFee == null ? BigDecimal.ZERO : fixedFee;
        }

        public String getFixedCode() {
            return fixedCode;
        }

        public void setFixedCode(String fixedCode) {
            this.fixedCode = fixedCode;
        }

        public String getFixedLabel() {
            return fixedLabel;
        }

        public void setFixedLabel(String fixedLabel) {
            this.fixedLabel = fixedLabel;
        }

        public BigDecimal getCancellationPercent() {
            return cancellationPercent;
        }

        public void setCancellationPercent(BigDecimal cancellationPercent) {
            this.cancellationPercent = cancellationPercent;
        }
    }

    private void applyConfiguredServiceCharges(ChargeLedger ledger, ServiceChargeRule rule, BigDecimal taxableBase) {
        if (rule == null) {
            return;
        }
        BigDecimal pct = rule.getPercentageRate() == null ? BigDecimal.ZERO : rule.getPercentageRate();
        if (pct.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Configured percentage rate cannot be negative.");
        }
        if (pct.compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal taxAmount = round(
                    taxableBase.multiply(pct).divide(ONE_HUNDRED, MathContext.DECIMAL128)
            );
            ledger.add(
                    defaultIfBlank(rule.getPercentageCode(), "DEMO_PERCENT_TAX"),
                    defaultIfBlank(rule.getPercentageLabel(), "DEMO sample tax (" + pct + "%)"),
                    "TAX",
                    "PERCENTAGE",
                    round(pct),
                    taxAmount,
                    "Configured DEMO sample percentage"
            );
        }

        BigDecimal fixed = rule.getFixedFee() == null ? BigDecimal.ZERO : rule.getFixedFee();
        if (fixed.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Configured fixed fee cannot be negative.");
        }
        if (fixed.compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal fixedRounded = round(fixed);
            ledger.add(
                    defaultIfBlank(rule.getFixedCode(), "DEMO_FIXED_FEE"),
                    defaultIfBlank(rule.getFixedLabel(), "DEMO sample service charge"),
                    "FEE",
                    "FIXED",
                    fixedRounded,
                    fixedRounded,
                    "Configured DEMO sample fixed charge"
            );
        }
    }

    private <T> T findEntity(CrudRepository<T, String> repository, String id, String label) {
        if (!hasText(id)) {
            throw new IllegalArgumentException("Invalid " + label.toLowerCase(Locale.ROOT) + " ID.");
        }
        return repository.findById(id.trim())
                .orElseThrow(() -> new ResourceNotFoundException(label + " listing was not found."));
    }

    private BigDecimal requirePositivePrice(double rawPrice, String label) {
        if (Double.isNaN(rawPrice) || Double.isInfinite(rawPrice) || rawPrice <= 0) {
            throw new IllegalArgumentException(label + " must be greater than zero in the database.");
        }
        return round(BigDecimal.valueOf(rawPrice));
    }

    private LocalDate parseDate(String raw, String label) {
        if (!hasText(raw)) {
            throw new IllegalArgumentException(label + " is required.");
        }
        try {
            return LocalDate.parse(raw.trim());
        } catch (DateTimeParseException exception) {
            throw new IllegalArgumentException(label + " must use YYYY-MM-DD format.");
        }
    }

    private BigDecimal round(BigDecimal value) {
        return value.setScale(properties.getScale(), RoundingMode.HALF_UP);
    }

    private String baseUnitString(BigDecimal value) {
        return value.setScale(properties.getScale(), RoundingMode.HALF_UP).toPlainString();
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private static String defaultIfBlank(String value, String fallback) {
        return hasText(value) ? value.trim() : fallback;
    }

    /**
     * Collects pricing line items while preventing duplicate charge codes from ever being applied twice.
     */
    private final class ChargeLedger {
        private final Set<String> appliedCodes = new LinkedHashSet<>();
        private final List<PricingLineItem> items = new ArrayList<>();
        private BigDecimal taxesTotal = round(BigDecimal.ZERO);
        private BigDecimal chargesTotal = round(BigDecimal.ZERO);
        private BigDecimal extrasTotal = round(BigDecimal.ZERO);

        private void add(
                String code,
                String label,
                String category,
                String rateType,
                BigDecimal rateValue,
                BigDecimal amount,
                String demoLabel
        ) {
            String normalizedCode = code.trim().toUpperCase(Locale.ROOT);
            if (!appliedCodes.add(normalizedCode)) {
                throw new IllegalStateException("Duplicate pricing charge prevented for code: " + normalizedCode);
            }
            BigDecimal safeAmount = round(amount);
            items.add(new PricingLineItem(normalizedCode, label, category, rateType, rateValue, safeAmount, demoLabel));
            switch (category) {
                case "TAX" -> taxesTotal = round(taxesTotal.add(safeAmount));
                case "FEE" -> chargesTotal = round(chargesTotal.add(safeAmount));
                case "EXTRA" -> extrasTotal = round(extrasTotal.add(safeAmount));
                default -> {
                    // BASE and DISTANCE are tracked on their dedicated response fields
                }
            }
        }
    }
}
