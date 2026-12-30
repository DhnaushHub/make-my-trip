package com.makemytrip.makemytrip.controllers.dto;

import java.time.LocalDateTime;

public record AdminBookingResponse(
    String id,
    String bookingReference,
    String userId,
    String bookingType,
    String origin,
    String destination,
    String travelDate,
    String checkOutDate,
    int passengers,
    double price,
    String status,
    String paymentStatus,
    String leadPassengerName,
    String travelClass,
    LocalDateTime createdAt,
    LocalDateTime updatedAt,
    String dataSource
) {}
