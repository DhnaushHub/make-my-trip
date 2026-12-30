package com.makemytrip.makemytrip.controllers.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.Map;

public record SearchHistoryRequest(
        @NotBlank @Pattern(regexp = "FLIGHT|HOTEL|TRAIN|BUS|CAB|HOLIDAY|RESTAURANT") String category,
        @Size(max = 100) String source,
        @NotBlank @Size(max = 100) String destination,
        @Size(max = 32) String travelDate,
        @Min(1) @Max(9) Integer passengers,
        @Size(max = 12) Map<String, String> filters
) {
}
