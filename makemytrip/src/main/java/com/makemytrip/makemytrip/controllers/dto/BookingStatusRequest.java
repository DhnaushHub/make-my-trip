package com.makemytrip.makemytrip.controllers.dto;

import jakarta.validation.constraints.Pattern;

public record BookingStatusRequest(
        @Pattern(regexp = "CANCELLED", message = "Only cancellation is supported")
        String status
) {
}
