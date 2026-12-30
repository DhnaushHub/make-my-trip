package com.makemytrip.makemytrip.pricing.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.util.List;

public record HotelQuoteRequest(
        @NotBlank(message = "Hotel ID is required.")
        String hotelId,
        String roomType,
        @NotBlank(message = "Check-in date is required.")
        String checkInDate,
        @NotBlank(message = "Check-out date is required.")
        String checkOutDate,
        @NotNull(message = "Room count is required.")
        @Min(value = 1, message = "Room count must be greater than zero.")
        @Max(value = 10, message = "Maximum 10 rooms per request.")
        Integer rooms,
        @Min(value = 1, message = "At least 1 adult guest is required.")
        @Max(value = 20, message = "Maximum 20 adult guests per request.")
        Integer adults,
        @Min(value = 0, message = "Child count cannot be negative.")
        @Max(value = 10, message = "Maximum 10 children per request.")
        Integer children,
        List<String> selectedExtras,
        BigDecimal clientSubmittedTotal
) {
}
