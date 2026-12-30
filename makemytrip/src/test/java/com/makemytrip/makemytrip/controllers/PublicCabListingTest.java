package com.makemytrip.makemytrip.controllers;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.makemytrip.makemytrip.controllers.dto.PublicCabListing;
import com.makemytrip.makemytrip.models.Cab;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PublicCabListingTest {

    @Test
    void publicListingOmitsDriverContactAndVehicleRegistration() throws JsonProcessingException {
        Cab cab = new Cab();
        cab.setId("cab-1");
        cab.setProviderName("Demo Cabs");
        cab.setSource("Mumbai");
        cab.setDestination("Pune");
        cab.setVehicleType("Sedan");
        cab.setVehicleNumber("MH01AB1234");
        cab.setDriverName("Driver Example");
        cab.setDriverPhone("9999999999");
        cab.setAvailableDate("2027-01-10");
        cab.setPrice(1500);
        cab.setAvailableSeats(4);
        cab.setActive(true);

        String json = new ObjectMapper().writeValueAsString(PublicCabListing.from(cab));

        assertTrue(json.contains("Demo Cabs"));
        assertFalse(json.contains("Driver Example"));
        assertFalse(json.contains("9999999999"));
        assertFalse(json.contains("MH01AB1234"));
        assertFalse(json.contains("driverName"));
        assertFalse(json.contains("driverPhone"));
        assertFalse(json.contains("vehicleNumber"));
    }
}
