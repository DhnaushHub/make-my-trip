package com.makemytrip.makemytrip.search;

import java.util.List;
import java.util.Map;

public record NearbyLocationsResponse(
        double centerLat,
        double centerLon,
        double radiusKm,
        String category,
        List<Map<String, Object>> items
) {
}
