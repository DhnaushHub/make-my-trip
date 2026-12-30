package com.makemytrip.makemytrip.pricing.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record RestaurantQuoteRequest(
        @NotBlank(message = "Restaurant ID is required.")
        String restaurantId,
        @NotBlank(message = "Reservation date is required.")
        String reservationDate,
        String reservationTime,
        @NotNull(message = "Guest count is required.")
        @Min(value = 1, message = "At least 1 guest is required.")
        @Max(value = 50, message = "Maximum 50 guests per request.")
        Integer guests,
        BigDecimal clientSubmittedTotal
) {
}
