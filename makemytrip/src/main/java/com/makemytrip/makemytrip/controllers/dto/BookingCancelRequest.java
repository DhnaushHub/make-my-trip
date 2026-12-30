package com.makemytrip.makemytrip.controllers.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * DTO for booking cancellation requests
 * Prevents mass-assignment of sensitive fields
 */
public record BookingCancelRequest(
        @NotBlank(message = "Cancellation reason is required")
        @Size(max = 500, message = "Reason must be less than 500 characters")
        String reason
) {}
