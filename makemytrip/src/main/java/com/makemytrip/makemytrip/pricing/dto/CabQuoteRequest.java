package com.makemytrip.makemytrip.pricing.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

import java.math.BigDecimal;

public record CabQuoteRequest(
        @NotBlank(message = "Cab ID is required.")
        String cabId,
        String pickupLocation,
        String dropLocation,
        String vehicleCategory,
        @Min(value = 1, message = "Passenger count must be at least 1.")
        @Max(value = 12, message = "Passenger count cannot exceed 12.")
        Integer passengers,
        @Min(value = 0, message = "Waiting minutes cannot be negative.")
        @Max(value = 480, message = "Waiting minutes cannot exceed 480.")
        Integer waitingMinutes,
        BigDecimal clientSubmittedTotal,
        @Min(value = 0, message = "Route distance cannot be negative.")
        @Max(value = 5000, message = "Route distance cannot exceed 5000 km.")
        BigDecimal routeDistanceKm
) {
}
