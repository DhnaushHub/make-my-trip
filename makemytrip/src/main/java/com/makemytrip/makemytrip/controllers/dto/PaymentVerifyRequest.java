package com.makemytrip.makemytrip.controllers.dto;

import jakarta.validation.constraints.NotBlank;

public record PaymentVerifyRequest(
        @NotBlank String orderId,
        @NotBlank String paymentId,
        String signature,
        boolean simulateFailure
) {
}
