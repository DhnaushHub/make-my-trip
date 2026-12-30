package com.makemytrip.makemytrip.controllers.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * DTO for pricing configuration updates
 * Prevents mass-assignment and validates numeric ranges
 */
public record PricingConfigUpdateRequest(
        @NotBlank(message = "Service type is required")
        @Pattern(regexp = "(?i)^(flight|train|bus|cab|hotel|restaurant)$", message = "Unsupported pricing service type")
        String serviceType,

        @DecimalMin(value = "0.0", message = "Tax percentage must be non-negative")
        @Max(value = 100, message = "Tax percentage cannot exceed 100")
        Double taxPercentage,

        @Size(max = 50, message = "Tax code must be less than 50 characters")
        String taxCode,

        @Size(max = 100, message = "Tax label must be less than 100 characters")
        String taxLabel,

        @DecimalMin(value = "0.0", message = "Fixed charge must be non-negative")
        @DecimalMax(value = "1000000.00", message = "Fixed charge cannot exceed 1,000,000 INR")
        Double fixedCharge,

        @Size(max = 50, message = "Fixed code must be less than 50 characters")
        String fixedCode,

        @Size(max = 100, message = "Fixed label must be less than 100 characters")
        String fixedLabel,

        @DecimalMin(value = "0.0", message = "Cancellation percentage must be non-negative")
        @Max(value = 100, message = "Cancellation percentage cannot exceed 100")
        Double cancellationPercentage,

        Boolean active
) {}
