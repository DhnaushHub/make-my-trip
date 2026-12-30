package com.makemytrip.makemytrip.services.maps;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class GoogleMapsServiceTest {

    private GoogleMapsService service;

    @BeforeEach
    void setUp() {
        service = new GoogleMapsService(new ObjectMapper());
        // Simulate missing credentials (fields are @Value-injected at runtime).
        ReflectionTestUtils.setField(service, "serverApiKey", "");
        ReflectionTestUtils.setField(service, "browserApiKey", "");
    }

    @Test
    void unconfiguredServiceReportsNotConfigured() {
        assertFalse(service.isServerConfigured());
        assertFalse(service.isBrowserConfigured());
    }

    @Test
    void providerCallsReturnUnavailableWithoutCredentials() {
        assertNull(service.reverseGeocode(15.4, 73.8));
        assertNull(service.distanceMatrix(19.0, 72.8, 15.4, 73.8, "driving"));
        assertNull(service.route(19.0, 72.8, 15.4, 73.8, "driving"));
    }

    @Test
    void rateLimiterAllowsBurstThenThrottles() {
        // 30 requests/minute per client key.
        for (int i = 0; i < 30; i++) {
            assertTrue(service.allowRequest("test-client"));
        }
        assertFalse(service.allowRequest("test-client"));
        assertTrue(service.allowRequest("other-client"));
    }

    @Test
    void modeNormalizationIsSafe() {
        assertEquals("driving", GoogleMapsService.normalizeMode(null));
        assertEquals("walking", GoogleMapsService.normalizeMode("WALKING"));
        assertEquals("driving", GoogleMapsService.normalizeMode("teleport"));
    }
}
