package com.makemytrip.makemytrip.services;

import com.makemytrip.makemytrip.models.Hotel;
import com.makemytrip.makemytrip.models.Restaurant;
import com.makemytrip.makemytrip.models.TourismDestination;
import com.makemytrip.makemytrip.repositories.HotelRepository;
import com.makemytrip.makemytrip.repositories.RestaurantRepository;
import com.makemytrip.makemytrip.repositories.TourismDestinationRepository;
import com.makemytrip.makemytrip.search.NearbyLocationsResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.mongodb.core.geo.GeoJsonPoint;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

class LocationServiceTest {

    private TourismDestinationRepository destinationRepository;
    private HotelRepository hotelRepository;
    private RestaurantRepository restaurantRepository;
    private LocationService service;

    @BeforeEach
    void setUp() {
        destinationRepository = mock(TourismDestinationRepository.class);
        hotelRepository = mock(HotelRepository.class);
        restaurantRepository = mock(RestaurantRepository.class);
        service = new LocationService(destinationRepository, hotelRepository, restaurantRepository);
    }

    private TourismDestination dest(String id, String name, double lat, double lon) {
        TourismDestination d = new TourismDestination();
        d.setId(id);
        d.setName(name);
        d.setState("Goa");
        d.setLatitude(lat);
        d.setLongitude(lon);
        d.setLocation(new GeoJsonPoint(lon, lat));
        d.setActive(true);
        return d;
    }

    @Test
    void haversineDistanceIsAccurateAndSymmetric() {
        double km = LocationService.haversineKm(19.076, 72.877, 15.490, 73.827);
        assertTrue(km > 400 && km < 520, "unexpected distance " + km);
        assertEquals(km, LocationService.haversineKm(15.490, 73.827, 19.076, 72.877), 0.001);
        assertEquals(0.0, LocationService.haversineKm(10, 10, 10, 10), 0.001);
    }

    @Test
    void coordinateAndRadiusValidationRejectsInvalidInput() {
        assertThrows(IllegalArgumentException.class, () -> service.nearby(91, 0, 10, "all", 40));
        assertThrows(IllegalArgumentException.class, () -> service.nearby(0, 181, 10, "all", 40));
        assertThrows(IllegalArgumentException.class, () -> service.nearby(0, 0, 0, "all", 40));
        assertThrows(IllegalArgumentException.class, () -> service.nearby(0, 0, LocationService.MAX_RADIUS_KM + 1, "all", 40));
        assertThrows(IllegalArgumentException.class, () -> service.nearby(0, 0, 10, "spaceships", 40));
    }

    @Test
    void haversineFallbackRanksNearestFirstAndHonoursLimit() {
        // mongoTemplate is null in unit tests -> coordinate-scan path is exercised.
        TourismDestination near = dest("d1", "Panjim", 15.49, 73.83);
        TourismDestination mid = dest("d2", "Margao", 15.30, 73.95);
        TourismDestination far = dest("d3", "Delhi", 28.61, 77.21);
        when(destinationRepository.findAll()).thenReturn(List.of(far, mid, near));
        when(hotelRepository.findAll()).thenReturn(List.of());
        when(restaurantRepository.findAll()).thenReturn(List.of());

        NearbyLocationsResponse res = service.nearby(15.5, 73.8, 200, "destinations", 2);

        assertEquals(15.5, res.centerLat(), 0.001);
        assertEquals(2, res.items().size());
        assertEquals("DESTINATION", res.items().get(0).get("kind"));
        double d1 = (double) res.items().get(0).get("distanceKm");
        double d2 = (double) res.items().get(1).get("distanceKm");
        assertTrue(d1 <= d2);
        assertEquals("SAMPLE_DEMO", res.items().get(0).get("dataSource"));
    }

    @Test
    void mongoGeoIndexPathIsPreferredWhenAvailable() {
        MongoTemplate mongoTemplate = mock(MongoTemplate.class);
        ReflectionTestUtils.setField(service, "mongoTemplate", mongoTemplate);
        TourismDestination indexed = dest("d1", "Panjim", 15.49, 73.83);
        when(mongoTemplate.find(any(Query.class), eq(TourismDestination.class)))
                .thenReturn(List.of(indexed));
        when(destinationRepository.findAll()).thenReturn(List.of(indexed));
        when(hotelRepository.findAll()).thenReturn(List.of());
        when(restaurantRepository.findAll()).thenReturn(List.of());

        NearbyLocationsResponse res = service.nearby(15.5, 73.8, 50, "destinations", 40);

        assertEquals(1, res.items().size());
        assertEquals("GEO_INDEX", res.items().get(0).get("coordinateSource"));
    }

    @Test
    void mongoFailureFallsBackToCoordinateScan() {
        MongoTemplate mongoTemplate = mock(MongoTemplate.class);
        ReflectionTestUtils.setField(service, "mongoTemplate", mongoTemplate);
        when(mongoTemplate.find(any(Query.class), eq(TourismDestination.class)))
                .thenThrow(new RuntimeException("no 2dsphere index"));
        TourismDestination near = dest("d1", "Panjim", 15.49, 73.83);
        when(destinationRepository.findAll()).thenReturn(List.of(near));
        when(hotelRepository.findAll()).thenReturn(List.of());
        when(restaurantRepository.findAll()).thenReturn(List.of());

        NearbyLocationsResponse res = service.nearby(15.5, 73.8, 50, "destinations", 40);

        assertEquals(1, res.items().size());
        // Fallback scan reports GEO_INDEX because the record carries a GeoJSON point.
        assertEquals("GEO_INDEX", res.items().get(0).get("coordinateSource"));
    }

    @Test
    void recordsWithoutResolvableCoordinatesAreExcluded() {
        TourismDestination noCoords = new TourismDestination();
        noCoords.setId("bad");
        noCoords.setName("NoCoords");
        noCoords.setLatitude(0.0);
        noCoords.setLongitude(0.0); // rejected by isValidPair
        noCoords.setLocation(null);
        noCoords.setActive(true);
        when(destinationRepository.findAll()).thenReturn(List.of(noCoords));
        when(hotelRepository.findAll()).thenReturn(List.of());
        when(restaurantRepository.findAll()).thenReturn(List.of());

        NearbyLocationsResponse res = service.nearby(19.0, 72.8, 500, "all", 40);

        assertTrue(res.items().isEmpty());
    }

    @Test
    void hotelFallsBackToLinkedDestinationCoordinates() {
        Hotel h = new Hotel();
        h.setId("h1");
        h.setHotelName("Beach Resort");
        h.setDestinationId("d1");
        h.setLatitude(null);
        h.setLongitude(null);
        Hotel noGeo = new Hotel();
        noGeo.setId("h2");
        noGeo.setHotelName("Unknown Place");
        noGeo.setDestinationId("missing");

        when(destinationRepository.findAll()).thenReturn(List.of(dest("d1", "Panjim", 15.49, 73.83)));
        when(hotelRepository.findAll()).thenReturn(List.of(h, noGeo));
        when(restaurantRepository.findAll()).thenReturn(List.of());

        NearbyLocationsResponse res = service.nearby(15.5, 73.8, 30, "hotels", 40);

        assertEquals(1, res.items().size());
        assertEquals("HOTEL", res.items().get(0).get("kind"));
        assertEquals("Beach Resort", res.items().get(0).get("name"));
        assertEquals("DESTINATION", res.items().get(0).get("coordinateSource"));
    }

    @Test
    void restaurantResolvesCoordinatesViaLinkedDestination() {
        Restaurant r = new Restaurant();
        r.setId("r1");
        r.setRestaurantName("Coastal Kitchen");
        r.setDestinationId("d1");
        r.setActive(true);

        when(destinationRepository.findAll()).thenReturn(List.of(dest("d1", "Panjim", 15.49, 73.83)));
        when(hotelRepository.findAll()).thenReturn(List.of());
        when(restaurantRepository.findAll()).thenReturn(List.of(r));

        NearbyLocationsResponse res = service.nearby(15.5, 73.8, 30, "restaurants", 40);

        assertEquals(1, res.items().size());
        assertEquals("RESTAURANT", res.items().get(0).get("kind"));
        assertEquals("Coastal Kitchen", res.items().get(0).get("name"));
    }
}
