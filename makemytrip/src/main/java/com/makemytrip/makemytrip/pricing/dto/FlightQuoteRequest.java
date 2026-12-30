package com.makemytrip.makemytrip.pricing.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

import java.math.BigDecimal;
import java.util.List;

public record FlightQuoteRequest(
        @NotBlank(message = "Flight ID is required.")
        String flightId,
        @Min(value = 1, message = "At least 1 adult passenger is required.")
        @Max(value = 9, message = "Maximum 9 adult passengers per request.")
        Integer adults,
        @Min(value = 0, message = "Child count cannot be negative.")
        @Max(value = 9, message = "Maximum 9 child passengers per request.")
        Integer children,
        @Min(value = 0, message = "Infant count cannot be negative.")
        @Max(value = 9, message = "Maximum 9 infant passengers per request.")
        Integer infants,
        @Min(value = 1, message = "Passenger count must be at least 1.")
        @Max(value = 9, message = "Maximum 9 passengers per request.")
        Integer passengers,
        String travelClass,
        List<String> selectedAddOns,
        BigDecimal clientSubmittedTotal
) {
}
