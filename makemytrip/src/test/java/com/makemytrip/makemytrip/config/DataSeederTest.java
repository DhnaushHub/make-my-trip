package com.makemytrip.makemytrip.config;

import com.makemytrip.makemytrip.repositories.BusRepository;
import com.makemytrip.makemytrip.repositories.CabRepository;
import com.makemytrip.makemytrip.repositories.FlightRepository;
import com.makemytrip.makemytrip.repositories.HotelRepository;
import com.makemytrip.makemytrip.repositories.RestaurantRepository;
import com.makemytrip.makemytrip.repositories.TrainRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.CommandLineRunner;

import java.nio.file.Path;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyIterable;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class DataSeederTest {

    @TempDir
    Path tempDir;

    private String previousUserDir;

    @BeforeEach
    void useEmptyDatasetDirectory() {
        previousUserDir = System.getProperty("user.dir");
        System.setProperty("user.dir", tempDir.toString());
    }

    @AfterEach
    void restoreUserDir() {
        System.setProperty("user.dir", previousUserDir);
    }

    @Test
    void seedsMissingDemoCatalogItemsAlongsideExistingInventoryAndDoesNotDuplicateThem() throws Exception {
        FlightRepository flights = mock(FlightRepository.class);
        HotelRepository hotels = mock(HotelRepository.class);
        TrainRepository trains = mock(TrainRepository.class);
        BusRepository buses = mock(BusRepository.class);
        CabRepository cabs = mock(CabRepository.class);
        RestaurantRepository restaurants = mock(RestaurantRepository.class);
        AtomicBoolean alreadySeeded = new AtomicBoolean(false);

        when(flights.count()).thenReturn(1L);
        when(hotels.count()).thenReturn(1L);
        when(trains.count()).thenReturn(1L);
        when(buses.count()).thenReturn(1L);
        when(cabs.count()).thenReturn(1L);
        when(restaurants.count()).thenReturn(1L);
        when(flights.existsById(anyString())).thenAnswer(invocation -> alreadySeeded.get());
        when(hotels.existsById(anyString())).thenAnswer(invocation -> alreadySeeded.get());
        when(trains.existsById(anyString())).thenAnswer(invocation -> alreadySeeded.get());
        when(buses.existsById(anyString())).thenAnswer(invocation -> alreadySeeded.get());
        when(cabs.existsById(anyString())).thenAnswer(invocation -> alreadySeeded.get());
        when(restaurants.existsById(anyString())).thenAnswer(invocation -> alreadySeeded.get());

        CommandLineRunner seeder = new DataSeeder().seedTravelCatalog(
                flights,
                hotels,
                trains,
                buses,
                cabs,
                restaurants
        );

        seeder.run();
        alreadySeeded.set(true);
        seeder.run();

        verify(flights).saveAll(anyIterable());
        verify(hotels).saveAll(anyIterable());
        verify(trains).saveAll(anyIterable());
        verify(buses).saveAll(anyIterable());
        verify(cabs).saveAll(anyIterable());
        verify(restaurants).saveAll(anyIterable());
        verify(flights, never()).count();
        verify(hotels, never()).count();
        verify(trains, never()).count();
        verify(buses, never()).count();
        verify(cabs, never()).count();
        verify(restaurants, never()).count();

        var flightIds = org.mockito.ArgumentCaptor.forClass(String.class);
        verify(flights, times(16)).existsById(flightIds.capture());
        assertTrue(flightIds.getAllValues().contains("DEMO-FLIGHT-6E-309"));
        assertTrue(flightIds.getAllValues().contains("DEMO-FLIGHT-AI-685"));
        assertTrue(flightIds.getAllValues().contains("DEMO-FLIGHT-UK-841"));
        assertTrue(flightIds.getAllValues().contains("DEMO-FLIGHT-SG-455"));
    }
}
