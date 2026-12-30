package com.makemytrip.makemytrip.pricing.dto;

import java.math.BigDecimal;

public record PassengerFareLine(
        String passengerType,
        int count,
        BigDecimal unitFare,
        BigDecimal subtotal,
        String note
) {
}
