package com.makemytrip.makemytrip.controllers;

import com.makemytrip.makemytrip.models.TourismDestination;
import com.makemytrip.makemytrip.repositories.DestinationReviewRepository;
import com.makemytrip.makemytrip.repositories.TourismDestinationRepository;
import com.makemytrip.makemytrip.services.DatasetImportService;
import com.makemytrip.makemytrip.services.TravelCatalogSearchService;
import com.makemytrip.makemytrip.services.UserServices;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;
import java.util.Optional;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class TourismControllerTest {

    private TourismDestinationRepository destinationRepository;
    private MockMvc mockMvc;
    private TourismDestination activeDestination;
    private TourismDestination inactiveDestination;

    @BeforeEach
    void setUp() {
        destinationRepository = mock(TourismDestinationRepository.class);
        DestinationReviewRepository reviewRepository = mock(DestinationReviewRepository.class);
        TravelCatalogSearchService searchService = mock(TravelCatalogSearchService.class);
        DatasetImportService datasetImportService = mock(DatasetImportService.class);
        UserServices userServices = mock(UserServices.class);
        mockMvc = MockMvcBuilders.standaloneSetup(new TourismController(
                destinationRepository, reviewRepository, searchService, datasetImportService, userServices
        )).build();

        activeDestination = destination("active-1", "Madurai", "Tamil Nadu", true);
        inactiveDestination = destination("inactive-1", "Old Town", "Tamil Nadu", false);
        when(destinationRepository.findAll()).thenReturn(List.of(activeDestination, inactiveDestination));
        when(destinationRepository.findByStateIgnoreCase("Tamil Nadu"))
                .thenReturn(List.of(activeDestination, inactiveDestination));
    }

    @Test
    void publicDestinationListingsAndStateDistrictDirectoriesExcludeInactiveItems() throws Exception {
        mockMvc.perform(get("/api/tourism/destinations"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.items[0].name").value("Madurai"));

        mockMvc.perform(get("/api/tourism/states"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].destinationCount").value(1));

        mockMvc.perform(get("/api/tourism/districts").param("state", "Tamil Nadu"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0]").value("Madurai"))
                .andExpect(jsonPath("$[1]").doesNotExist());
    }

    @Test
    void inactiveDestinationCannotBeFetchedByItsId() throws Exception {
        when(destinationRepository.findById("inactive-1")).thenReturn(Optional.of(inactiveDestination));

        mockMvc.perform(get("/api/tourism/destinations/inactive-1"))
                .andExpect(status().isNotFound());
    }

    private TourismDestination destination(String id, String name, String state, boolean active) {
        TourismDestination destination = new TourismDestination();
        destination.setId(id);
        destination.setName(name);
        destination.setState(state);
        destination.setDistrict(name);
        destination.setActive(active);
        return destination;
    }
}
