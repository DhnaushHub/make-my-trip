package com.makemytrip.makemytrip.controllers.dto;

import java.time.Instant;

public record AdminUserResponse(
    String id,
    String name,
    String email,
    String countryCode,
    String phone,
    String country,
    String state,
    String district,
    String role,
    boolean emailVerified,
    boolean mobileVerified,
    Instant createdAt,
    Instant updatedAt,
    long bookingCount,
    boolean active
) {}
