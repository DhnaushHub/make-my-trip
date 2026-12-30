package com.makemytrip.makemytrip.controllers;

import org.bson.Document;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class RootControllerTest {

    private MongoTemplate mongoTemplate;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mongoTemplate = mock(MongoTemplate.class);
        mockMvc = MockMvcBuilders.standaloneSetup(new RootController(mongoTemplate)).build();
    }

    @Test
    void livenessCheckDoesNotDependOnMongo() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.application").value("MakeMyTrip Backend"))
                .andExpect(jsonPath("$.status").value("UP"));

        verifyNoInteractions(mongoTemplate);
    }

    @Test
    void readinessReturnsUpWhenMongoPingSucceeds() throws Exception {
        when(mongoTemplate.executeCommand(any(Document.class))).thenReturn(new Document("ok", 1.0));

        mockMvc.perform(get("/api/health/readiness"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mongodb").value("connected"))
                .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void readinessReturnsServiceUnavailableWhenMongoPingFails() throws Exception {
        when(mongoTemplate.executeCommand(any(Document.class)))
                .thenThrow(new DataAccessResourceFailureException("Mongo unavailable"));

        mockMvc.perform(get("/api/health/readiness"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.mongodb").value("unavailable"))
                .andExpect(jsonPath("$.status").value("DOWN"))
                .andExpect(jsonPath("$.error").value("Database connection is unavailable."));
    }
}
