package com.makemytrip.makemytrip.pricing.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

import java.math.BigDecimal;
import java.util.List;

public record BusQuoteRequest(
        @NotBlank(message = "Bus ID is required.")
        String busId,
        @Min(value = 1, message = "Seat count must be at least 1.")
        @Max(value = 20, message = "Maximum 20 seats per request.")
        Integer seatCount,
        List<String> selectedSeats,
        String busType,
        BigDecimal clientSubmittedTotal
) {
}
