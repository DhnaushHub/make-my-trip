package com.makemytrip.makemytrip.services;

import com.makemytrip.makemytrip.repositories.BusRepository;
import com.makemytrip.makemytrip.repositories.CabRepository;
import com.makemytrip.makemytrip.repositories.FlightRepository;
import com.makemytrip.makemytrip.repositories.HotelRepository;
import com.makemytrip.makemytrip.repositories.RestaurantRepository;
import com.makemytrip.makemytrip.repositories.TourismDestinationRepository;
import com.makemytrip.makemytrip.repositories.TrainRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.mockito.ArgumentMatchers.anyIterable;
import static org.mockito.Mockito.*;

class SampleDataSeederTest {

    private FlightRepository flights;
    private TrainRepository trains;
    private BusRepository buses;
    private CabRepository cabs;
    private HotelRepository hotels;
    private RestaurantRepository restaurants;
    private TourismDestinationRepository destinations;
    private SampleDataSeeder seeder;

    @BeforeEach
    void setUp() {
        flights = mock(FlightRepository.class);
        trains = mock(TrainRepository.class);
        buses = mock(BusRepository.class);
        cabs = mock(CabRepository.class);
        hotels = mock(HotelRepository.class);
        restaurants = mock(RestaurantRepository.class);
        destinations = mock(TourismDestinationRepository.class);

        when(flights.count()).thenReturn(1L);
        when(trains.count()).thenReturn(1L);
        when(buses.count()).thenReturn(1L);
        when(cabs.count()).thenReturn(1L);
        when(hotels.count()).thenReturn(1L);
        when(restaurants.count()).thenReturn(1L);
        when(destinations.count()).thenReturn(1L);

        seeder = new SampleDataSeeder(flights, trains, buses, cabs, hotels, restaurants, destinations);
    }

    @Test
    void preservesExistingCollectionsWhenSampleSeedingRuns() {
        seeder.seedSampleData();

        verify(flights, never()).deleteAll();
        verify(trains, never()).deleteAll();
        verify(buses, never()).deleteAll();
        verify(cabs, never()).deleteAll();
        verify(hotels, never()).deleteAll();
        verify(restaurants, never()).deleteAll();
        verify(flights, never()).saveAll(anyIterable());
        verify(trains, never()).saveAll(anyIterable());
        verify(buses, never()).saveAll(anyIterable());
        verify(cabs, never()).saveAll(anyIterable());
        verify(hotels, never()).saveAll(anyIterable());
        verify(restaurants, never()).saveAll(anyIterable());
        verify(destinations, never()).saveAll(anyIterable());
    }
}
