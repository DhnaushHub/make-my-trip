package com.makemytrip.makemytrip.security;

import com.makemytrip.makemytrip.services.RateLimitService;
import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

class RateLimitFilterTest {

    private final RateLimitService rateLimitService = mock(RateLimitService.class);
    private final RateLimitFilter filter = new RateLimitFilter(rateLimitService);

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void doesNotRateLimitGeneralReadsOrCsrfInitialization() throws Exception {
        for (MockHttpServletRequest request : new MockHttpServletRequest[]{
                request("GET", "/api/trains/search"),
                request("GET", "/api/health/readiness"),
                request("GET", "/user/csrf-token"),
                request("OPTIONS", "/api/trains/search")}) {
            MockHttpServletResponse response = new MockHttpServletResponse();
            FilterChain chain = mock(FilterChain.class);

            filter.doFilter(request, response, chain);

            verify(chain).doFilter(request, response);
        }

        verify(rateLimitService, never()).allowRequest(anyString(), anyString());
    }

    @Test
    void rateLimitsDestinationSuggestionsInTheirOwnGroup() throws Exception {
        MockHttpServletRequest request = request("GET", "/api/destinations/suggest");
        MockHttpServletResponse response = new MockHttpServletResponse();
        FilterChain chain = mock(FilterChain.class);
        when(rateLimitService.allowRequest("127.0.0.1", "DESTINATION_SUGGESTIONS")).thenReturn(true);

        filter.doFilter(request, response, chain);

        verify(rateLimitService).allowRequest("127.0.0.1", "DESTINATION_SUGGESTIONS");
        verify(chain).doFilter(request, response);
    }

    @Test
    void continuesRateLimitingOtherGeneralReads() throws Exception {
        MockHttpServletRequest request = request("GET", "/api/search-history");
        MockHttpServletResponse response = new MockHttpServletResponse();
        FilterChain chain = mock(FilterChain.class);
        when(rateLimitService.allowRequest("127.0.0.1", "GENERAL")).thenReturn(true);

        filter.doFilter(request, response, chain);

        verify(rateLimitService).allowRequest("127.0.0.1", "GENERAL");
    }

    @Test
    void placesPricingCallsInTheirOwnRateLimitGroup() throws Exception {
        MockHttpServletRequest request = request("POST", "/api/pricing/trains/quote");
        MockHttpServletResponse response = new MockHttpServletResponse();
        FilterChain chain = mock(FilterChain.class);
        when(rateLimitService.allowRequest("127.0.0.1", "PRICING")).thenReturn(true);

        filter.doFilter(request, response, chain);

        verify(rateLimitService).allowRequest("127.0.0.1", "PRICING");
        verify(chain).doFilter(request, response);
    }

    @Test
    void keepsPaymentWebhooksInTheirDedicatedGroup() throws Exception {
        MockHttpServletRequest request = request("POST", "/api/payments/razorpay/webhook");
        MockHttpServletResponse response = new MockHttpServletResponse();
        FilterChain chain = mock(FilterChain.class);
        when(rateLimitService.allowRequest("127.0.0.1", "WEBHOOK")).thenReturn(true);

        filter.doFilter(request, response, chain);

        verify(rateLimitService).allowRequest("127.0.0.1", "WEBHOOK");
    }

    @Test
    void returnsRetryInformationWhenARequestIsThrottled() throws Exception {
        MockHttpServletRequest request = request("POST", "/api/pricing/trains/quote");
        MockHttpServletResponse response = new MockHttpServletResponse();
        FilterChain chain = mock(FilterChain.class);
        when(rateLimitService.allowRequest("127.0.0.1", "PRICING")).thenReturn(false);

        filter.doFilter(request, response, chain);

        assertEquals(429, response.getStatus());
        assertEquals("60", response.getHeader("Retry-After"));
        verify(chain, never()).doFilter(request, response);
    }

    private MockHttpServletRequest request(String method, String path) {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setMethod(method);
        request.setRequestURI(path);
        request.setRemoteAddr("127.0.0.1");
        return request;
    }
}
