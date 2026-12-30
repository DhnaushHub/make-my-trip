package com.makemytrip.makemytrip.controllers.dto;

import jakarta.validation.constraints.NotBlank;

public record PaymentInitiateRequest(
        @NotBlank String bookingId,
        String gateway // optional: RAZORPAY | DEMO_SANDBOX
) {
}
