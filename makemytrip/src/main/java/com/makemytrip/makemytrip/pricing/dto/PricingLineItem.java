package com.makemytrip.makemytrip.pricing.dto;

import java.math.BigDecimal;

public record PricingLineItem(
        String code,
        String label,
        String category,
        String rateType,
        BigDecimal rateValue,
        BigDecimal amount,
        String demoLabel
) {
}
