package com.makemytrip.makemytrip.controllers.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ProfileUpdateRequest(
        @Size(max = 100) String name,
        @Pattern(regexp = "^$|^[0-9]{10}$", message = "Phone number must be exactly 10 digits")
        String phone,
        @Size(max = 8) String countryCode,
        @Size(max = 80) String country,
        @Size(max = 80) String state,
        @Size(max = 80) String district,
        @Size(max = 100) String cityOrVillage,
        Boolean locationConsent,
        Double latitude,
        Double longitude,
        @Size(max = 40) String preferredLanguage,
        List<String> travelPreferences
) {
    public ProfileUpdateRequest(String name, String phone) {
        this(name, phone, null, null, null, null, null, null, null, null, null, null);
    }
}
