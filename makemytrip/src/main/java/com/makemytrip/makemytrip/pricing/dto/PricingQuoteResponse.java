package com.makemytrip.makemytrip.pricing.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;

public record PricingQuoteResponse(
        String serviceType,
        String serviceId,
        String serviceTitle,
        String currency,
        BigDecimal baseAmount,
        BigDecimal distanceAmount,
        BigDecimal taxesTotal,
        BigDecimal chargesTotal,
        BigDecimal extrasTotal,
        BigDecimal finalAmount,
        boolean chargeApplicable,
        boolean estimate,
        String pricingStatus,
        String demoBadge,
        String disclaimer,
        String calculationFormula,
        List<String> calculationSteps,
        Map<String, Object> details,
        List<PassengerFareLine> passengerBreakdown,
        List<PricingLineItem> chargeBreakdown,
        Instant calculatedAt
) {
}
