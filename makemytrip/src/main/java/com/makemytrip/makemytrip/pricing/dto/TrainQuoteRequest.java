package com.makemytrip.makemytrip.pricing.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record TrainQuoteRequest(
        @NotBlank(message = "Train ID is required.")
        String trainId,
        String travelClass,
        @NotNull(message = "Passenger count is required.")
        @Min(value = 1, message = "Passenger count must be at least 1.")
        @Max(value = 9, message = "Maximum 9 passengers per request.")
        Integer passengerCount,
        BigDecimal clientSubmittedTotal
) {
}
