package com.makemytrip.makemytrip.search;

import com.makemytrip.makemytrip.models.Hotel;
import com.makemytrip.makemytrip.models.Restaurant;
import com.makemytrip.makemytrip.models.TourismDestination;

import java.util.List;

public record NearbyServicesResponse(
        String location,
        List<Hotel> hotels,
        List<Restaurant> restaurants,
        List<TourismDestination> attractions,
        List<String> unavailable
) {
}
