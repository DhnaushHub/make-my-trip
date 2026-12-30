package com.makemytrip.makemytrip.services;

import com.makemytrip.makemytrip.models.Bus;
import com.makemytrip.makemytrip.models.Flight;
import com.makemytrip.makemytrip.models.Hotel;
import com.makemytrip.makemytrip.models.Train;
import com.makemytrip.makemytrip.search.CatalogSearchFilters;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.mockito.ArgumentCaptor;

import java.time.LocalDate;
import java.util.List;


import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class TravelCatalogSearchServiceTest {

    private MongoTemplate mongoTemplate;
    private TravelCatalogSearchService service;

    @BeforeEach
    void setUp() {
        mongoTemplate = mock(MongoTemplate.class);
        service = new TravelCatalogSearchService(mongoTemplate);
        when(mongoTemplate.find(any(Query.class), eq(Flight.class))).thenReturn(List.of());
        when(mongoTemplate.find(any(Query.class), eq(Train.class))).thenReturn(List.of());
        when(mongoTemplate.find(any(Query.class), eq(Bus.class))).thenReturn(List.of());
        when(mongoTemplate.find(any(Query.class), eq(Hotel.class))).thenReturn(List.of());
    }

    @Test
    void publicFlightTrainBusAndHotelQueriesOnlyReturnActiveInventory() {
        LocalDate checkIn = LocalDate.now().plusDays(2);
        LocalDate checkOut = checkIn.plusDays(2);
        CatalogSearchFilters filters = CatalogSearchFilters.of(null, null, null, null, null, null, null, null, 1, "priceAsc");
        PageRequest page = PageRequest.of(0, 10);

        service.findFlights("Mumbai", "Goa", checkIn, 1, filters, page);
        service.findTrains("Mumbai", "Goa", checkIn, 1, filters, page);
        service.findBuses("Mumbai", "Goa", checkIn, 1, filters, page);
        service.findHotels("Goa", checkIn, checkOut, 1, filters, page);

        assertActiveQueryFor(Flight.class);
        assertActiveQueryFor(Train.class);
        assertActiveQueryFor(Bus.class);
        assertActiveQueryFor(Hotel.class);
    }

    private void assertActiveQueryFor(Class<?> entityType) {
        ArgumentCaptor<Query> captor = ArgumentCaptor.forClass(Query.class);
        verify(mongoTemplate).find(captor.capture(), eq(entityType));
        String query = captor.getValue().getQueryObject().toString();
        assertTrue(query.contains("active=true"), query);
    }
}
