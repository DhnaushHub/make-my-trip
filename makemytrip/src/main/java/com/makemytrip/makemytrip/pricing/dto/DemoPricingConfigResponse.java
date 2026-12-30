package com.makemytrip.makemytrip.pricing.dto;

import com.makemytrip.makemytrip.config.DemoPricingProperties;

import java.math.BigDecimal;
import java.util.Map;

public record DemoPricingConfigResponse(
        String currency,
        int scale,
        String roundingMode,
        String disclaimer,
        Map<String, DemoPricingProperties.ServiceChargeRule> services,
        Map<String, BigDecimal> cabPerKmRates,
        BigDecimal cabDefaultPerKmRate
) {
}
